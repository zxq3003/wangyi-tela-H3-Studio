# -*- coding: utf-8 -*-
"""原片脸部模糊：把参考视频里的脸模糊掉再交给 tela，人物替换时长相就只从人物图里来，
头、眼睛、嘴的动作还看得见。

做法和 Easy H3 的「H3 动作迁移预处理」一样：逐帧找最大的那张脸，
在脸框上盖一个边缘羽化的椭圆做高斯模糊。强度 1–5 档 = 脸宽 / 模糊半径（越小越糊），
「自动」按脸在画面里的大小定档。找脸用 YuNet（OpenCV Zoo，MIT 许可），在 CPU 上跑。

需要 numpy 和 onnxruntime（软件自带的 Python 里有）。用到时才 import。
"""
import math
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODEL = ROOT / "assets" / "face" / "face_detection_yunet_2023mar.onnx"
NOWIN = getattr(subprocess, "CREATE_NO_WINDOW", 0)

LEVEL_DIVISORS = {1: 40.0, 2: 26.0, 3: 18.0, 4: 13.0, 5: 9.0}
# 自动：脸框高度 / 画面高度 到多少时用哪一档（中间线性过渡）
AUTO_RATIOS = ((0.04, 0.0), (0.07, 1.0), (0.10, 2.0), (0.14, 3.0), (0.18, 4.0), (0.22, 5.0))
MAX_GAP = 12          # 中间漏检不超过这么多帧的，用最近一帧的脸框补上
SIDE = 640            # YuNet 的输入边长
SCORE = 0.6
_SESSION = None


def parse(value):
    """None（关）、1–5、或 "auto"。认 3 / 3档 / 自动 / auto / 关 / off。"""
    text = str(value if value is not None else "").strip().lower().replace("档", "").replace("级", "")
    if text in ("", "0", "关", "off", "none", "no", "false", "不模糊", "无"):
        return None
    if text in ("自动", "auto"):
        return "auto"
    if text.isdigit() and 1 <= int(text) <= 5:
        return int(text)
    raise ValueError(f"脸部模糊只能是 关 / 自动 / 1–5 档，得到「{value}」")


def _libs():
    try:
        import numpy as np
        import onnxruntime as ort
    except ImportError as e:
        raise RuntimeError("脸部模糊需要 numpy 和 onnxruntime，当前的 Python 里没有。请用软件自带的启动器运行") from e
    return np, ort


def _session():
    global _SESSION
    if _SESSION is None:
        np, ort = _libs()
        if not MODEL.is_file():
            raise RuntimeError(f"找不到人脸检测模型：{MODEL}")
        opt = ort.SessionOptions()
        opt.log_severity_level = 3
        # 模型文件按字节读进来再加载：路径里有中文也不受影响
        _SESSION = ort.InferenceSession(MODEL.read_bytes(), sess_options=opt, providers=["CPUExecutionProvider"])
    return _SESSION


def _detect(img):
    """img：640x640x3 的 BGR uint8。返回 [(x1, y1, x2, y2, score)]，坐标在 640 画布上，已做去重。"""
    np, _ = _libs()
    sess = _session()
    blob = img.astype(np.float32).transpose(2, 0, 1)[None]
    outs = dict(zip([o.name for o in sess.get_outputs()], sess.run(None, {"input": blob})))
    found = []
    for s in (8, 16, 32):
        cols = SIDE // s
        cls, obj, box = outs[f"cls_{s}"][0, :, 0], outs[f"obj_{s}"][0, :, 0], outs[f"bbox_{s}"][0]
        score = np.sqrt(np.clip(cls, 0, 1) * np.clip(obj, 0, 1))
        keep = np.nonzero(score >= SCORE)[0]
        if not len(keep):
            continue
        r, c = keep // cols, keep % cols
        cx, cy = (c + box[keep, 0]) * s, (r + box[keep, 1]) * s
        w, h = np.exp(box[keep, 2]) * s, np.exp(box[keep, 3]) * s
        for i in range(len(keep)):
            found.append((float(cx[i] - w[i] / 2), float(cy[i] - h[i] / 2), float(cx[i] + w[i] / 2), float(cy[i] + h[i] / 2), float(score[keep[i]])))
    found.sort(key=lambda b: -b[4])
    out = []
    for b in found:                                   # 重叠的框只留分数最高的
        if all(_iou(b, k) < 0.3 for k in out):
            out.append(b)
    return out


