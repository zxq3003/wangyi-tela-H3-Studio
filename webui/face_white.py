# -*- coding: utf-8 -*-
"""原片人脸白模：把参考视频里原人物的头画成灰色深度图（白模），看不出是谁，但表情、嘴型、头的朝向都还在，
人物替换时新脸跟着原片的表情走。做法和 Easy H3 的白模一样：

  逐帧找脸（YuNet，和原来的脸部模糊同一套）→ 在脸周围的椭圆里用 Depth-Anything-V2 Large 算深度 →
  整段用同一个灰度范围画成浮雕（近亮远暗），椭圆边缘羽化。强度 1–5 档时深度图和模糊的脸按比例混合。

和 Easy H3 的区别：Easy H3 用 MediaPipe 分出整个头（含头发），这里没有 MediaPipe，按脸框的椭圆处理，
「遮罩尺寸 / 偏移」把椭圆放大、挪到头发上。

深度模型不随软件发：用户自己下载 depth_anything_v2_vitl.pth 或 .safetensors（和 ComfyUI 里的是同一个文件），
在设置里选。软件只带网络结构（assets/depth/*_graph.onnx，没有权重），权重从用户的文件读进内存交给 onnxruntime，
所以不用 torch。

有显卡就用显卡算：Windows 自带的 onnxruntime 是 DirectML 版（DmlExecutionProvider），Linux 云端装 onnxruntime-gpu
（CUDAExecutionProvider）；都没有、或者显卡上建不起来 / 跑到一半出错，自动退回 CPU 接着算。
环境变量 H3_DEPTH_DEVICE=cpu 可以强制只用 CPU。
"""
import gc
import json
import math
import os
import pickle
import struct
import subprocess
import threading
import zipfile
from pathlib import Path

import face_blur as fb

ROOT = Path(__file__).resolve().parent.parent
GRAPH = ROOT / "assets" / "depth" / "depth_anything_v2_vitl_graph.onnx"
GRAPH_INFO = ROOT / "assets" / "depth" / "depth_anything_v2_vitl_graph.json"
NOWIN = getattr(subprocess, "CREATE_NO_WINDOW", 0)
DOWNLOAD = "https://huggingface.co/depth-anything/Depth-Anything-V2-Large"
FILE_HINT = "depth_anything_v2_vitl.pth（或 .safetensors）"
# 在模型目录下找这些文件夹（和 ComfyUI 里其他深度节点放的位置一样）
DEPTH_DIRS = (("depthanything",), ("depth_anything",), ("depth-anything",), ("annotator", "depth-anything"), ("annotator", "depth_anything"))
DEPTH_DEFAULT, MASK_DEFAULT, UP_DEFAULT = 6, 130, -10
MASK_MIN, MASK_MAX, UP_MIN, UP_MAX = 60, 300, -50, 50
MEAN = (0.485, 0.456, 0.406)
STD = (0.229, 0.224, 0.225)
_LOCK = threading.Lock()
_NET = {"key": None, "sess": None}
GPU_PROVIDERS = ("CUDAExecutionProvider", "DmlExecutionProvider")
GPU_NEED_MB = 2500          # 显卡上跑白模大约要的显存（权重 1.3 GB + 中间结果），server 用它判断要不要先让 tela 腾显存


# ---------------------------------------------------------------- 设置

def parse(value):
    """None（不处理）或 {depth 1–6, mask 百分比, up 百分比}。

    认新写法 white / white:6 / white:6:130:-10，也认以前的脸部模糊（auto、1–5、模糊、blur）：一律当白模。"""
    text = str(value if value is not None else "").strip().lower().replace("档", "").replace("级", "")
    if text in ("", "0", "关", "off", "none", "no", "false", "不模糊", "不处理", "无"):
        return None
    cfg = {"depth": DEPTH_DEFAULT, "mask": MASK_DEFAULT, "up": UP_DEFAULT}
    if text in ("auto", "自动", "blur", "模糊", "white", "白模", "white_model", "on") or (text.isdigit() and 1 <= int(text) <= 5):
        return cfg
    head, _, rest = text.partition(":")
    if head not in ("white", "white_model", "白模"):
        raise ValueError(f"原片人脸只能是 不处理 / 白模，得到「{value}」")
    parts = [p for p in rest.replace(",", ":").split(":") if p.strip()]
    try:
        if len(parts) > 0:
            cfg["depth"] = max(1, min(6, int(parts[0])))
        if len(parts) > 1:
            cfg["mask"] = max(MASK_MIN, min(MASK_MAX, int(float(parts[1]))))
        if len(parts) > 2:
            cfg["up"] = max(UP_MIN, min(UP_MAX, int(float(parts[2]))))
    except ValueError:
        raise ValueError(f"白模设置写错了：「{value}」，应该像 white:6:130:-10") from None
    return cfg


