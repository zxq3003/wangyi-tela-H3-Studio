# -*- coding: utf-8 -*-
"""WangYi AI Studio · 增量更新（做法照画布客户端，只用标准库）。

检查：读 update-sources.json 里的几条发布线路，取签过名的版本清单 update.json。
下载：按清单里的线路下载更新包，断点续传，线路不通自动换下一条；有对上当前版本的小补丁包就下补丁。
校验：清单签名、整包 SHA-256、包内每个文件的大小和 SHA-256、路径白名单。
安装：交给启动器 exe（--install）：等程序退出 → 备份旧文件 → 逐个替换 → 失败回滚 → 重新打开。

只有程序文件会被更新。models、webui/data、inputs、outputs、cache 不在白名单里，更新碰不到。
"""
import base64
import hashlib
import json
import os
import re
import shutil
import subprocess
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HOME = ROOT.parent
UPD = HOME / ".updates"
CACHE = UPD / "downloads"
PRODUCT = "h3-tela-studio"
EXE = "wangyi-tela-H3-Studio.exe"
VERSION_FILE = ROOT / "version.json"
SOURCES_FILE = ROOT / "update-sources.json"
TRUST_FILE = ROOT / "update-trust.json"
UA = "WangYi-AI-Studio/1.0"

EXACT = {EXE.lower(), "使用说明.txt", "webui/启动.bat", "webui/update-sources.json", "webui/update-trust.json"}
PREFIX = ("webui/static/", "desktop/lib/", "python/", "bin/", "presets/", "assets/", "lib/", "include/", "ffmpeg/")


def installed():
    try:
        return str(json.loads(VERSION_FILE.read_text(encoding="utf-8-sig"))["version"])
    except Exception:
        return "1.0.0"


def vparse(v):
    m = re.fullmatch(r"(\d+)\.(\d+)\.(\d+)", str(v or ""))
    if not m:
        raise ValueError("版本号必须为三段数字")
    return tuple(int(x) for x in m.groups())


def allowed(path):
    if not path or "\\" in path or ":" in path or path.startswith("/") or len(path) > 220:
        return False
    parts = path.split("/")
    if any(p in ("", ".", "..") or p.startswith(".") or p.endswith((".", " ")) or p.lower() == "__pycache__" for p in parts):
        return False
    low = path.lower()
    return low in EXACT or low.startswith(PREFIX) or bool(re.fullmatch(r"webui/[^/]+\.py", low))


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


# SHA-256 的 DigestInfo 前缀（PKCS#1 v1.5）
_DI = bytes.fromhex("3031300d060960864801650304020105000420")


def verify(envelope):
    """验签并取出清单。签名不对就抛错。"""
    if isinstance(envelope, bytes):
        envelope = envelope.decode("utf-8-sig")
    e = json.loads(envelope)
    data, sig = base64.b64decode(e["manifest"]), base64.b64decode(e["signature"])
    t = json.loads(TRUST_FILE.read_text(encoding="utf-8"))
    n = int.from_bytes(base64.b64decode(t["modulus"]), "big")
    exp = int.from_bytes(base64.b64decode(t["exponent"]), "big")
    k = (n.bit_length() + 7) // 8
    if len(sig) != k:
        raise ValueError("更新签名无效，已拒绝。")
    em = pow(int.from_bytes(sig, "big"), exp, n).to_bytes(k, "big")
    want = b"\x00\x01" + b"\xff" * (k - 3 - len(_DI) - 32) + b"\x00" + _DI + hashlib.sha256(data).digest()
    if em != want:
        raise ValueError("更新签名无效，已拒绝。")
    return json.loads(data.decode("utf-8"))


def inspect(zip_path, version_check=True):
    """把更新包从头到尾查一遍，返回文件清单。"""
    with zipfile.ZipFile(zip_path) as z:
        try:
            plan = verify(z.read("manifest.json"))
        except KeyError:
            raise ValueError("不是有效的 H3-tela Studio 更新包。")
        files = plan.get("files") or []
        if plan.get("product") != PRODUCT or not files or len(files) > 30000:
            raise ValueError("更新包产品或文件清单不正确。")
        if version_check:
            cur = installed()
            if vparse(plan["version"]) <= vparse(cur):
                raise ValueError("这个版本已安装，或比当前版本更旧。")
            if vparse(cur) < vparse(plan.get("minimumVersion") or "0.0.0"):
                raise ValueError(f"此更新需要先升级到 v{plan['minimumVersion']}。请下载完整包。")
        names = set()
        for f in files:
            p = f["path"]
            if not allowed(p) or p.lower() in names:
                raise ValueError("更新不允许修改此路径：" + p)
            names.add(p.lower())
            try:
                info = z.getinfo("payload/" + p)
            except KeyError:
                raise ValueError("更新包缺文件：" + p)
            if info.file_size != f["size"]:
                raise ValueError("更新文件大小校验失败：" + p)
            h = hashlib.sha256()
            with z.open(info) as s:
                for b in iter(lambda: s.read(1 << 20), b""):
                    h.update(b)
            if h.hexdigest() != f["sha256"]:
                raise ValueError("更新文件校验失败：" + p)
        if len(z.namelist()) != len(names) + 1:
            raise ValueError("更新包含有清单以外的文件。")
        return plan


