# -*- coding: utf-8 -*-
"""WangYi AI Studio 的 MCP 接口：让支持 MCP 的 AI（Claude、Cursor、Codex 等）直接控制这个软件。

用法（stdio）：用软件自带的 Python 运行
    <程序目录>\\python\\python.exe <程序目录>\\webui\\mcp_server.py
它通过本机的 http://127.0.0.1:<端口>（设置里的 webui_port，默认 8770）和软件通话。
- 读写设置、素材库、历史、任务、引擎、缓存：直接走后台接口，不需要界面
- 生成参数、素材格、分镜 md、提交生成：交给打开着的软件界面执行，和界面上看到的是同一份参数
只用 Python 标准库，不需要装任何东西。
"""
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
VERSION = "1.0.0"
TABS = ["ref", "fl", "t2v", "img"]
_OP = urllib.request.build_opener(urllib.request.ProxyHandler({}))      # 本机通话，不走系统代理


def base_url():
    if os.environ.get("H3TELA_URL"):
        return os.environ["H3TELA_URL"].rstrip("/")
    port = 8770
    try:
        port = int(json.loads((HERE / "data" / "settings.json").read_text(encoding="utf-8")).get("webui_port") or 8770)
    except Exception:
        pass
    return f"http://127.0.0.1:{port}"


class AppError(Exception):
    pass