def describe(cfg):
    if not cfg:
        return "不处理"
    up = cfg["up"]
    return (f"白模 {cfg['depth']} 档" + ("（纯深度）" if cfg["depth"] >= 6 else "")
            + f"，遮罩 {cfg['mask']}%" + (f"，往{'上' if up > 0 else '下'}挪 {abs(up)}%" if up else ""))


def find_models(models_dir):
    """模型目录里的 Depth-Anything-V2 Large（相对深度，不要 metric 版）。也看 ComfyUI 的 controlnet_aux 下载位置。"""
    base = Path(models_dir) if models_dir else None
    if not base:
        return []
    roots = [base.joinpath(*p) for p in DEPTH_DIRS]
    roots.append(base.parent / "custom_nodes" / "comfyui_controlnet_aux" / "ckpts" / "depth-anything")
    found = []
    for r in roots:
        if not r.is_dir():
            continue
        for folder, _dirs, files in os.walk(r):
            for n in sorted(files):
                low = n.lower()
                if low.startswith("depth_anything_v2_vitl") and "metric" not in low and low.endswith((".pth", ".safetensors")):
                    p = str(Path(folder) / n)
                    if p not in found:
                        found.append(p)
    return found


def pick_model(setting, models_dir):
    """(要用的文件或 None, 说明)。设置里填了就用那个，没填用模型目录里找到的第一个。"""
    chosen = str(setting or "").strip().strip('"')
    if chosen:
        if Path(chosen).is_file():
            return chosen, ""
        return None, f"设置里选的白模深度模型不在了：{chosen}"
    found = find_models(models_dir)
    if found:
        return found[0], ""
    return None, (f"人脸白模要 Depth-Anything-V2 Large 深度模型 {FILE_HINT}，还没找到。"
                  f"下载后放进模型目录的 depthanything 文件夹，或者到 设置 → 模型 里选这个文件")


# ---------------------------------------------------------------- 读权重（不用 torch）

def _np():
    try:
        import numpy as np
        import onnxruntime as ort
    except ImportError as e:
        raise RuntimeError("人脸白模需要 numpy 和 onnxruntime，当前的 Python 里没有。请用软件自带的启动器运行") from e
    return np, ort


def _bf16(np, raw):
    return (np.frombuffer(raw, np.uint16).astype(np.uint32) << 16).view(np.float32)


def read_safetensors(path):
    np, _ = _np()
    with open(path, "rb") as f:
        n = struct.unpack("<Q", f.read(8))[0]
        head = json.loads(f.read(n))
        base = 8 + n
        out = {}
        for k, v in head.items():
            if k == "__metadata__":
                continue
            a, b = v["data_offsets"]
            f.seek(base + a)
            raw = f.read(b - a)
            dt = v["dtype"]
            if dt == "F32":
                arr = np.frombuffer(raw, np.float32)
            elif dt == "F16":
                arr = np.frombuffer(raw, np.float16).astype(np.float32)
            elif dt == "BF16":
                arr = _bf16(np, raw)
            else:
                continue
            out[k] = arr.reshape(v["shape"])
    return out


class _Storage:
    def __init__(self, dtype):
        self.dtype = dtype