def _secure(url):
    u = urllib.parse.urlparse(url)
    if u.scheme == "http" and u.hostname in ("127.0.0.1", "localhost") and os.environ.get("TELA_UPDATE_TEST") == "1":
        return url                                    # 只给本机自测用
    if u.scheme != "https" or u.username or u.fragment:
        raise ValueError("发布与下载地址必须为不含凭据的 HTTPS 链接。")
    return url


class _Https(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        _secure(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def _open(url, offset=0, timeout=20, no_cache=False):
    req = urllib.request.Request(_secure(url), headers={"User-Agent": UA})
    if offset:
        req.add_header("Range", f"bytes={offset}-")
    if no_cache:
        req.add_header("Cache-Control", "no-cache")
    return urllib.request.build_opener(_Https).open(req, timeout=timeout)


class Updater:
    def __init__(self):
        self.lock = threading.Lock()
        self.state = "idle"          # idle checking current available downloading paused ready installing error unconfigured
        self.message = "检查是否有新版本可用。"
        self.failure = ""
        self.received = self.total = 0
        self.release = None          # 要下载的那一份（补丁或累计包）
        self.fallback = None         # 用了补丁时，这里放累计包；补丁下不动就改下它
        self.plan = None
        self.package = ""
        self.source = ""
        self.checked = 0
        self.result = None           # 上一次安装的结果，页面提示一次
        self._stop = threading.Event()
        self.sources = []
        try:
            self.sources = [s for s in json.loads(SOURCES_FILE.read_text(encoding="utf-8-sig")).get("sources", []) if s.get("url")]
        except Exception:
            pass
        if not self.sources:
            self.state, self.message = "unconfigured", "还没有配置在线发布地址，可以从本地更新包安装。"
        try:
            rf = UPD / "result.json"
            if rf.exists():
                self.result = json.loads(rf.read_text(encoding="utf-8-sig"))
                rf.unlink()
        except Exception:
            pass
        self._restore()

    # ------------------------------------------------------------ 状态
    @property
    def busy(self):
        return self.state in ("checking", "downloading", "installing")

    def snapshot(self):
        r, p = self.release or {}, self.plan or {}
        return {"ok": True, "state": self.state, "message": self.message, "failure": self.failure, "current": installed(),
                "version": p.get("version") or r.get("version") or "", "date": r.get("date", ""), "notes": r.get("notes", ""),
                "files": len(p.get("files") or []), "received": self.received, "total": self.total, "source": self.source,
                "patch": bool(self.fallback), "configured": bool(self.sources), "result": self.result,
                "can_install": (HOME / EXE).exists()}

    def ack(self):
        self.result = None

    def _restore(self):
        """上次下载好但还没装的包：还在就接着用。"""
        try:
            name = json.loads((UPD / "pending.json").read_text(encoding="utf-8-sig"))["package"]
            path = CACHE / name
            if Path(name).name != name or not name.endswith(".zip") or not path.exists():
                return
            self.plan = inspect(path)
            self.package = str(path)
            self.received = self.total = path.stat().st_size
            self.state, self.message = "ready", "之前下载的更新已就绪。"
        except Exception:
            pass                                       # 缓存坏了不该影响启动

    # ------------------------------------------------------------ 检查
    def check(self, quiet=False):
        with self.lock:
            if self.busy or self.state == "ready":
                return
            if not self.sources:
                self.state, self.message = "unconfigured", "还没有配置在线发布地址，可以从本地更新包安装。"
                return
            prev = (self.state, self.message)
            self.state, self.message, self.failure = "checking", "正在检查更新…", ""
        threading.Thread(target=self._check, args=(quiet, prev), daemon=True).start()

    @staticmethod
    def _patch_for(r, current):
        for p in r.get("patches") or []:
            try:
                if p["from"] == current and 0 < p["size"] < r["size"] and len(p["sha256"]) == 64 and p["mirrors"]:
                    for m in p["mirrors"]:
                        _secure(m["url"])
                    return p
            except Exception:
                continue
        return None

    def _check(self, quiet, prev):
        current, verified_current, missing = installed(), False, 0
        for s in self.sources:
            try:
                with _open(s["url"], timeout=15, no_cache=True) as res:
                    body = res.read(4 * 1024 * 1024 + 1)
                if len(body) > 4 * 1024 * 1024:
                    raise ValueError("版本清单过大。")
                r = verify(body)
                if r.get("product") != PRODUCT:
                    raise ValueError("版本清单属于其他产品。")
                if vparse(r["version"]) <= vparse(current):
                    verified_current = True
                    continue
                if vparse(current) < vparse(r.get("minimumVersion") or "0.0.0"):
                    raise ValueError(f"新版本 v{r['version']} 需要先升级到 v{r['minimumVersion']}，请下载完整包。")
                if not (0 < r["size"] <= 6 * 2**30) or len(r["sha256"]) != 64 or not r.get("mirrors"):
                    raise ValueError("发布包信息不完整。")
                for m in r["mirrors"]:
                    _secure(m["url"])
                self.fallback = None
                patch = self._patch_for(r, current)
                if patch:
                    self.fallback = {k: v for k, v in r.items() if k != "patches"}
                    r = {**self.fallback, "size": patch["size"], "sha256": patch["sha256"], "mirrors": patch["mirrors"]}
                self.release, self.plan, self.package = r, None, ""
                self.total, self.received = r["size"], 0
                self.state, self.message, self.failure, self.checked = "available", f"发现新版本 v{r['version']}。", "", time.time()
                return
            except urllib.error.HTTPError as e:
                if e.code == 404:
                    missing += 1
                self.failure = f"{s.get('name') or s['url']}：HTTP {e.code}"
            except Exception as e:
                self.failure = f"{s.get('name') or s['url']}：{e}"
        self.checked = time.time()
        if verified_current or missing == len(self.sources):
            # 所有线路都还没有清单 = 还没发布过更新，不算出错
            self.state, self.message, self.failure, self.release, self.plan = "current", "当前已是最新版本。", "", None, None
        elif quiet:
            self.state, self.message, self.failure = prev[0], prev[1], ""
        else:
            self.state, self.message = "error", "暂时无法检查更新，不影响使用。可以稍后再试，或从本地更新包安装。"

    # ------------------------------------------------------------ 下载
    def download(self):
        with self.lock:
            if self.busy or not self.release or self.state not in ("available", "paused", "error"):
                return
            self._stop.clear()
            self.state, self.message, self.failure = "downloading", "正在连接下载线路…", ""
        threading.Thread(target=self._download, daemon=True).start()

    def pause(self):
        self._stop.set()

    def _download(self):
        attempts = [self.release] + ([self.fallback] if self.fallback else [])
        last = None
        try:
            CACHE.mkdir(parents=True, exist_ok=True)
            for wanted in attempts:
                if wanted is not attempts[0]:
                    self.release, self.fallback = wanted, None
                    self.total, self.received, self.message = wanted["size"], 0, "补丁包下载失败，改为下载完整更新…"
                temp = CACHE / (wanted["sha256"] + ".part")
                for mirror in wanted["mirrors"]:
                    if self._stop.is_set():
                        raise InterruptedError
                    try:
                        offset = temp.stat().st_size if temp.exists() else 0
                        if offset >= wanted["size"]:
                            temp.unlink()
                            offset = 0
                        with _open(mirror["url"], offset) as res:
                            if offset and res.status != 206:
                                offset = 0
                            if res.status == 206 and not (res.headers.get("Content-Range") or "").startswith(f"bytes {offset}-"):
                                raise ValueError("下载线路返回了错误的文件分段。")
                            self.received, self.source = offset, mirror.get("name") or mirror.get("id") or ""
                            self.message = "正在下载 · " + self.source
                            with open(temp, "ab" if offset else "wb") as out:
                                while True:
                                    if self._stop.is_set():
                                        raise InterruptedError
                                    b = res.read(65536)
                                    if not b:
                                        break
                                    self.received += len(b)
                                    if self.received > wanted["size"]:
                                        raise ValueError("下载文件超出清单大小。")
                                    out.write(b)
                        if self.received != wanted["size"]:
                            raise ValueError("下载文件不完整。")
                        self.message = "下载完成，正在验证签名与文件…"
                        if sha256_file(temp) != wanted["sha256"]:
                            temp.unlink()
                            raise ValueError("下载文件校验失败。")
                        plan = inspect(temp)
                        if plan["version"] != wanted["version"]:
                            temp.unlink()
                            raise ValueError("更新包与发布版本不一致。")
                        target = CACHE / (wanted["sha256"] + ".zip")
                        os.replace(temp, target)
                        self._ready(target, plan, "更新已下载好，可以安装。")
                        return
                    except InterruptedError:
                        raise
                    except Exception as e:
                        last = e
                        self.failure = f"{mirror.get('name') or ''}：{e}"
                        self.message = "当前线路不可用，正在尝试备用线路…"
            raise last or ValueError("没有可用的下载线路。")
        except InterruptedError:
            self.state, self.message = "paused", "下载已暂停，可以继续。"
        except Exception as e:
            self.state, self.message, self.failure = "error", "下载未完成，请重试。", str(e)

    def _ready(self, path, plan, message):
        self.package, self.plan, self.fallback = str(path), plan, None
        self.received = self.total = Path(path).stat().st_size
        UPD.mkdir(parents=True, exist_ok=True)
        (UPD / "pending.json").write_text(json.dumps({"package": Path(path).name}), encoding="utf-8")
        self.state, self.message, self.failure = "ready", message, ""

    # ------------------------------------------------------------ 本地更新包
    def local(self, data):
        with self.lock:
            if self.busy:
                raise ValueError("请先等检查完成，或暂停下载。")
            CACHE.mkdir(parents=True, exist_ok=True)
            path = CACHE / (uuid.uuid4().hex + ".zip")
            path.write_bytes(data)
            try:
                plan = inspect(path)
            except Exception as e:
                path.unlink(missing_ok=True)
                self.state, self.message, self.failure = "error", "本地更新包无法安装。", str(e if not isinstance(e, zipfile.BadZipFile) else "不是有效的更新包。")
                return
            self.release = None
            self._ready(path, plan, "本地更新包签名已验证，可以安装。")

    # ------------------------------------------------------------ 安装
    def install(self, server_pid):
        """起安装器。返回后调用方应当停掉 tela；没有启动器时还要自己退出。"""
        with self.lock:
            if self.state != "ready" or not self.package or not Path(self.package).exists():
                raise ValueError("更新包还没准备好。")
            exe = HOME / EXE
            if not exe.exists():
                raise ValueError(f"找不到 {EXE}，没法自动安装。")
            inspect(self.package)                       # 装之前再查一遍
            work = UPD / "workers" / uuid.uuid4().hex
            work.mkdir(parents=True, exist_ok=True)
            worker = work / "updater.exe"
            shutil.copy2(exe, worker)
            try:
                launcher = int(os.environ.get("TELA_STUDIO_LAUNCHER_PID") or 0)
            except ValueError:
                launcher = 0
            # 1.5.0：由画布启动的后台（TELA_STUDIO_HOST=canvas，没有启动器窗口）装完不重开独立窗口，画布会自己重新拉起后台
            host = os.environ.get("TELA_STUDIO_HOST", "") if not launcher else ""
            job = UPD / "job.json"
            job.write_text(json.dumps({"root": str(HOME), "package": self.package, "expectedVersion": installed(),
                                       "launcherPid": launcher, "serverPid": server_pid, "restart": not host}, ensure_ascii=False), encoding="utf-8")
            cmd = [str(worker), "--install", str(job)]
            # 0x01000000 = 脱离启动器的作业对象：启动器关了，安装器还得活着
            try:
                subprocess.Popen(cmd, cwd=str(work), creationflags=0x01000000 | 0x00000008, close_fds=True)
            except OSError:
                subprocess.Popen(cmd, cwd=str(work), creationflags=0x00000008, close_fds=True)
            self.state, self.message = "installing", ("正在安装更新，装好后画布会自动重新连上…" if host else "正在安装更新，装好后会自动重新打开…")
            return launcher


def cleanup():
    """清掉上次安装留下的安装器副本和没下完的旧分段。"""
    try:
        shutil.rmtree(UPD / "workers", ignore_errors=True)
        if not (UPD / "transaction.json").exists():
            (UPD / "job.json").unlink(missing_ok=True)
    except Exception:
        pass