def http(method, path, body=None, raw=None, headers=None, timeout=60):
    url = base_url() + path
    h = dict(headers or {})
    data = None
    if raw is not None:
        data = raw
    elif body is not None:
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        h["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, method=method, headers=h)
    try:
        with _OP.open(req, timeout=timeout) as r:
            txt = r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        txt = e.read().decode("utf-8", "replace")
    except (urllib.error.URLError, ConnectionError, TimeoutError, OSError) as e:
        raise AppError(f"连不上WangYi AI Studio（{url}）：软件没开？先调用 launch_app。（{e}）")
    try:
        return json.loads(txt)
    except Exception:
        return {"ok": False, "error": txt[:500]}


def ok(r):
    if isinstance(r, dict) and r.get("ok") is False:
        raise AppError(r.get("error") or "失败")
    return r


def ui(action, args=None, timeout=60):
    r = ok(http("POST", "/api/agent/ui", {"action": action, "args": args or {}, "timeout": timeout}, timeout=timeout + 10))
    return r.get("data")


# ---------------------------------------------------------------- 素材
def _library():
    return ok(http("GET", "/api/inputs")).get("items") or []


def upload_file(path):
    p = Path(path)
    if not p.is_file():
        raise AppError(f"文件不存在：{path}")
    r = http("POST", "/api/upload", raw=p.read_bytes(), headers={"X-Filename": urllib.parse.quote(p.name), "Content-Type": "application/octet-stream"}, timeout=600)
    return ok(r)


def resolve_asset(file):
    """素材库里已有的（完整路径或文件名）直接用；本机别的文件先上传进素材库。"""
    f = str(file or "").strip().strip('"')
    if not f:
        raise AppError("缺少 file")
    for it in _library():
        if it.get("path") == f or Path(it.get("path", "")).name == f:
            return it
    return upload_file(f)


# ---------------------------------------------------------------- 等任务
def _hist():
    return ok(http("GET", "/api/history")).get("items") or []


def brief_hist(h):
    req = h.get("request") or {}
    om = h.get("out_meta") or {}
    return {k: v for k, v in {
        "id": h.get("id"), "tab": h.get("tab"), "status": h.get("status"), "out": h.get("out"), "error": h.get("error"),
        "created_at": h.get("created_at"), "finished_at": h.get("finished_at"),
        "seconds": om.get("duration"), "size": req.get("size"), "frames": req.get("frames"), "seed": (h.get("result") or {}).get("seed", req.get("seed")),
        "prompt": (req.get("prompt") or "")[:160], "star": h.get("star"), "chain": h.get("chain"),
    }.items() if v is not None}


def wait_jobs(ids, timeout=600):
    ids = [i for i in ids if i]
    end = time.time() + max(5, min(float(timeout or 600), 7200))
    while True:
        st = ok(http("GET", "/api/status"))
        live = {}
        if st.get("current"):
            live[st["current"]["id"]] = dict(st["current"], status="running")
        for q in st.get("queue") or []:
            live[q["id"]] = dict(q, status="queued")
        hist = {h["id"]: h for h in _hist() if h.get("id") in ids}
        res, pending = [], False
        for i in ids:
            if i in hist and hist[i].get("status") in ("done", "failed", "canceled", "cancelled"):
                res.append(brief_hist(hist[i]))
            elif i in live:
                pending = True
                c = live[i]
                res.append({"id": i, "status": c["status"], "stage": c.get("stage"), "windows": c.get("win"), "elapsed": c.get("elapsed")})
            elif i in hist:
                res.append(brief_hist(hist[i]))
            else:
                pending = True
                res.append({"id": i, "status": "unknown"})
        if not pending or time.time() >= end:
            return {"done": not pending, "jobs": res}
        time.sleep(3)


# ---------------------------------------------------------------- 工具
TAB_P = {"type": "string", "enum": TABS, "description": "页面：ref 人物替换/多图参考，fl 首尾帧，t2v 文生视频，img 生图。不填 = 软件当前页面"}


def T(name, desc, props=None, required=None):
    return {"name": name, "description": desc, "inputSchema": {"type": "object", "properties": props or {}, "required": required or []}}


TOOLS = [
    T("app_status", "软件和引擎的实时状态：tela 引擎是否加载、显卡占用、正在生成的任务（阶段、分窗口进度）、排队、界面是否打开。"),
    T("launch_app", "软件没开时启动WangYi AI Studio 并等它就绪（界面也要开着，AI 才能改生成参数）。"),
    T("describe_app", "一次拿全说明：每个页面的素材格（slot）、采样预设、可填的生成参数及含义、采样器、分窗口档位、模型和 LoRA 列表、软件设置。开始控制前先调一次。"),
    T("get_form", "读一个页面当前的全部生成参数、放了哪些素材、算出来的帧数/尺寸/窗口划分，以及读入的分镜 md。", {"tab": TAB_P}),
    T("set_form", "改一个页面的生成参数（和界面同步）。params 的键见 describe_app 的 fields，例如 {\"prompt\":\"...\",\"sec\":12,\"winOn\":true,\"winFrames\":141,\"preset\":\"turbo8\",\"seedLock\":true,\"seed\":7}。新内核（0.5.20）还有：sigma 偏移 shiftV/shiftA、放大 up（latent 二采或超分）、ControlNet cn、dial 风格引导 dials、参考图读入大小 refSize、原片声音只锁一段 audioWin。",
      {"tab": TAB_P, "params": {"type": "object", "description": "要改的参数"}}, ["params"]),
    T("switch_tab", "把软件界面切到某个页面。", {"tab": TAB_P}, ["tab"]),
    T("list_models", "主模型（checkpoint）和 LoRA 列表。"),
    T("list_library", "素材库里的图片、视频、音频。", {"kind": {"type": "string", "enum": ["image", "video", "audio"]}, "query": {"type": "string", "description": "按文件名过滤"}, "limit": {"type": "integer"}}),
    T("add_asset", "把素材放进页面的素材格（slot 见 describe_app）。file 可以是本机任意文件的完整路径（会自动导入素材库），也可以是素材库里已有的文件。视频可以用 trim_start/trim_end 选取片段（秒）。",
      {"tab": TAB_P, "slot": {"type": "string", "description": "素材格，例如 ref 页：pics 人物图、video 参考视频、vids 附加参考视频、audio 音频参考"},
       "file": {"type": "string"}, "index": {"type": "integer", "description": "替换第几个（从 0 开始）；不填 = 加到最后"},
       "trim_start": {"type": "number"}, "trim_end": {"type": "number"}}, ["slot", "file"]),
    T("remove_asset", "从素材格里拿掉素材；不填 index = 清空这个格子。", {"tab": TAB_P, "slot": {"type": "string"}, "index": {"type": "integer"}}, ["slot"]),
    T("update_asset", "改素材格里某个素材的设置：视频选段 trim_start/trim_end（秒）、附加视频的 mp（参考分辨率）和 win（只给哪几个窗口，例如 \"0\" 或 \"0-2\"）。",
      {"tab": TAB_P, "slot": {"type": "string"}, "index": {"type": "integer"}, "trim_start": {"type": "number"}, "trim_end": {"type": "number"}, "mp": {"type": "string"}, "win": {"type": "string"}}, ["slot"]),
    T("library_remove", "把素材从素材库挪进回收站（不删文件）。", {"paths": {"type": "array", "items": {"type": "string"}}}, ["paths"]),
    T("library_restore", "从回收站恢复素材。", {"paths": {"type": "array", "items": {"type": "string"}}}, ["paths"]),
    T("load_storyboard_md", "在人物替换页读入 H3 分镜 md（按块分段生成）。传本机 md 文件路径，或直接传 text。", {"path": {"type": "string"}, "text": {"type": "string"}, "name": {"type": "string"}}),
    T("storyboard_md_set", "分镜 md：on = 要跑的分镜编号列表；merge = 跑完是否合并成一个视频；current = 在提示词框里显示/编辑哪一块。",
      {"on": {"type": "array", "items": {"type": "integer"}}, "merge": {"type": "boolean"}, "current": {"type": "integer"}}),
    T("storyboard_md_exit", "退出分镜 md，提示词框恢复原样。"),
    T("preview_generation", "按当前参数拼出要发给引擎的任务（不提交），并检查分窗口的提示词段数。", {"tab": TAB_P}),
    T("generate", "按页面当前参数提交生成（等同于点「生成」；读入了分镜 md 时按勾选的块排队）。on_window_mismatch：分窗口提示词段数不对时怎么办——abort 报错（默认）、split 按 [Shot n] 自动拆、ignore 照样生成。wait=true 时等到生成完再返回。",
      {"tab": TAB_P, "on_window_mismatch": {"type": "string", "enum": ["abort", "split", "ignore"]}, "wait": {"type": "boolean"}, "timeout_sec": {"type": "integer"}}),
    T("wait_for_jobs", "等任务跑完，返回成片路径或错误；超时就返回当前进度。", {"job_ids": {"type": "array", "items": {"type": "string"}}, "timeout_sec": {"type": "integer"}}, ["job_ids"]),
    T("cancel_job", "取消一个任务（正在跑或排队）。", {"job_id": {"type": "string"}}, ["job_id"]),
    T("cancel_all", "停掉正在跑的，并撤掉所有排队的任务。"),
    T("list_history", "历史记录（成片）。", {"tab": TAB_P, "status": {"type": "string", "enum": ["done", "failed"]}, "starred": {"type": "boolean"}, "query": {"type": "string"}, "limit": {"type": "integer"}}),
    T("get_history_item", "一条历史的完整信息：用户提示词、发给引擎的参数、结果、报错。", {"id": {"type": "string"}}, ["id"]),
    T("show_history_item", "在软件界面里打开这条历史的成片。", {"id": {"type": "string"}}, ["id"]),
    T("star_history", "收藏/取消收藏历史。", {"id": {"type": "string"}, "star": {"type": "boolean"}}, ["id"]),
    T("delete_history", "删除一条历史；delete_file=true 时连成片文件一起删。", {"id": {"type": "string"}, "delete_file": {"type": "boolean"}}, ["id"]),
    T("face_fix", "对一条已完成的成片再修一次脸（新引擎）。", {"id": {"type": "string"}}, ["id"]),
    T("upscale_history_item", "把一条已完成的成片单独超分（不再生成，声音照搬），结果作为新的一条进历史。name：relayvsr（×2）/ relayvsr-x4 / seedvr2 / seedvr2-7b / seedvr2-7b-sharp，要模型目录里有对应模型。",
      {"id": {"type": "string"}, "name": {"type": "string", "enum": ["relayvsr", "relayvsr-x4", "seedvr2", "seedvr2-7b"]}}, ["id"]),
    T("read_video_params", "读成片文件里记录的生成参数。", {"path": {"type": "string"}}, ["path"]),
    T("get_window_template", "长视频分窗口的改写规则模板（带这条视频的窗口时间），可以照着它把提示词改成 || 分段格式。", {"tab": TAB_P}),
    T("split_prompt_by_shots", "把页面提示词按 [Shot n] 自动拆成每个窗口一段（要先打开分窗口）。", {"tab": TAB_P}),
    T("engine_stop", "停掉 tela 引擎（正在跑的任务会被取消）。"),
    T("release_memory", "释放资源：mode=vram 只让引擎腾出显存；mode=all 停掉引擎并整理系统内存。", {"mode": {"type": "string", "enum": ["vram", "all"]}}),
    T("get_settings", "读软件设置（模型目录、显存上限、显卡、缓存位置、Spark、文本编码器、VAE 等）。"),
    T("update_settings", "改软件设置，例如 {\"vram_budget\":\"24gb\",\"gpu\":\"0\",\"cache_dir\":\"D:\\\\tela-cache\"}。会影响引擎启动的设置下次启动 tela 时生效。", {"settings": {"type": "object"}}, ["settings"]),
    T("cache_report", "tela 缓存占用（各类缓存和临时分片）。"),
    T("cache_clean", "清理缓存：paths 用 cache_report 返回的路径。", {"paths": {"type": "array", "items": {"type": "string"}}}, ["paths"]),
    T("list_refmods", "RefMod 列表（提前编码好的角色/物件参考）。"),
    T("build_refmod", "用参考图做一个 RefMod。", {"name": {"type": "string"}, "refs": {"type": "array", "items": {"type": "string"}, "description": "参考图的完整路径"}, "concept": {"type": "string"}, "description": {"type": "string"}, "size": {"type": "string"}}, ["name", "refs"]),
    T("get_log", "引擎日志的最后几行。", {"lines": {"type": "integer"}}),
    T("check_update", "检查软件更新（只检查，不安装）。"),
    T("api_request", "高级：直接调用软件后台接口（GET/POST /api/...），用于上面没覆盖的功能。", {"method": {"type": "string", "enum": ["GET", "POST"]}, "path": {"type": "string"}, "body": {"type": "object"}}, ["method", "path"]),
    T("ui_action", "高级：直接调用界面执行器的操作（describe、get_state、set_form、add_asset、remove_asset、update_asset、load_md、md_set、md_exit、preview、generate、get_window_template、split_by_shots、show_history、refresh、switch_tab）。", {"action": {"type": "string"}, "args": {"type": "object"}}, ["action"]),
]


def _launch():
    try:
        p = ok(http("GET", "/api/agent/ping", timeout=5))
        if p.get("ui"):
            return {"running": True, "ui": True, "version": p.get("version"), "note": "已经在运行"}
    except AppError:
        p = None
    exe = next(iter(ROOT.glob("*H3-tela Studio.exe")), None)
    if not p:
        if not exe:
            raise AppError(f"在 {ROOT} 没找到软件的 exe")
        subprocess.Popen([str(exe)], cwd=str(ROOT), creationflags=0x00000008 | 0x00000200 if os.name == "nt" else 0, close_fds=True)
    end = time.time() + 90
    while time.time() < end:
        time.sleep(2)
        try:
            p = http("GET", "/api/agent/ping", timeout=5)
            if p.get("ok") and p.get("ui"):
                return {"running": True, "ui": True, "version": p.get("version")}
        except AppError:
            pass
    raise AppError("90 秒内软件界面没有就绪：后台开着但界面没开的话，请打开软件窗口")


def _hist_filter(a):
    items = _hist()
    if a.get("tab"):
        items = [h for h in items if h.get("tab") == a["tab"]]
    if a.get("status"):
        items = [h for h in items if h.get("status") == a["status"]]
    if a.get("starred"):
        items = [h for h in items if h.get("star")]
    if a.get("query"):
        q = a["query"].lower()
        items = [h for h in items if q in ((h.get("request") or {}).get("prompt") or "").lower() or q in (h.get("out") or "").lower()]
    return [brief_hist(h) for h in items[: int(a.get("limit") or 20)]]


def call(name, a):
    tab = a.get("tab")
    if name == "app_status":
        st = ok(http("GET", "/api/status"))
        ping = http("GET", "/api/agent/ping")
        return {"ui_open": ping.get("ui"), "version": ping.get("version"), "tela": st.get("tela"), "gpu": st.get("gpu"), "sys": st.get("sys"),
                "current": st.get("current"), "queue": st.get("queue")}
    if name == "launch_app":
        return _launch()
    if name == "describe_app":
        d = ui("describe")
        cfg = http("GET", "/api/config")
        s = http("GET", "/api/settings")
        d["models"] = {"checkpoints": [{"name": c["name"], "path": c["path"], "gb": c.get("gb"), "unreadable": c.get("bad")} for c in cfg.get("checkpoints") or []],
                       "loras": [x["file"] for x in cfg.get("loras") or []], "loras_more": [x["file"] for x in cfg.get("loras_more") or []]}
        d["settings"] = s.get("settings")
        d["gpus"] = s.get("gpus")
        d["howto"] = ("流程：set_form 改参数 → add_asset 放素材 → preview_generation 检查 → generate（wait=true 等出片）。"
                      "分窗口（winOn）时提示词要用 || 按窗口分段：第 2 段起开头写「接着上一段的画面原样延续」，只写这个窗口新出现的镜头；get_window_template 有完整规则。")
        return d
    if name == "get_form":
        return ui("get_state", {"tab": tab})
    if name == "set_form":
        return ui("set_form", {"tab": tab, "params": a.get("params") or {}})
    if name == "switch_tab":
        return ui("switch_tab", {"tab": tab})
    if name == "list_models":
        return http("GET", "/api/config")
    if name == "list_library":
        items = _library()
        if a.get("kind"):
            items = [x for x in items if x.get("kind") == a["kind"]]
        if a.get("query"):
            items = [x for x in items if a["query"].lower() in (x.get("name") or "").lower()]
        return [{k: x.get(k) for k in ("path", "name", "kind", "meta")} for x in items[: int(a.get("limit") or 50)]]
    if name == "add_asset":
        it = resolve_asset(a.get("file"))
        item = {k: it.get(k) for k in ("path", "name", "kind", "meta", "poster", "strip")}
        props = {}
        if a.get("trim_start") is not None or a.get("trim_end") is not None:
            props["trim"] = {"start": a.get("trim_start") or 0, "end": a.get("trim_end")}
        return ui("add_asset", {"tab": tab, "slot": a["slot"], "item": item, "index": a.get("index"), "props": props}, timeout=60)
    if name == "remove_asset":
        return ui("remove_asset", {"tab": tab, "slot": a["slot"], "index": a.get("index")})
    if name == "update_asset":
        props = {}
        if a.get("trim_start") is not None or a.get("trim_end") is not None:
            props["trim"] = {"start": a.get("trim_start") or 0, "end": a.get("trim_end")}
        for k in ("mp", "win"):
            if k in a:
                props[k] = a[k]
        return ui("update_asset", {"tab": tab, "slot": a["slot"], "index": a.get("index") or 0, "props": props})
    if name == "library_remove":
        return ok(http("POST", "/api/inputs/clear", {"paths": a["paths"]}))
    if name == "library_restore":
        return ok(http("POST", "/api/inputs/restore", {"paths": a["paths"]}))
    if name == "load_storyboard_md":
        text, nm = a.get("text"), a.get("name")
        if not text:
            p = Path(str(a.get("path") or "").strip('"'))
            if not p.is_file():
                raise AppError("给 md 文件的完整路径，或直接传 text")
            text, nm = p.read_text(encoding="utf-8-sig"), nm or p.name
        return ui("load_md", {"name": nm or "storyboard.md", "text": text})
    if name == "storyboard_md_set":
        return ui("md_set", {k: a.get(k) for k in ("on", "merge", "current")})
    if name == "storyboard_md_exit":
        return ui("md_exit")
    if name == "preview_generation":
        return ui("preview", {"tab": tab})
    if name == "generate":
        r = ui("generate", {"tab": tab, "on_window_mismatch": a.get("on_window_mismatch") or "abort"}, timeout=120)
        if a.get("wait"):
            r["result"] = wait_jobs(r.get("job_ids") or [], a.get("timeout_sec") or 1800)
        return r
    if name == "wait_for_jobs":
        return wait_jobs(a.get("job_ids") or [], a.get("timeout_sec") or 600)
    if name == "cancel_job":
        return ok(http("POST", "/api/jobs/cancel", {"id": a["job_id"]}))
    if name == "cancel_all":
        return ok(http("POST", "/api/jobs/cancel_all", {}))
    if name == "list_history":
        return _hist_filter(a)
    if name == "get_history_item":
        h = next((x for x in _hist() if x.get("id") == a["id"]), None)
        if not h:
            raise AppError("历史里没有这一条")
        return {k: v for k, v in h.items() if k != "form"}
    if name == "show_history_item":
        return ui("show_history", {"id": a["id"]})
    if name == "star_history":
        return ok(http("POST", "/api/history/star", {"id": a["id"], "star": a.get("star", True)}))
    if name == "delete_history":
        return ok(http("POST", "/api/history/delete", {"id": a["id"], "file": bool(a.get("delete_file"))}))
    if name == "face_fix":
        return ok(http("POST", "/api/facefix", {"id": a["id"]}))
    if name == "upscale_history_item":
        return ok(http("POST", "/api/upscale", {"id": a["id"], "name": a.get("name") or "relayvsr"}))
    if name == "read_video_params":
        return ok(http("POST", "/api/meta", {"path": a["path"]}))
    if name == "get_window_template":
        return ui("get_window_template", {"tab": tab})
    if name == "split_prompt_by_shots":
        return ui("split_by_shots", {"tab": tab})
    if name == "engine_stop":
        return ok(http("POST", "/api/serve/stop", {}))
    if name == "release_memory":
        return ok(http("POST", "/api/release", {"mode": a.get("mode") or "vram"}, timeout=120))
    if name == "get_settings":
        s = ok(http("GET", "/api/settings"))
        return {k: s.get(k) for k in ("settings", "version", "gpus", "cache_default", "text_encoders", "vae", "models_ok", "models_note")}
    if name == "update_settings":
        r = ok(http("POST", "/api/settings", a.get("settings") or {}))
        try:
            ui("refresh", timeout=20)
        except AppError:
            pass
        return r
    if name == "cache_report":
        return ok(http("GET", "/api/cache"))
    if name == "cache_clean":
        return ok(http("POST", "/api/cache/clean", {"paths": a["paths"]}, timeout=600))
    if name == "list_refmods":
        return ok(http("GET", "/api/refmods"))
    if name == "build_refmod":
        return ok(http("POST", "/api/refmods/build", {k: a.get(k) for k in ("name", "refs", "concept", "description", "size") if a.get(k) is not None}, timeout=600))
    if name == "get_log":
        lines = ok(http("GET", "/api/log")).get("lines") or []
        return lines[-int(a.get("lines") or 60):]
    if name == "check_update":
        return ok(http("POST", "/api/update/check", {}, timeout=60))
    if name == "api_request":
        path = "/" + str(a["path"]).lstrip("/")
        if not path.startswith("/api/"):
            raise AppError("只能调用 /api/ 下的接口")
        return http(a["method"], path, a.get("body") if a["method"] == "POST" else None, timeout=300)
    if name == "ui_action":
        return ui(a["action"], a.get("args") or {}, timeout=120)
    raise AppError(f"没有这个工具：{name}")


# ---------------------------------------------------------------- MCP（stdio，JSON-RPC 2.0）
def send(msg):
    sys.stdout.buffer.write((json.dumps(msg, ensure_ascii=False) + "\n").encode("utf-8"))
    sys.stdout.buffer.flush()


def handle(m):
    mid, method, params = m.get("id"), m.get("method"), m.get("params") or {}
    if method == "initialize":
        want = params.get("protocolVersion") or "2024-11-05"
        return {"protocolVersion": want if want in ("2024-11-05", "2025-03-26", "2025-06-18") else "2025-03-26",
                "capabilities": {"tools": {"listChanged": False}},
                "serverInfo": {"name": "h3-tela-studio", "title": "WangYi AI Studio", "version": VERSION},
                "instructions": "控制WangYi AI Studio（本机 AI 视频生成软件）。先调 describe_app 了解页面、素材格和参数；生成参数和界面同步。"}
    if method == "ping":
        return {}
    if method == "tools/list":
        return {"tools": TOOLS}
    if method == "tools/call":
        name, args = params.get("name"), params.get("arguments") or {}
        try:
            out = call(name, args)
            return {"content": [{"type": "text", "text": json.dumps(out, ensure_ascii=False, indent=1)}]}
        except AppError as e:
            return {"content": [{"type": "text", "text": str(e)}], "isError": True}
        except Exception as e:
            return {"content": [{"type": "text", "text": f"{type(e).__name__}: {e}"}], "isError": True}
    if mid is None:
        return None                     # 通知（notifications/initialized 等）不用回
    raise LookupError(method)


def main():
    for line in sys.stdin.buffer:
        line = line.strip()
        if not line:
            continue
        try:
            m = json.loads(line.decode("utf-8-sig"))
        except Exception:
            send({"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": "Parse error"}})
            continue
        try:
            res = handle(m)
            if m.get("id") is not None:
                send({"jsonrpc": "2.0", "id": m["id"], "result": res})
        except LookupError:
            send({"jsonrpc": "2.0", "id": m.get("id"), "error": {"code": -32601, "message": f"Method not found: {m.get('method')}"}})
        except Exception as e:
            send({"jsonrpc": "2.0", "id": m.get("id"), "error": {"code": -32603, "message": str(e)}})


if __name__ == "__main__":
    main()