def read_pth(path):
    """PyTorch 存的 .pth（zip 格式）里的张量，读成 numpy。只认 state_dict 这种常见写法。"""
    np, _ = _np()
    kinds = {"FloatStorage": np.float32, "HalfStorage": np.float16, "BFloat16Storage": "bf16", "DoubleStorage": np.float64,
             "LongStorage": np.int64, "IntStorage": np.int32}
    with zipfile.ZipFile(path) as z:
        names = z.namelist()
        pkl = next((n for n in names if n.endswith("/data.pkl") or n == "data.pkl"), None)
        if not pkl:
            raise RuntimeError("这个 .pth 不是 PyTorch 新格式（zip），读不了，换 .safetensors 版")
        prefix = pkl[:-len("data.pkl")]
        cache = {}

        def load(dtype, key):
            if key not in cache:
                raw = z.read(f"{prefix}data/{key}")
                cache[key] = _bf16(np, raw) if dtype == "bf16" else np.frombuffer(raw, dtype)
            return cache[key]

        def rebuild(storage, offset, size, stride, *_a, **_k):
            dtype, key = storage
            flat = load(dtype, key)
            if not size:
                return flat[offset:offset + 1].reshape(()).astype(np.float32)
            item = flat.itemsize
            arr = np.lib.stride_tricks.as_strided(flat[offset:], shape=tuple(size), strides=tuple(s * item for s in stride))
            return np.ascontiguousarray(arr, np.float32)

        class U(pickle.Unpickler):
            def find_class(self, mod, name):
                if mod == "torch._utils" and name in ("_rebuild_tensor_v2", "_rebuild_tensor"):
                    return rebuild
                if mod == "torch" and name in kinds:
                    return _Storage(kinds[name])
                if mod == "collections" and name == "OrderedDict":
                    import collections
                    return collections.OrderedDict
                if mod == "torch._utils" and name == "_rebuild_parameter":
                    return lambda data, *_a, **_k: data
                raise pickle.UnpicklingError(f"不认识的内容 {mod}.{name}")

            def persistent_load(self, pid):
                # ('storage', 存储类型, key, 设备, 元素数)
                kind = pid[1]
                return (kind.dtype if isinstance(kind, _Storage) else np.float32, str(pid[2]))

        obj = U(z.open(pkl)).load()
    if isinstance(obj, dict) and "state_dict" in obj and isinstance(obj["state_dict"], dict):
        obj = obj["state_dict"]
    if isinstance(obj, dict) and "model" in obj and isinstance(obj["model"], dict):
        obj = obj["model"]
    return dict(obj)


def _weights(path):
    low = str(path).lower()
    sd = read_safetensors(path) if low.endswith(".safetensors") else read_pth(path)
    return {(k[7:] if k.startswith("module.") else k): v for k, v in sd.items()}


def gpu_available():
    """当前的 onnxruntime 能不能用显卡（不加载模型，只看装的是哪一版）。"""
    try:
        _np_, ort = _np()
    except RuntimeError:
        return False
    return any(p in ort.get_available_providers() for p in GPU_PROVIDERS)


def _providers(ort, device):
    """device：auto（有显卡就用）/ gpu / cpu。CPU 永远排在最后兜底。"""
    want = (os.environ.get("H3_DEPTH_DEVICE") or device or "auto").strip().lower()
    have = ort.get_available_providers()
    out = []
    if want != "cpu":
        if "CUDAExecutionProvider" in have:
            if hasattr(ort, "preload_dlls"):          # pip 装的 nvidia-*-cu12（onnxruntime-gpu[cuda,cudnn]）要先加载
                try:
                    ort.preload_dlls()
                except Exception:
                    pass
            out.append(("CUDAExecutionProvider", {"device_id": 0, "arena_extend_strategy": "kSameAsRequested",
                                                  "cudnn_conv_algo_search": "HEURISTIC"}))
        if "DmlExecutionProvider" in have:
            # 笔记本上第 0 块可能是核显：让 DirectML 挑性能最强的那块独显
            out.append(("DmlExecutionProvider", {"performance_preference": "high_performance", "device_filter": "gpu"}))
    out.append("CPUExecutionProvider")
    return out


