"""配套 Skills：把软件自带的WY Skills 装进本机的 AI 客户端（照画布的做法）。

自带的放在 assets/skills/<id>/（SKILL.md 等）。每个客户端有自己读 Skills 的文件夹；
已经装过的按文件夹名或 SKILL.md 里的 name 找到，内容和自带的一样 = 已是最新。
覆盖或卸载前，旧文件夹整份备份到 webui/data/skill-backups（不放在客户端的 skills 目录旁边，免得被读两遍）。
"""
import hashlib
import io
import os
import re
import shutil
import subprocess
import time
import uuid
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "assets" / "skills"
NAME_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,80}$")

# 界面上的卡片：标题、分类标签、封面、一句话说明（顺序就是显示顺序）
META = {
    "wy-auto-drama": ("全自动影视", "漫剧 / 影视", "drama", "从故事或小说做真人、二维、三维风格的 AI 影视：剧本分析、角色场景资产、分镜和故事板，交付制作包或 H3 分镜 md"),
    "wy-digital-human-h3-seedance": ("全能数字人", "数字人", "human", "一张人物图加台词或口播音频，做 H3 / Seedance 数字人分镜和提示词，20 种口播场景"),
    "wy-h3-motion-ultra": ("动作迁移&人物替换", "动作迁移", "motion", "视频换人（长片、一镜到底、短片）或让图里的人做视频里的动作，写好可直接跑的分镜 md"),
    "wy-dance": ("舞蹈动作迁移", "舞蹈", "dance", "舞蹈视频的动作迁移或换人：全身图与脸部特写分工、动态灯光、摄像机跟随"),
    "wy-mv-storyboard-prompts-plus": ("MV 分镜提示词", "MV", "mv", "按歌曲和参考图做 H3 音乐 MV 分镜，中英双语提示词和分镜表"),
    "wy-auto-refmod-prompt": ("H3 参考生视频提示词", "H3 提示词", "refmod", "把想法写成 H3 参考图生视频的六段式提示词"),
}


def _skill_name(folder):
    try:
        text = (Path(folder) / "SKILL.md").read_text("utf-8-sig").replace("\r\n", "\n")
    except OSError:
        return ""
    m = re.match(r"\s*---\s*\n(.*?)\n---", text, re.S)
    n = re.search(r"^name\s*:\s*[\"']?([^\"'\n]+?)[\"']?\s*$", m.group(1), re.M) if m else None
    return n.group(1).strip() if n else ""


def version_of(folder):
    folder = Path(folder)
    try:
        v = (folder / "VERSION").read_text("utf-8-sig").strip()
        if v:
            return v
    except OSError:
        pass
    try:
        text = (folder / "SKILL.md").read_text("utf-8-sig").replace("\r\n", "\n")
        m = re.match(r"\s*---\s*\n(.*?)\n---", text, re.S)
        if m:
            v = re.search(r"^\s*version\s*:\s*[\"']?([0-9][0-9.]*)", m.group(1), re.M)
            if v:
                return v.group(1)
    except OSError:
        pass
    return ""


def _parse(v):
    nums = [int(x) for x in re.findall(r"\d+", str(v or ""))[:4]]
    return tuple(nums + [0] * (4 - len(nums)))


def _digest(folder):
    """文件夹内容的指纹（换行统一，忽略缓存文件），用来判断装的是不是同一份。"""
    h = hashlib.sha256()
    folder = Path(folder)
    for p in sorted(folder.rglob("*")):
        if not p.is_file() or "__pycache__" in p.parts or p.name in (".DS_Store", "canvas.json") or p.suffix == ".pyc":
            continue
        h.update(p.relative_to(folder).as_posix().encode("utf-8"))
        try:
            h.update(p.read_bytes().replace(b"\r\n", b"\n"))
        except OSError:
            pass
    return h.hexdigest()


_DIG = {}


def _digest_cached(folder):
    folder = Path(folder)
    try:
        key = (str(folder), max((p.stat().st_mtime for p in folder.rglob("*") if p.is_file()), default=0))
    except OSError:
        return _digest(folder)
    if key not in _DIG:
        _DIG[key] = _digest(folder)
    return _DIG[key]


