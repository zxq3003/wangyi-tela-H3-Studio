# -*- coding: utf-8 -*-
"""WangYi AI Studio · 自有 GitHub 发布工具（纯标准库，无第三方依赖）。

三条命令：

  python make_update.py genkey
      生成你自己的 RSA-2048 更新签名密钥对。
      私钥写到 update-tools/private-key.json（保管好，不要上传 GitHub），
      公钥自动写入 webui/update-trust.json（客户端用它验签）。

  python make_update.py pack --version 2.5.1 --notes "说明文字" ^
      --mirror https://github.com/zxq3003/wangyi-ai-studio/releases/download/v2.5.1/wangyi-ai-studio-2.5.1.zip
      [--only webui/static,webui/*.py,WangYi AI Studio.exe]
      打出更新包 wangyi-ai-studio-<版本>.zip，并生成签名好的 update.json。
      --only 逗号分隔要打包的路径（精确路径或前缀，* 为通配）；省略 = 打全部允许更新的文件。

  python make_update.py trust
      只把现有私钥的公钥写进 webui/update-trust.json。

发布：把 update.json 和 zip 上传到 GitHub Release（tag 例如 v2.5.1），
再确认 webui/update-sources.json 里的 url 指向 release 里的 update.json 下载地址。
"""
import argparse
import base64
import hashlib
import io
import json
import secrets
import sys
import time
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent          # update-tools/
HOME = ROOT.parent                              # 安装目录
WEBUI = HOME / "webui"
KEY_FILE = ROOT / "private-key.json"
TRUST_FILE = WEBUI / "update-trust.json"
PRODUCT = "h3-tela-studio"
EXE = "wangyi-tela-H3-Studio.exe"

# 与 webui/updater.py 的白名单一致
EXACT = {EXE.lower(), "使用说明.txt", "webui/启动.bat", "webui/update-sources.json", "webui/update-trust.json"}
PREFIX = ("webui/static/", "desktop/lib/", "python/", "bin/", "presets/", "assets/", "lib/", "include/", "ffmpeg/")
_DI = bytes.fromhex("3031300d060960864801650304020105000420")   # sha256 DigestInfo 前缀