def _session(path, device="auto"):
    """深度网络（同一个文件只加载一次；用完 release() 放掉内存）。返回的 session 带 _h3_device：gpu / cpu。"""
    np, ort = _np()
    key = (str(path), os.path.getmtime(path), device)
    with _LOCK:
        if _NET["key"] == key:
            return _NET["sess"]
        _NET["key"] = _NET["sess"] = None
        gc.collect()
        if not GRAPH.is_file() or not GRAPH_INFO.is_file():
            raise RuntimeError(f"找不到深度网络结构文件：{GRAPH}（软件不完整，重新解压完整包）")
        info = json.loads(GRAPH_INFO.read_text(encoding="utf-8"))
        sd = _weights(path)
        names, vals, bad = [], [], []
        for k, shape in info["tensors"].items():
            v = sd.get(k)
            if v is None or list(v.shape) != list(shape):
                bad.append(k)
                continue
            names.append(info["prefix"] + k)
            vals.append(ort.OrtValue.ortvalue_from_numpy(np.ascontiguousarray(v, np.float32)))
        if bad:
            raise RuntimeError(f"这个文件不是 Depth-Anything-V2 Large（vitl）相对深度模型，对不上的权重 {len(bad)} 个：{Path(path).name}。"
                               f"要的是 {FILE_HINT}，Small / Base / metric 版都不行")
        graph = GRAPH.read_bytes()

        def build(providers):
            opt = ort.SessionOptions()
            opt.log_severity_level = 3
            opt.add_external_initializers(names, vals)
            if any(p[0] == "DmlExecutionProvider" for p in providers if isinstance(p, tuple)):
                opt.enable_mem_pattern = False                      # DirectML 要求
                opt.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
            return ort.InferenceSession(graph, sess_options=opt, providers=providers)

        providers = _providers(ort, device)
        sess, err = None, ""
        if len(providers) > 1:
            try:
                sess = build(providers)
                if sess.get_providers()[0] not in GPU_PROVIDERS:   # onnxruntime 自己退回了 CPU
                    err = "显卡初始化失败"
            except Exception as e:                                  # 驱动太旧、显存不够等：退回 CPU
                err = str(e).strip().splitlines()[0][:160] if str(e).strip() else type(e).__name__
                sess = None
                gc.collect()
        if sess is None or sess.get_providers()[0] not in GPU_PROVIDERS:
            sess = sess or build(["CPUExecutionProvider"])
            sess._h3_device = "cpu"
            sess._h3_why = err
        else:
            sess._h3_device = "gpu"
            sess._h3_why = ""
        sess._h3_keep = vals                  # 权重的内存要一直留着
        _NET["key"], _NET["sess"] = key, sess
        return sess


def release():
    with _LOCK:
        _NET["key"] = _NET["sess"] = None
    gc.collect()


# ---------------------------------------------------------------- 图像小工具

def _resize(a, h, w):
    """双线性缩放（像素中心对齐）。a：H x W 或 H x W x C，float32。"""
    np, _ = _np()
    H, W = a.shape[0], a.shape[1]
    if (H, W) == (h, w):
        return a
    ys = np.clip((np.arange(h, dtype=np.float32) + 0.5) * (H / h) - 0.5, 0, H - 1)
    xs = np.clip((np.arange(w, dtype=np.float32) + 0.5) * (W / w) - 0.5, 0, W - 1)
    y0 = np.floor(ys).astype(np.int64)
    x0 = np.floor(xs).astype(np.int64)
    y1, x1 = np.minimum(y0 + 1, H - 1), np.minimum(x0 + 1, W - 1)
    wy, wx = (ys - y0), (xs - x0)
    if a.ndim == 3:
        wy, wx = wy[:, None, None], wx[None, :, None]
    else:
        wy, wx = wy[:, None], wx[None, :]
    rows = a[y0] * (1 - wy) + a[y1] * wy
    return (rows[:, x0] * (1 - wx) + rows[:, x1] * wx).astype(np.float32)