def bundled():
    out = []
    if not ROOT.is_dir():
        return out
    order = list(META)
    for d in sorted(ROOT.iterdir(), key=lambda x: order.index(x.name) if x.name in order else 99):
        if not d.is_dir() or d.is_symlink() or not NAME_RE.match(d.name) or not (d / "SKILL.md").is_file():
            continue
        title, tag, cover, desc = META.get(d.name, (d.name, "", "", ""))
        out.append({"id": d.name, "title": title, "tag": tag, "cover": cover, "desc": desc, "version": version_of(d), "path": d})
    return out


def _bundle(skill):
    for b in bundled():
        if b["id"] == skill:
            return b
    raise ValueError("软件里没有这个 Skills：" + str(skill))


def _home():
    return Path(os.environ.get("USERPROFILE") or Path.home())


def _hermes_home():
    h, env = _home(), os.environ.get("HERMES_HOME")
    cands = ([Path(env)] if env else []) + [Path(os.environ.get("LOCALAPPDATA") or (h / "AppData" / "Local")) / "hermes", h / ".hermes"]
    for c in cands:
        if (c / "config.yaml").is_file():
            return c
    for c in cands:
        if c.is_dir():
            return c
    return cands[0]


def targets():
    """每个客户端读 Skills 的文件夹；第一个是新装的位置。root 存在 = 这台电脑装过这个客户端。"""
    h = _home()
    codex_home = Path(os.environ["CODEX_HOME"]) if os.environ.get("CODEX_HOME") else None
    codex = [h / ".codex" / "skills", h / ".agents" / "skills"] + ([codex_home / "skills"] if codex_home and codex_home != h / ".codex" else [])
    qoder = h / ".qoder-cn" if (h / ".qoder-cn").is_dir() or not (h / ".qoder").is_dir() else h / ".qoder"
    appdata = Path(os.environ.get("APPDATA") or (h / "AppData" / "Roaming"))
    return [
        {"id": "dsh-hgs", "label": "Harness HGS", "full": "DeepSeek Harness HGS", "root": h / ".dsh-hgs", "dirs": [h / ".dsh-hgs" / "skills"]},
        {"id": "dsh", "label": "DeepSeek Harness", "full": "DeepSeek Harness 官方版", "root": h / ".dsh", "dirs": [h / ".dsh" / "skills"]},
        {"id": "codex", "label": "Codex", "full": "Codex 命令行 / 桌面版 / IDE 插件", "root": h / ".codex", "dirs": codex},
        {"id": "claude", "label": "Claude 桌面版", "full": "Claude 桌面版 / Claude Code（装在 ~/.claude/skills）", "root": appdata / "Claude", "dirs": [h / ".claude" / "skills"]},
        {"id": "workbuddy", "label": "WorkBuddy", "full": "WorkBuddy", "root": h / ".workbuddy", "dirs": [h / ".workbuddy" / "skills"]},
        {"id": "doubao", "label": "豆包", "full": "豆包电脑版", "root": h / "Doubao", "dirs": [h / "Doubao" / "skills"]},
        {"id": "doubaowork", "label": "豆包工作", "full": "豆包工作", "root": h / "DoubaoWork", "dirs": [h / "DoubaoWork" / "skills"]},
        {"id": "qoder", "label": "Qoder", "full": "Qoder", "root": qoder, "dirs": [qoder / "skills"]},
        {"id": "zcode", "label": "ZCode", "full": "ZCode（智谱）", "root": h / ".zcode", "dirs": [h / ".zcode" / "skills", h / ".agents" / "skills"]},
        {"id": "hermes", "label": "Hermes", "full": "Hermes Agent", "root": _hermes_home(), "dirs": [_hermes_home() / "skills"]},
    ]


def find_installed(t, skill):
    """装过的那一份：按文件夹名，或 SKILL.md 里的 name（往下找两层）。"""
    for base in t["dirs"]:
        if not base.is_dir():
            continue
        direct = base / skill
        if (direct / "SKILL.md").is_file():
            return direct
        try:
            for d in base.iterdir():
                if not d.is_dir() or d.name.startswith("."):
                    continue
                if (d / "SKILL.md").is_file():
                    if _skill_name(d) == skill:
                        return d
                    continue
                for e in d.iterdir():
                    if e.is_dir() and not e.name.startswith(".") and (e / "SKILL.md").is_file() and _skill_name(e) == skill:
                        return e
        except OSError:
            continue
    return None


def _detected(t):
    return t["root"].exists() or any(d.exists() for d in t["dirs"])