def _iou(a, b):
    ix = max(0.0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0.0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    union = (a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter
    return inter / union if union > 0 else 0.0


def face_boxes(src, width, height, progress=None):
    """每一帧最大的那张脸 (x1, y1, x2, y2)（原片坐标），没找到是 None。"""
    np, _ = _libs()
    scale = min(SIDE / width, SIDE / height)
    sw, sh = round(width * scale), round(height * scale)
    px, py = (SIDE - sw) // 2, (SIDE - sh) // 2
    cmd = ["ffmpeg", "-v", "error", "-i", str(src), "-vf",
           f"scale={sw}:{sh},pad={SIDE}:{SIDE}:{px}:{py}", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"]
    proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, creationflags=NOWIN)
    size, boxes = SIDE * SIDE * 3, []
    try:
        while True:
            buf = proc.stdout.read(size)
            if len(buf) < size:
                break
            img = np.frombuffer(buf, np.uint8).reshape(SIDE, SIDE, 3)
            found, k = _detect(img), 1.0
            if not found:
                # 贴脸的大特写超出了 YuNet 认得的大小：缩小一半再找一次
                small = np.zeros_like(img)
                small[:SIDE // 2, :SIDE // 2] = img[::2, ::2]
                found, k = _detect(small), 2.0
            if found:
                x1, y1, x2, y2, _s = max(found, key=lambda b: (b[2] - b[0]) * (b[3] - b[1]))
                boxes.append(((x1 * k - px) / scale, (y1 * k - py) / scale, (x2 * k - px) / scale, (y2 * k - py) / scale))
            else:
                boxes.append(None)
            if progress and len(boxes) % 48 == 0:
                progress(len(boxes))
    finally:
        proc.stdout.close()
        proc.wait()
    return boxes


def smooth_boxes(boxes):
    """短暂漏检用最近一帧补上，再做 5 帧中值防抖。"""
    found = [i for i, b in enumerate(boxes) if b is not None]
    if not found:
        return list(boxes)
    filled = []
    for i, b in enumerate(boxes):
        near = min(found, key=lambda j: abs(j - i))
        filled.append(b if b is not None else (boxes[near] if abs(near - i) <= MAX_GAP else None))
    out = []
    for i, b in enumerate(filled):
        if b is None:
            out.append(None)
            continue
        near = [x for x in filled[max(0, i - 2):i + 3] if x is not None]
        out.append(tuple(sorted(v[k] for v in near)[(len(near) - 1) // 2] if len(near) % 2 else
                         (sorted(v[k] for v in near)[len(near) // 2 - 1] + sorted(v[k] for v in near)[len(near) // 2]) / 2
                         for k in range(4)))
    return out


def level_divisor(level):
    if level < 0.5:
        return 0.0
    low = max(1, min(5, int(level)))
    high = min(5, low + 1)
    frac = min(1.0, max(0.0, level - low))
    return 1.0 / ((1 - frac) / LEVEL_DIVISORS[low] + frac / LEVEL_DIVISORS[high])


def auto_level(box, frame_height):
    ratio = (box[3] - box[1]) / max(1, frame_height)
    if ratio <= AUTO_RATIOS[0][0]:
        return 0.0
    for (r0, l0), (r1, l1) in zip(AUTO_RATIOS, AUTO_RATIOS[1:]):
        if ratio <= r1:
            return l0 + (l1 - l0) * (ratio - r0) / (r1 - r0)
    return AUTO_RATIOS[-1][1]


def blur_plan(boxes, setting, frame_height):
    """每一帧的模糊强度（0 = 不动）：固定档，或者「自动」按脸的大小、9 帧平均。"""
    if setting == "auto":
        raw = [auto_level(b, frame_height) if b is not None else 0.0 for b in boxes]
        levels = [sum(raw[max(0, i - 4):i + 5]) / len(raw[max(0, i - 4):i + 5]) for i in range(len(raw))]
    else:
        levels = [float(setting)] * len(boxes)
    return [level_divisor(lv) if b is not None else 0.0 for lv, b in zip(levels, boxes)]


def _box_blur(a, r, axis):
    """沿一个方向做宽 2r+1 的均值，边缘按最外一行/列延伸。"""
    np, _ = _libs()
    if r < 1:
        return a
    pad = [(0, 0)] * a.ndim
    pad[axis] = (r + 1, r)
    n = a.shape[axis]
    first = np.take(a, [0], axis=axis)
    c = np.cumsum(np.pad(a - first, pad, mode="edge"), axis=axis, dtype=np.float32)   # 减掉首行再累加：数值小，float32 够准
    hi = c[2 * r + 1:2 * r + 1 + n] if axis == 0 else c[:, 2 * r + 1:2 * r + 1 + n]
    lo = c[:n] if axis == 0 else c[:, :n]
    return (hi - lo) / np.float32(2 * r + 1) + first


def _gaussian(a, sigma):
    """高斯模糊（三次均值模糊叠加，和真正的高斯几乎一样，速度和半径无关）。a：H x W x C float32。"""
    w = math.sqrt(12 * sigma * sigma / 3 + 1)
    wl = int(w)
    if wl % 2 == 0:
        wl -= 1
    wl = max(1, wl)
    m = round((12 * sigma * sigma - 3 * wl * wl - 12 * wl - 9) / (-4 * wl - 4))
    for i in range(3):
        r = ((wl if i < m else wl + 2) - 1) // 2
        a = _box_blur(_box_blur(a, r, 0), r, 1)
    return a


def _erf(x):
    np, _ = _libs()
    t = 1.0 / (1.0 + 0.3275911 * np.abs(x))
    y = 1.0 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * np.exp(-x * x)
    return np.sign(x) * y


def blur_face(frame, box, divisor):
    """frame：H x W x 3 uint8（就地修改）。在脸框上盖一个边缘羽化的椭圆做高斯模糊。"""
    np, _ = _libs()
    if divisor <= 0:
        return
    x1, y1, x2, y2 = box
    height, width = frame.shape[0], frame.shape[1]
    bw, bh = max(1.0, x2 - x1), max(1.0, y2 - y1)
    cx, cy = (x1 + x2) / 2, (y1 + y2) / 2
    ax, ay = bw * 0.62, bh * 0.68                       # 眉毛到下巴、脸颊到脸颊
    sigma = max(1.5, bw / divisor)
    feather = max(1.0, bw * 0.06)
    margin = 3 * sigma + 3 * feather
    left, right = max(0, int(cx - ax - margin)), min(width, int(cx + ax + margin) + 1)
    top, bottom = max(0, int(cy - ay - margin)), min(height, int(cy + ay + margin) + 1)
    if right - left < 2 or bottom - top < 2:
        return
    region = frame[top:bottom, left:right].astype(np.float32)
    # 模糊半径大时先缩小再模糊再放大：结果看不出差别，速度快很多
    k = max(1, int(sigma / 2.5))
    if k > 1:
        rh, rw = region.shape[0], region.shape[1]
        hh, ww = -(-rh // k), -(-rw // k)
        padded = np.pad(region, ((0, hh * k - rh), (0, ww * k - rw), (0, 0)), mode="edge")
        small = padded.reshape(hh, k, ww, k, 3).mean(axis=(1, 3), dtype=np.float32)
        small = _gaussian(small, sigma / k)
        soft = np.repeat(np.repeat(small, k, axis=0), k, axis=1)[:rh, :rw]
        soft = _box_blur(_box_blur(soft, max(1, k // 2), 0), max(1, k // 2), 1)
    else:
        soft = _gaussian(region, sigma)
    ys = np.arange(top, bottom, dtype=np.float32)[:, None]
    xs = np.arange(left, right, dtype=np.float32)[None, :]
    distance = np.sqrt(((xs - cx) / ax) ** 2 + ((ys - cy) / ay) ** 2)
    inside = (1 - distance) * math.sqrt(ax * ay)
    mask = (0.5 * (1 + _erf(inside / (feather * 2 ** 0.5))))[..., None]
    frame[top:bottom, left:right] = np.clip(region * (1 - mask) + soft * mask + 0.5, 0, 255).astype(np.uint8)


def _gaps(flags, fps):
    """没有脸框的连续段，[(开始秒, 结束秒)]。"""
    out, start = [], None
    for i, ok in enumerate(list(flags) + [True]):
        if not ok and start is None:
            start = i
        elif ok and start is not None:
            out.append((round(start / fps, 2), round(i / fps, 2)))
            start = None
    return out


def blur_video(src, out, setting, meta, log=None):
    """把 src 里的脸模糊后写到 out（声音原样带过去）。
    meta：{width, height, fps}。返回 (成片路径, 统计)；一张脸都没找到时不生成新文件，返回 src。"""
    np, _ = _libs()
    setting = parse(setting)
    if setting is None:
        return str(src), {"frames": 0, "found": 0, "gaps": [], "text": "关"}
    width, height = int(meta.get("width") or 0), int(meta.get("height") or 0)
    fps = float(meta.get("fps") or 24) or 24.0
    if not width or not height:
        raise RuntimeError("脸部模糊：读不到视频的尺寸")
    raw = face_boxes(src, width, height, progress=(lambda n: log(f"脸部模糊：已找完 {n} 帧")) if log else None)
    boxes = smooth_boxes(raw)
    plan = blur_plan(boxes, setting, height)
    total, found = len(boxes), sum(1 for b in boxes if b is not None)
    stats = {"frames": total, "found": found, "detected": sum(1 for b in raw if b is not None), "gaps": _gaps([b is not None for b in boxes], fps)}
    if setting == "auto":
        lv = [auto_level(b, height) for b in boxes if b is not None]
        stats["text"] = f"自动，按脸的大小 {min(lv):.1f}–{max(lv):.1f} 档" if lv else "自动"
    else:
        stats["text"] = f"{setting} 档"
    if not found:
        return str(src), stats
    dec = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(src), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                           stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, creationflags=NOWIN)
    enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{width}x{height}", "-r", f"{fps:.6g}", "-i", "-",
                            "-i", str(src), "-map", "0:v", "-map", "1:a?", "-c:v", "libx264", "-crf", "14", "-preset", "fast", "-pix_fmt", "yuv420p",
                            "-c:a", "copy", "-shortest", str(out)],
                           stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=NOWIN)
    size, i = width * height * 3, 0
    try:
        while True:
            buf = dec.stdout.read(size)
            if len(buf) < size:
                break
            if i < total and boxes[i] is not None and plan[i] > 0:
                frame = np.frombuffer(buf, np.uint8).reshape(height, width, 3).copy()
                blur_face(frame, boxes[i], plan[i])
                buf = frame.tobytes()
            enc.stdin.write(buf)
            i += 1
    finally:
        dec.stdout.close()
        try:
            enc.stdin.close()
        except OSError:
            pass
        dec.wait()
        enc.wait()
    if not Path(out).exists() or Path(out).stat().st_size < 1000:
        raise RuntimeError("脸部模糊：写出视频失败")
    return str(out), stats


def face_mask(src, out, meta, log=None):
    """给局部重绘用的脸部遮罩：黑底，脸的位置是白色椭圆（白 = 重画，黑 = 保留）。
    src 是视频就出同样长的黑白视频，是图片就出一张 png。返回 (遮罩路径或 None, 统计)；一张脸都没找到返回 None。"""
    np, _ = _libs()
    width, height = int(meta.get("width") or 0), int(meta.get("height") or 0)
    fps = float(meta.get("fps") or 24) or 24.0
    if not width or not height:
        raise RuntimeError("脸部遮罩：读不到画面的尺寸")
    raw = face_boxes(src, width, height, progress=(lambda n: log(f"脸部遮罩：已找完 {n} 帧")) if log else None)
    boxes = smooth_boxes(raw)
    total, found = len(boxes), sum(1 for b in boxes if b is not None)
    stats = {"frames": total, "found": found, "gaps": _gaps([b is not None for b in boxes], fps)}
    if not found:
        return None, stats
    still = str(out).lower().endswith(".png")
    tail = ["-frames:v", "1", str(out)] if still else ["-c:v", "libx264", "-crf", "10", "-preset", "fast", "-pix_fmt", "yuv420p", str(out)]
    enc = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "gray", "-s", f"{width}x{height}", "-r", f"{fps:.6g}", "-i", "-"] + tail,
                           stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, creationflags=NOWIN)
    try:
        for b in boxes:
            frame = np.zeros((height, width), np.uint8)
            if b is not None:
                x1, y1, x2, y2 = b
                cx, cy = (x1 + x2) / 2, (y1 + y2) / 2
                ax, ay = max(2.0, (x2 - x1) * 0.72), max(2.0, (y2 - y1) * 0.82)      # 比脸框大一圈：带上发际线和下巴
                left, right = max(0, int(cx - ax)), min(width, int(cx + ax) + 1)
                top, bottom = max(0, int(cy - ay)), min(height, int(cy + ay) + 1)
                if right > left and bottom > top:
                    yy, xx = np.mgrid[top:bottom, left:right]
                    frame[top:bottom, left:right][((xx - cx) / ax) ** 2 + ((yy - cy) / ay) ** 2 <= 1.0] = 255
            enc.stdin.write(frame.tobytes())
            if still:
                break
    finally:
        try:
            enc.stdin.close()
        except OSError:
            pass
        enc.wait()
    if not Path(out).is_file() or Path(out).stat().st_size < 64:
        raise RuntimeError("脸部遮罩：写文件失败")
    return str(out), stats