def geometry(box, cfg, height, width):
    """(left, top, right, bottom, weight)：脸框的羽化椭圆（遮罩尺寸放大、偏移上下挪），weight 是 H x W x 1 的覆盖度。"""
    np, _ = _np()
    x1, y1, x2, y2 = box
    bw, bh = max(1.0, x2 - x1), max(1.0, y2 - y1)
    scale, up = cfg["mask"] / 100.0, cfg["up"] / 100.0
    cx, cy = (x1 + x2) / 2, (y1 + y2) / 2 - bh * up
    ax, ay = bw * 0.62 * scale, bh * 0.68 * scale
    feather = max(1.0, bw * 0.06 * scale)
    margin = 4.5 + 3 * feather
    left, right = max(0, int(cx - ax - margin)), min(width, int(cx + ax + margin) + 1)
    top, bottom = max(0, int(cy - ay - margin)), min(height, int(cy + ay + margin) + 1)
    if right - left < 2 or bottom - top < 2:
        return None
    ys = np.arange(top, bottom, dtype=np.float32)[:, None]
    xs = np.arange(left, right, dtype=np.float32)[None, :]
    distance = np.sqrt(((xs - cx) / ax) ** 2 + ((ys - cy) / ay) ** 2)
    inside = (1 - distance) * math.sqrt(ax * ay)
    weight = (0.5 * (1 + fb._erf(inside / (feather * 2 ** 0.5))))[..., None].astype(np.float32)
    return left, top, right, bottom, weight


def _square(geo, height, width):
    """包住椭圆的正方形（可以超出画面，超出的部分按边缘像素延伸）。返回 (sx, sy, side)。"""
    left, top, right, bottom = geo[:4]
    side = max(right - left, bottom - top, 16)
    return int(round((left + right - side) / 2)), int(round((top + bottom - side) / 2)), int(side)


def _crop(np, frame, sx, sy, side):
    h, w = frame.shape[0], frame.shape[1]
    ys = np.clip(np.arange(sy, sy + side), 0, h - 1)
    xs = np.clip(np.arange(sx, sx + side), 0, w - 1)
    return frame[ys][:, xs]


def _infer(np, sess, crop, size):
    img = _resize(crop.astype(np.float32) / 255.0, size, size)
    img = (img - np.array(MEAN, np.float32)) / np.array(STD, np.float32)
    out = sess.run(None, {"image": np.ascontiguousarray(img.transpose(2, 0, 1)[None], np.float32)})[0]
    return out.reshape(size, size).astype(np.float32)


# ---------------------------------------------------------------- 整段视频

def _frames(src, width, height):
    np, _ = _np()
    dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(src), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                           stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, creationflags=NOWIN)
    size = width * height * 3
    try:
        while True:
            buf = dec.stdout.read(size)
            if len(buf) < size:
                break
            yield buf
    finally:
        dec.stdout.close()
        dec.wait()