def _state(sk, target):
    if target is None:
        return {"state": "missing"}
    cur = version_of(target)
    if _digest_cached(target) == _digest_cached(sk["path"]):
        st = "current"
    elif cur and sk["version"] and _parse(cur) > _parse(sk["version"]):
        st = "newer"
    else:
        st = "outdated"
    return {"state": st, "version": cur, "dir": str(target)}


def status():
    tg = targets()
    rows = []
    for sk in bundled():
        clients = []
        for t in tg:
            row = {"id": t["id"], "label": t["label"], "full": t["full"]}
            if not _detected(t):
                clients.append({**row, "state": "no_client"})
                continue
            clients.append({**row, **_state(sk, find_installed(t, sk["id"])), "new_dir": str(t["dirs"][0] / sk["id"])})
        rows.append({k: sk[k] for k in ("id", "title", "tag", "cover", "desc", "version")} | {"clients": clients, "digest": _digest_cached(sk["path"])[:12]})
    return rows


def _target(cid):
    t = next((x for x in targets() if x["id"] == cid), None)
    if not t:
        raise ValueError("不支持的客户端")
    return t


def _safe(target):
    if target.is_symlink() or (target.exists() and os.path.realpath(target) != os.path.abspath(target)):
        raise ValueError("这个 Skills 文件夹是链接（可能是开发用的同步目录），为了安全没有动它")


def install(skill, cid, backup_root):
    sk = _bundle(skill)
    t = _target(cid)
    if not _detected(t):
        raise ValueError(f"这台电脑上没找到 {t['label']}，先安装并打开一次它")
    found = find_installed(t, sk["id"])
    target = found if found is not None else t["dirs"][0] / sk["id"]
    _safe(target)
    parent = target.parent
    parent.mkdir(parents=True, exist_ok=True)
    staging = parent / ("." + sk["id"] + ".installing-" + uuid.uuid4().hex[:8])
    shutil.copytree(sk["path"], staging, ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))
    backup = old = None
    try:
        if target.exists():
            backup = Path(backup_root) / cid / f"{sk['id']}-{version_of(target) or 'old'}-{time.strftime('%Y%m%d-%H%M%S')}"
            backup.parent.mkdir(parents=True, exist_ok=True)
            shutil.copytree(target, backup)
            old = parent / ("." + sk["id"] + ".old-" + uuid.uuid4().hex[:8])
            os.replace(target, old)
        os.replace(staging, target)
    except Exception:
        if old is not None and old.exists() and not target.exists():
            os.replace(old, target)
        shutil.rmtree(staging, ignore_errors=True)
        raise
    if old is not None:
        shutil.rmtree(old, ignore_errors=True)
    return {"ok": True, "skill": sk["id"], "title": sk["title"], "client": t["label"], "dir": str(target), "backup": str(backup) if backup else None}


def uninstall(skill, cid, backup_root):
    """卸载：整个文件夹挪到备份目录（不直接删，可以手动放回去）。"""
    sk = _bundle(skill)
    t = _target(cid)
    target = find_installed(t, sk["id"])
    if target is None:
        return {"ok": True, "skill": sk["id"], "removed": False}
    _safe(target)
    backup = Path(backup_root) / cid / f"{sk['id']}-{version_of(target) or 'old'}-removed-{time.strftime('%Y%m%d-%H%M%S')}"
    backup.parent.mkdir(parents=True, exist_ok=True)
    shutil.move(str(target), str(backup))
    return {"ok": True, "skill": sk["id"], "title": sk["title"], "client": t["label"], "removed": True, "backup": str(backup)}


def package(skill):
    """一个 Skills 打成 zip（给要在设置里上传的客户端，或者发给别人）。"""
    sk = _bundle(skill)
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for p in sorted(sk["path"].rglob("*")):
            if p.is_file() and "__pycache__" not in p.parts and p.suffix != ".pyc":
                z.write(p, (Path(sk["id"]) / p.relative_to(sk["path"])).as_posix())
    return sk, buf.getvalue()


# ---- 客户端图标：从这台电脑上装的程序里取（不自己画） ----
LOGO_PAT = {"dsh-hgs": "DeepSeek Harness HGS", "dsh": "^DeepSeek Harness(?! HGS)", "codex": "Codex", "claude": "^Claude",
            "workbuddy": "WorkBuddy", "hermes": "Hermes", "doubao": "^(豆包|Doubao)$", "doubaowork": "豆包工作|DoubaoWork|Doubao ?Work",
            "qoder": "Qoder", "zcode": "ZCode"}