def b64i(i):
    return base64.b64encode(i.to_bytes((i.bit_length() + 7) // 8, "big")).decode()


def i64(s):
    return int.from_bytes(base64.b64decode(s), "big")


# ---------------------------------------------------------------- 纯 Python RSA
def _is_probable_prime(n, rounds=40):
    if n < 2:
        return False
    for p in (2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37):
        if n % p == 0:
            return n == p
    d, r = n - 1, 0
    while d % 2 == 0:
        d //= 2
        r += 1
    for _ in range(rounds):
        a = secrets.randbelow(n - 3) + 2
        x = pow(a, d, n)
        if x in (1, n - 1):
            continue
        for _ in range(r - 1):
            x = x * x % n
            if x == n - 1:
                break
        else:
            return False
    return True


def _gen_prime(bits):
    while True:
        n = secrets.randbits(bits) | (1 << (bits - 1)) | 1
        if _is_probable_prime(n):
            return n


def gen_keypair(bits=2048):
    e = 65537
    while True:
        p, q = _gen_prime(bits // 2), _gen_prime(bits // 2)
        if p == q:
            continue
        n = p * q
        phi = (p - 1) * (q - 1)
        if phi % e == 0:
            continue
        d = pow(e, -1, phi)
        return {"n": n, "e": e, "d": d, "p": p, "q": q}


# ---------------------------------------------------------------- 签名 / 信封
def sign_bytes(data, key):
    k = (key["n"].bit_length() + 7) // 8
    em = b"\x00\x01" + b"\xff" * (k - 3 - len(_DI) - 32) + b"\x00" + _DI + hashlib.sha256(data).digest()
    return pow(int.from_bytes(em, "big"), key["d"], key["n"]).to_bytes(k, "big")


def envelope(manifest, key):
    raw = json.dumps(manifest, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    return json.dumps({"manifest": base64.b64encode(raw).decode(), "signature": base64.b64encode(sign_bytes(raw, key)).decode()},
                      ensure_ascii=False, separators=(",", ":"))


def write_trust(key):
    TRUST_FILE.write_text(json.dumps({"modulus": b64i(key["n"]), "exponent": b64i(key["e"])}, indent=2), encoding="utf-8")


# ---------------------------------------------------------------- 白名单
def allowed(path):
    if not path or "\\" in path or ":" in path or path.startswith("/") or len(path) > 220:
        return False
    parts = path.split("/")
    if any(p in ("", ".", "..") or p.startswith(".") or p.endswith((".", " ")) or p.lower() == "__pycache__" for p in parts):
        return False
    low = path.lower()
    return low in EXACT or low.startswith(PREFIX) or bool(__import__("re").fullmatch(r"webui/[^/]+\.py", low))


def collect(only=None):
    """收集要打包的文件相对路径列表。"""
    files = []
    for exact in EXACT:
        p = HOME / exact
        if p.exists():
            files.append(exact)
    for prefix in PREFIX:
        base = HOME / prefix.rstrip("/")
        if base.is_dir():
            for p in base.rglob("*"):
                if p.is_file() and "__pycache__" not in p.parts:
                    files.append(p.relative_to(HOME).as_posix())
    for p in (WEBUI).glob("*.py"):
        files.append(p.relative_to(HOME).as_posix())
    files = sorted({f for f in files if allowed(f)})
    if not only:
        return files
    import fnmatch
    keep = []
    for f in files:
        low = f.lower()
        for pat in only:
            pat = pat.strip().lower().rstrip("/")
            if low == pat or low.startswith(pat + "/") or fnmatch.fnmatch(low, pat):
                keep.append(f)
                break
    return keep


# ---------------------------------------------------------------- 命令
def cmd_genkey(_):
    key = gen_keypair()
    KEY_FILE.write_text(json.dumps({k: b64i(v) for k, v in key.items()}, indent=2), encoding="utf-8")
    write_trust(key)
    print("私钥已生成：", KEY_FILE, "（保管好，别上传 GitHub）")
    print("公钥已写入：", TRUST_FILE)


def cmd_trust(_):
    key = json.loads(KEY_FILE.read_text(encoding="utf-8-sig"))
    write_trust({k: i64(key[k]) for k in ("n", "e", "d", "p", "q")})
    print("公钥已写入：", TRUST_FILE)


def cmd_pack(a):
    key = json.loads(KEY_FILE.read_text(encoding="utf-8-sig"))
    key = {k: i64(key[k]) for k in ("n", "e", "d", "p", "q")}
    version = a.version
    files = collect(a.only.split(",") if a.only else None)
    if not files:
        sys.exit("没有匹配到任何允许更新的文件。")
    today = time.strftime("%Y-%m-%d")
    plan = {"product": PRODUCT, "version": version, "minimumVersion": a.minimum_version or "0.0.0",
            "date": today, "notes": a.notes or "", "files": []}
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for rel in files:
            p = HOME / rel
            data = p.read_bytes()
            plan["files"].append({"path": rel, "size": len(data), "sha256": hashlib.sha256(data).hexdigest()})
            z.writestr("payload/" + rel, data)
        z.writestr("manifest.json", envelope(plan, key))
    zip_bytes = buf.getvalue()
    zip_path = Path(a.out or f"wangyi-ai-studio-{version}.zip").resolve()
    zip_path.write_bytes(zip_bytes)
    print(f"更新包：{zip_path}（{len(zip_bytes)/1048576:.1f} MB，{len(files)} 个文件）")

    release = {"product": PRODUCT, "version": version, "minimumVersion": a.minimum_version or "0.0.0",
               "date": today, "notes": a.notes or "",
               "size": len(zip_bytes), "sha256": hashlib.sha256(zip_bytes).hexdigest(),
               "mirrors": ([{"name": a.mirror_name or "GitHub", "url": a.mirror}] if a.mirror else []),
               "patches": []}
    if not release["mirrors"]:
        print("注意：还没填 --mirror，update.json 里没有下载地址；发好 Release 后重新 pack 一次。")
    out_json = Path(a.sources or ROOT / "update.json").resolve()
    out_json.write_text(envelope(release, key), encoding="utf-8")
    print("发布清单：", out_json, "→ 上传到 GitHub（Release 或仓库根目录）")
    print("客户端线路（webui/update-sources.json）应指向 update.json 的 HTTPS 下载地址。")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("genkey", help="生成签名密钥对").set_defaults(fn=cmd_genkey)
    sub.add_parser("trust", help="把现有私钥的公钥写入 update-trust.json").set_defaults(fn=cmd_trust)
    pk = sub.add_parser("pack", help="打更新包并签名生成 update.json")
    pk.add_argument("--version", required=True)
    pk.add_argument("--notes", default="")
    pk.add_argument("--minimum-version", default="0.0.0")
    pk.add_argument("--mirror", default="", help="zip 的 HTTPS 下载地址（GitHub Release asset）")
    pk.add_argument("--mirror-name", default="GitHub")
    pk.add_argument("--only", default="", help="逗号分隔的路径/前缀/通配，省略=全部")
    pk.add_argument("--out", default="", help="zip 输出路径")
    pk.add_argument("--sources", default="", help="update.json 输出路径")
    pk.set_defaults(fn=cmd_pack)
    a = ap.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