def white_video(src, out, setting, meta, model, log=None, cancel=None, device="auto"):
    """把 src 里原人物的脸做成白模后写到 out（声音原样带过去）。
    meta：{width, height, fps}；model：深度模型文件；device：auto / gpu / cpu。
    返回 (成片路径, 统计)；一张脸都没找到时返回 src。统计里 device 是实际用的 gpu / cpu。"""
    np, _ = _np()
    cfg = parse(setting)
    if cfg is None:
        return str(src), {"frames": 0, "found": 0, "gaps": [], "text": "不处理"}
    width, height = int(meta.get("width") or 0), int(meta.get("height") or 0)
    fps = float(meta.get("fps") or 24) or 24.0
    if not width or not height:
        raise RuntimeError("人脸白模：读不到视频的尺寸")
    if not model or not Path(model).is_file():
        raise RuntimeError(f"人脸白模要 Depth-Anything-V2 Large 深度模型 {FILE_HINT}，到 设置 → 模型 里选这个文件")
    say = log or (lambda _m: None)
    raw = fb.face_boxes(src, width, height, progress=lambda n: say(f"人脸白模：已找完 {n} 帧的脸"))
    boxes = fb.smooth_boxes(raw)
    total, found = len(boxes), sum(1 for b in boxes if b is not None)
    stats = {"frames": total, "found": found, "detected": sum(1 for b in raw if b is not None),
             "gaps": fb._gaps([b is not None for b in boxes], fps), "text": describe(cfg)}
    if not found:
        return str(src), stats
    divs = fb.blur_plan(boxes, "auto", height)              # 强度不到 6 档时，深度图下面垫的模糊脸
    say("人脸白模：加载深度模型…")
    sess = _session(model, device)
    if sess._h3_device == "gpu":
        say("人脸白模：用显卡算深度")
    else:
        say("人脸白模：用 CPU 算深度（比显卡慢很多）" + (f"，显卡没用上：{sess._h3_why}" if sess._h3_why else ""))
    stats["device"] = sess._h3_device
    size = int(json.loads(GRAPH_INFO.read_text(encoding="utf-8"))["input"][-1])
    # 第一遍：每帧在椭圆外面的正方形里算深度
    depth, geos = {}, {}
    for i, buf in enumerate(_frames(src, width, height)):
        if cancel and cancel():
            raise RuntimeError("已取消")
        if i >= total or boxes[i] is None:
            continue
        geo = geometry(boxes[i], cfg, height, width)
        if geo is None:
            continue
        frame = np.frombuffer(buf, np.uint8).reshape(height, width, 3)
        sq = _square(geo, height, width)
        crop = _crop(np, frame, *sq)
        try:
            depth[i] = _infer(np, sess, crop, size)
        except Exception as e:
            if sess._h3_device != "gpu":
                raise
            # 显卡上跑到一半出错（显存被挤爆、驱动重置等）：换 CPU 从这一帧接着算
            say(f"人脸白模：显卡出错，改用 CPU 接着算（{str(e).strip()[:120]}）")
            release()
            sess = _session(model, "cpu")
            stats["device"] = "cpu"
            depth[i] = _infer(np, sess, crop, size)
        geos[i] = (geo, sq)
        if len(depth) % 24 == 0:
            say(f"人脸白模：深度 {len(depth)}/{found} 帧")
    if not depth:
        return str(src), stats
    # 整段同一个灰度范围，画面不闪
    lo = min(float(np.percentile(d, 2)) for d in depth.values())
    hi = max(float(np.percentile(d, 98)) for d in depth.values())
    span = max(hi - lo, 1e-6)
    enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{width}x{height}", "-r", f"{fps:.6g}", "-i", "-",
                            "-i", str(src), "-map", "0:v", "-map", "1:a?", "-c:v", "libx264", "-crf", "14", "-preset", "fast", "-pix_fmt", "yuv420p",
                            "-c:a", "copy", "-shortest", str(out)],
                           stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=NOWIN)
    blend = cfg["depth"] / 6.0
    try:
        for i, buf in enumerate(_frames(src, width, height)):
            if cancel and cancel():
                raise RuntimeError("已取消")
            if i in depth:
                (left, top, right, bottom, weight), (sx, sy, side) = geos[i]
                frame = np.frombuffer(buf, np.uint8).reshape(height, width, 3).copy()
                d = _resize(depth[i], side, side)
                d = fb._gaussian(d[..., None], max(2.0, side / 120.0))[..., 0]       # 去掉深度图的网格感
                d = d[top - sy:bottom - sy, left - sx:right - sx]
                shade = np.repeat((np.clip((d - lo) / span, 0, 1) * 255.0)[..., None], 3, axis=2)
                region = frame[top:bottom, left:right].astype(np.float32)
                mix = shade
                if blend < 1.0:
                    div = divs[i] if divs[i] > 0 else fb.LEVEL_DIVISORS[3]
                    soft = fb._gaussian(region, max(1.5, (right - left) / div))
                    mix = soft * (1 - blend) + shade * blend
                frame[top:bottom, left:right] = np.clip(region * (1 - weight) + mix * weight + 0.5, 0, 255).astype(np.uint8)
                buf = frame.tobytes()
            enc.stdin.write(buf)
    finally:
        try:
            enc.stdin.close()
        except OSError:
            pass
        enc.wait()
    if not Path(out).exists() or Path(out).stat().st_size < 1000:
        raise RuntimeError("人脸白模：写出视频失败")
    stats["depth_frames"] = len(depth)
    return str(out), stats