LOGO_PS = r"""
$ErrorActionPreference='SilentlyContinue'
Add-Type -AssemblyName System.Drawing
$pat=$env:FH_LOGO_PAT;$out=$env:FH_LOGO_OUT;$src=$null
$keys='HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*','HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*','HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*'
foreach($e in (Get-ItemProperty $keys | Where-Object { $_.DisplayName -match $pat })){
 if($e.DisplayIcon){$c=($e.DisplayIcon -split ',')[0].Trim('"');if(Test-Path $c){$src=$c;break}}
 if($e.InstallLocation -and (Test-Path $e.InstallLocation)){$x=Get-ChildItem $e.InstallLocation -Filter *.exe | Where-Object { $_.Name -notmatch 'unins|update|crash|helper' } | Select-Object -First 1;if($x){$src=$x.FullName;break}}
}
if($src){
 if($src -match '\.(png)$'){Copy-Item $src $out;exit 0}
 if($src -match '\.(ico)$'){[IO.File]::WriteAllText($out+'.src',$src);exit 0}
 $i=[System.Drawing.Icon]::ExtractAssociatedIcon($src);if($i){$b=$i.ToBitmap();$b.Save($out,[System.Drawing.Imaging.ImageFormat]::Png);exit 0}
}
$p=Get-AppxPackage | Where-Object { $_.Name -match $pat -or $_.PackageFamilyName -match $pat } | Select-Object -First 1
if($p){[xml]$m=Get-Content (Join-Path $p.InstallLocation 'AppxManifest.xml');$l=$m.Package.Properties.Logo
 $base=Join-Path $p.InstallLocation ([IO.Path]::GetDirectoryName($l));$n=[IO.Path]::GetFileNameWithoutExtension($l)
 $f=Get-ChildItem $base -Filter ($n+'*.png') | Sort-Object Length -Descending | Select-Object -First 1
 if($f){Copy-Item $f.FullName $out;exit 0}}
exit 1
"""
_LOGO_MISS = {}


def _ico_png(ico, out):
    """从 .ico 里取最大的那张：是 PNG 就直接存；是位图就让 System.Drawing 转。"""
    import struct
    b = ico.read_bytes()
    n = struct.unpack_from("<HHH", b, 0)[2]
    best = None
    for i in range(n):
        w, h, _c, _r, _p, _bpp, sz, off = struct.unpack_from("<BBBBHHII", b, 6 + 16 * i)
        w = w or 256
        if b[off:off + 4] == b"\x89PNG" and (best is None or w > best[0]):
            best = (w, off, sz)
    if best:
        out.write_bytes(b[best[1]:best[1] + best[2]])
        return
    ps = "Add-Type -AssemblyName System.Drawing;$i=New-Object System.Drawing.Icon($env:FH_ICO);$i.ToBitmap().Save($env:FH_OUT,[System.Drawing.Imaging.ImageFormat]::Png)"
    subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", ps], env=dict(os.environ, FH_ICO=str(ico), FH_OUT=str(out)),
                   timeout=20, capture_output=True, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))


def logo(cid, logo_dir):
    """客户端图标的 png 路径；取不到返回 None（10 分钟内不再试）。"""
    if cid not in LOGO_PAT or os.name != "nt":
        return None
    logo_dir = Path(logo_dir)
    dest = logo_dir / f"{cid}.png"
    if dest.is_file():
        return dest
    if time.time() - _LOGO_MISS.get(cid, 0) < 600:
        return None
    logo_dir.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(".tmp.png")
    env = dict(os.environ, FH_LOGO_PAT=LOGO_PAT[cid], FH_LOGO_OUT=str(tmp))
    try:
        subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", LOGO_PS], env=env,
                       timeout=20, capture_output=True, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    except Exception:
        pass
    src = Path(str(tmp) + ".src")
    if src.is_file():                     # .ico 交给 Python 读：System.Drawing 解不了里面 PNG 压缩的大图标
        try:
            _ico_png(Path(src.read_text("utf-8-sig").strip()), tmp)
        except Exception:
            pass
        src.unlink(missing_ok=True)
    if tmp.is_file() and tmp.stat().st_size > 0:
        os.replace(tmp, dest)
        return dest
    _LOGO_MISS[cid] = time.time()
    return None
