# -*- coding: utf-8 -*-
"""在线大模型调用：供应商预设 + 多协议适配 + 剧本/分镜生成。

设计要点（参考 CineForge 的做法，但提示词是自己写的）：
- 统一走OpenAI 兼容协议为主，另外兼容 Anthropic / Gemini 两种返回格式。
- 未配置端点或Key 时走 local-mock 兜底：返回结构完整的示例数据，
  而不是抛错卡死用户流程。CineForge 也是这么做的。
- 提示词模板在本地，不依赖任何远程服务器。
"""
import json
import re
import time
import uuid

import urllib.request
import urllib.error


class _Resp:
    def __init__(self, code, text):
        self.status_code = code
        self.text = text
    def json(self):
        return json.loads(self.text)


def _post_json(url, headers, body, timeout):
    req = urllib.request.Request(url, data=json.dumps(body).encode('utf-8'),
                                 headers=headers, method='POST')
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return _Resp(r.status, r.read().decode('utf-8', 'replace'))
    except urllib.error.HTTPError as e:
        return _Resp(e.code, e.read().decode('utf-8', 'replace'))
    except (urllib.error.URLError, OSError, TimeoutError) as e:
        raise OSError(str(e))


import h3_templates

# ---------------- 供应商预设 ----------------
# 端点/模型取自 CineForge 的预设表（2026-10 时的主流型号），
# 用户可以在界面上改成任意 OpenAI 兼容端点。
PROVIDERS = [
    {"id": "deepseek", "label": "DeepSeek", "sub": "深度求索 · 便宜好用",
     "endpoint": "https://api.deepseek.com/v1", "model": "deepseek-flash",
     "mode": "openai", "keyLink": "https://platform.deepseek.com/",
     "keyHint": "在 platform.deepseek.com 充值后创建 API Key"},
    {"id": "qwen", "label": "通义千问", "sub": "阿里云 · 国内稳定",
     "endpoint": "https://dashscope.aliyuncs.com/compatible-mode/v1", "model": "qwen3.5-plus",
     "mode": "openai", "keyLink": "https://bailian.console.aliyun.com/",
     "keyHint": "阿里云百炼平台创建 Key"},
    {"id": "doubao", "label": "豆包", "sub": "字节跳动 · 国内",
     "endpoint": "https://ark.cn-beijing.volces.com/api/v3", "model": "doubao-seed-2-0-pro-260215",
     "mode": "openai", "keyLink": "https://console.volcengine.com/ark",
     "keyHint": "火山方舟控制台创建 API Key"},
    {"id": "kimi", "label": "Kimi", "sub": "月之暗面 · 长文本",
     "endpoint": "https://api.moonshot.cn/v1", "model": "kimi-k2.5",
     "mode": "openai", "keyLink": "https://platform.moonshot.cn/",
     "keyHint": "platform.moonshot.cn 创建 Key"},
    {"id": "zhipu", "label": "智谱 GLM", "sub": "清华系 · 有免费额度",
     "endpoint": "https://open.bigmodel.cn/api/paas/v4", "model": "glm-5",
     "mode": "openai", "keyLink": "https://open.bigmodel.cn/",
     "keyHint": "智谱开放平台注册即送免费额度"},
    {"id": "gemini", "label": "Gemini", "sub": "Google · 有免费额度",
     "endpoint": "https://generativelanguage.googleapis.com/v1beta/openai",
     "model": "gemini-3.1-pro-preview", "mode": "gemini",
     "keyLink": "https://aistudio.google.com/apikey",
     "keyHint": "Google AI Studio 免费申请 Key"},
    {"id": "openai", "label": "OpenAI", "sub": "GPT · 需要海外网络",
     "endpoint": "https://api.openai.com/v1", "model": "gpt-5.4-latest",
     "mode": "openai", "keyLink": "https://platform.openai.com/",
     "keyHint": "platform.openai.com 创建 Key"},
    {"id": "custom", "label": "自定义", "sub": "任意 OpenAI 兼容端点",
     "endpoint": "", "model": "", "mode": "openai",
     "keyLink": "", "keyHint": "填入你的端点和模型名"},
]
PROVIDER_MAP = {p["id"]: p for p in PROVIDERS}

DEFAULT_LLM = {"provider": "deepseek", "endpoint": "", "api_key": "", "model": "", "mode": "openai"}


class LlmError(Exception):
    pass


# ---------------- 配置解析 ----------------
def resolve_config(cfg):
    """把界面传来的配置补全成可用的调用参数。
    没填端点/Key 时 mode=mock，前端据此提示"还没配置"。"""
    cfg = {**DEFAULT_LLM, **(cfg or {})}
    pid = cfg.get("provider") or "deepseek"
    preset = PROVIDER_MAP.get(pid, {})
    endpoint = (cfg.get("endpoint") or "").strip() or preset.get("endpoint", "")
    api_key = (cfg.get("api_key") or "").strip()
    model = (cfg.get("model") or "").strip() or preset.get("model", "")
    mode = (cfg.get("mode") or preset.get("mode") or "openai").strip()
    return {
        "provider": pid,
        "label": preset.get("label", pid),
        "endpoint": endpoint.rstrip("/"),
        "api_key": api_key,
        "model": model,
        "mode": mode,
        "configured": bool(endpoint and api_key),
    }


# ---------------- 单次调用 ----------------
def _temperature_for(model, requested):
    """个别模型只接受固定温度，传别的会报错。"""
    n = (model or "").strip().lower()
    if "kimi" in n and "k2" in n:
        return 1
    return requested


def chat(cfg, system, user, temperature=0.7, timeout=300, max_tokens=None):
    """调一次大模型，返回纯文本。
    默认 300 秒：实测生成长剧本要 80 秒左右，免费端点（ModelScope 等）更慢，
    超时给太短会让用户等半天最后报一句看不懂的错。
    max_tokens: 不传用端点默认；长输出场景（如 H3 六段提示词批量转换）必须显式给，
    不少端点默认只有 4096，会被截断成半截 JSON/半截提示词。"""
    """调一次大模型，返回纯文本。"""
    if not cfg["configured"]:
        raise LlmError("还没有配置大模型 API：去「设置」页填端点和 Key，或换一个供应商试。")
    if not cfg["model"]:
        raise LlmError("还没有填模型名。")

    if cfg["mode"] == "anthropic":
        url = cfg["endpoint"].rstrip("/") + "/messages"
        headers = {"x-api-key": cfg["api_key"], "anthropic-version": "2023-06-01",
                   "content-type": "application/json"}
        body = {"model": cfg["model"], "max_tokens": max_tokens or 8000,
                "temperature": _temperature_for(cfg["model"], temperature),
                "system": system, "messages": [{"role": "user", "content": user}]}
    elif cfg["mode"] == "gemini":
        # 走 OpenAI 兼容端点，仅返回结构不同
        url = cfg["endpoint"].rstrip("/") + "/chat/completions"
        headers = {"Authorization": f"Bearer {cfg['api_key']}", "content-type": "application/json"}
        body = {"model": cfg["model"],
                "temperature": _temperature_for(cfg["model"], temperature),
                "messages": [{"role": "system", "content": system},
                             {"role": "user", "content": user}]}
    else:
        url = cfg["endpoint"] + "/chat/completions"
        headers = {"Authorization": f"Bearer {cfg['api_key']}", "content-type": "application/json"}
        body = {"model": cfg["model"],
                "temperature": _temperature_for(cfg["model"], temperature),
                "messages": [{"role": "system", "content": system},
                             {"role": "user", "content": user}]}
    if max_tokens and cfg["mode"] != "anthropic":
        body["max_tokens"] = max_tokens

    try:
        r = _post_json(url, headers, body, timeout)
    except Exception as e:
        raise LlmError(f"连不上 {cfg['label']}：{e}")
    if r.status_code != 200:
        detail = r.text[:400]
        # 401/403 基本都是 key 的问题，直接说人话
        if r.status_code in (401, 403):
            raise LlmError(f"{cfg['label']} 拒绝了你的 Key（{r.status_code}）。检查 API Key 是否填错、是否已过期、账户是否有余额。")
        if r.status_code == 404:
            raise LlmError(f"{cfg['label']} 返回 404：端点或模型名不对。当前端点 {cfg['endpoint']}，模型 {cfg['model']}。")
        if r.status_code == 429:
            raise LlmError(f"{cfg['label']} 限流了（429）：等一会儿再试，或换个模型。")
        raise LlmError(f"{cfg['label']} 调用失败（{r.status_code}）：{detail}")

    data = r.json()
    text = ""
    if cfg["mode"] == "anthropic":
        text = "".join(c.get("text", "") for c in data.get("content", []) if c.get("type") == "text")
    else:
        choices = data.get("choices") or []
        if choices:
            msg = choices[0].get("message") or {}
            text = msg.get("content") or ""
            # 有些模型（如 k2 系列）把内容放在 reasoning_content 之外的结构里
            if not text and choices[0].get("text"):
                text = choices[0]["text"]
    text = (text or "").strip()
    if not text:
        raise LlmError(f"{cfg['label']} 返回了空内容。多半是提示词太长超出模型上下文，或者模型返回了非文本结果。")
    return text


def test_connection(cfg):
    """设置页的「测试连接」。发一个极短的请求，验证端点/Key/模型三件套。"""
    c = resolve_config(cfg)
    if not c["configured"]:
        return {"ok": False, "message": "还没填端点和 API Key。"}
    try:
        txt = chat(c, "你是一个只回复一个字的机器人。", "只回复：好", temperature=0.1, timeout=45)
        return {"ok": True, "message": f"连接成功，{c['label']} / {c['model']} 返回：{txt[:20]}"}
    except LlmError as e:
        return {"ok": False, "message": str(e)}


# ---------------- JSON 提取 ----------------
def extract_json(text):
    """大模型爱在 JSON 外面裹markdown 代码块或前后废话，这里把它挖出来。"""
    t = (text or "").strip()
    # 去掉 ```json ... ```
    m = re.search(r"```(?:json)?\s*([\s\S]*?)```", t)
    if m:
        t = m.group(1).strip()
    try:
        return json.loads(t)
    except Exception:
        pass
    # 抓最外层的大括号
    m = re.search(r"\{[\s\S]*\}", t)
    if m:
        try:
            return json.loads(m.group(0))
        except Exception:
            pass
    return None


# ================= 剧本生成 =================
SCRIPT_SYSTEM = (
    "你是一位资深短剧/微电影编剧兼分镜师，服务于AI 视频生成流水线。"
    "你的产出会直接喂给分镜环节，所以必须结构清晰、信息完整、可执行。"
    "只输出 JSON，不要任何解释、前后缀或markdown 代码块标记。"
)

SCRIPT_PROMPT = """根据下面的创意，写一份适合 AI 视频生成的短剧/微电影剧本。

创意：
{idea}

时长：{duration}
{extra}

请输出**严格符合以下结构**的 JSON（不要任何额外文字）：
{{
  "title": "剧名",
  "logline": "一句话故事（30字内）",
  "genre": "题材，如 都市悬疑 / 古风虐恋 / 科幻",
  "duration": "{duration}",
  "characters": [
    {{ "name": "角色名", "role": "主角/反派/配角", "age": "年龄或'青年'",
      "appearance": "外貌特征，AI 出图要能直接用，如'黑色短发、深邃眼、高瘦'",
      "personality": "性格特点", "arc": "人物弧光：从什么变成什么" }}
  ],
  "scenes": [
    {{ "name": "场景名", "location": "具体地点", "time": "日/夜",
      "atmosphere": "氛围与光线基调", "keyElements": ["关键陈设1", "关键陈设2"] }}
  ],
  "props": ["需要保持一致的关键道具，AI 出图要能识别"],
  "opening": "前3秒抓人的钩子（爆点）",
  "structure": {{ "act1": "建置", "act2": "冲突升级", "act3": "反转", "ending": "结尾留悬念" }},
  "scriptBody": "完整剧本正文，格式如下：\\n\\n## 场次1 地点 时间\\n**画面**：...\\n**动作**：...\\n**台词**：\\n- 角色名：台词\\n\\n## 场次2 ..."
}}

要求：
1. characters 的 appearance 必须具体到能被 Stable Diffusion / Nano Banana 画出来，不要写"英俊"这种空话。
2. scriptBody 用标准的场次格式，每个画面都要能被拆成独立分镜。
3. 台词用中文口语，短剧节奏，冲突要快。
4. 只输出 JSON。"""


def mock_script(idea, duration="30秒"):
    """没配 API 时的兜底数据。结构跟真输出完全一致，前端无需分支处理。"""
    idea = (idea or "").strip() or "一个悬疑故事"
    return {
        "title": "示例剧本（未配置 API）",
        "logline": f"关于「{idea[:20]}」的一个示例故事。",
        "genre": "悬疑",
        "duration": duration,
        "characters": [
            {"name": "林晚", "role": "主角", "age": "青年",
             "appearance": "黑色短发及肩，深邃眼型，皮肤白皙，穿深色风衣",
             "personality": "表面冷静，内心执拗", "arc": "从隐忍退让到主动反击"},
            {"name": "沈括", "role": "反派", "age": "中年",
             "appearance": "西裝笔挺，戴金丝眼镜，头发梳得一丝不苟",
             "personality": "儒雅外表下极度贪婪", "arc": "从暗中操控到彻底暴露"},
        ],
        "scenes": [
            {"name": "旧公寓", "location": "老式公寓楼走廊", "time": "夜",
             "atmosphere": "昏暗路灯、潮湿墙面", "keyElements": ["老式铁门", "闪烁灯管"]},
            {"name": "天台", "location": "写字楼天台", "time": "夜",
             "atmosphere": "冷风、城市霓虹底光", "keyElements": ["水塔", "护栏"]},
        ],
        "props": ["一枚旧戒指", "泛黄照片"],
        "opening": "她推开门，看见失踪三年的自己站在房间里。",
        "structure": {"act1": "发现自己的房间却无人", "act2": "被一步步引导到真相",
                      "act3": "反转：真正的猎物另有其人", "ending": "镜头落在照片上的陌生面孔"},
        "scriptBody": f"【示例内容】你在设置里配置了 API Key 后，这里会是完整的剧本正文。\n\n"
                      f"当前创意：{idea}\n时长：{duration}\n\n"
                      "场次1 旧公寓 夜\n"
                      "画面：昏暗走廊尽头的房门，门缝透出光。\n"
                      "动作：林晚缓慢靠近，手悬在门把手上方。\n"
                      "台词：\n- 林晚：谁在里面？\n\n"
                      "场次2 房间内 夜\n"
                      "画面：房间整洁如昨，桌上放着三年前的自己。\n"
                      "动作：林晚后退半步，瞳孔收缩。\n"
                      "台词：\n- 林晚：不可能……",
        "mock": True,
    }


def generate_script(cfg, idea, duration="30秒", extra=""):
    idea = (idea or "").strip()
    if not idea:
        raise LlmError("先写一句创意，比如'一个记忆被卖掉的女孩发现自己从没活过'。")
    c = resolve_config(cfg)
    if not c["configured"]:
        return {"script": mock_script(idea, duration), "model": "示例数据（未配置 API）", "mock": True}

    txt = chat(c, SCRIPT_SYSTEM, SCRIPT_PROMPT.format(
        idea=idea, duration=duration,
        extra=("\n额外要求：\n" + extra) if (extra or "").strip() else ""), temperature=0.85)
    data = extract_json(txt)
    if not data or not isinstance(data, dict):
        raise LlmError("大模型返回的内容不是预期的 JSON。换一个模型再试，或把创意写得更明确些。")
    if not data.get("scriptBody"):
        raise LlmError("大模型返回的剧本缺少正文（scriptBody）。换个模型重试。")
    return {"script": data, "model": f"{c['label']} / {c['model']}", "mock": False}


# ================= 分镜生成 =================
STORYBOARD_SYSTEM = (
    "你是一位电影分镜师（storyboard artist）。"
    "你的任务是把剧本拆解成可直接用于 AI 出图/出视频的分镜提示词。"
    "只输出 JSON，不要任何解释或markdown 代码块标记。"
)

STORYBOARD_PROMPT = """把下面的剧本拆解成分镜提示词。

【剧本正文】
{scriptBody}

【角色档案】（必须严格保持外貌一致，这是 AI 出图不崩脸的关键）
{characters}

【场景档案】
{scenes}

【关键道具】
{props}

总时长：{duration}
{shotRules}
{extra}

请输出**严格符合以下结构**的 JSON（不要任何额外文字）：
{{
  "groups": [
    {{
      "groupNumber": 1,
      "groupTitle": "组标题，如'开场悬念'",
      "timeRange": "0:00-0:15",
      "bridgeState": "这一组结束时的画面状态，说明下一组该从哪里接",
      "shots": [
        {{
          "shotNumber": 1,
          "timeRange": "0:00-0:10",
          "shotType": "景别：远景/全景/中景/近景/特写",
          "cameraMove": "运镜：固定/推镜/拉镜/摇镜/跟镜/手持",
          "productionMode": "dialogue(文戏)/action(武戏)/montage(蒙太奇) 三选一",
          "action": "画面内容描述，要具体到能被AI 画出来",
          "lighting": "光线：光源方向、色调、明暗",
          "dialogue": "台词（无则留空）",
          "soundDesign": "音效与环境声",
          "assetRefs": ["@character:角色名", "@scene:场景名", "@prop:道具名"],
          "dramaticTension": 1到10的整数,
          "timeline": "本镜头的时间线，必须精确到秒：0-3秒：谁在做什么+什么运镜+什么表情；4-6秒：接着做什么；7-10秒：结果。每段都要写清主体动作、运镜方式、表情变化",
          "imagePrompt": "AI 出图提示词，中英文都要（中英对照），描述主体+动作+环境+光线+镜头+风格"
        }}
      ]
    }}
  ]
}}

要求：
1. 镜头时长必须严格遵守上面的秒数档位规则（这是 MiniMax H3 的硬标准），总时长匹配 {duration}。
2. imagePrompt 必须包含角色外貌的关键特征（从角色档案抄），保证同一角色跨镜头一致。
3. 景别和运镜要有变化，不要连续三个相同景别。
4. dramaticTension 体现情绪起伏，高潮镜头给 8-10。
5. assetRefs 只引用上面档案里实际存在的角色/场景/道具，用@character: / @scene: / @prop: 前缀。
   **每个镜头的 assetRefs 必须包含**：
   - 至少一个 @scene（本镜头所在的场景，每个镜头都要有场景图，否则前后镜头场景会不一致）；
   - 所有出镜人物都要写 @character（路人也要用角色档案里的名字，方便前后镜头保持同一个人）。
   漏掉会导致 AI 出视频时人物和场景在镜头之间对不上。
6. **timeline 是这个镜头的秒级分镜脚本**：把镜头时间从 0 秒切到镜头结束，每 2-3 秒一段，
   每段必须写清「谁在做什么 + 什么运镜 + 什么表情/情绪」，最后一段落到结果或悬念。
   例（10 秒镜头）：
   "0-3秒：阳光刺眼、人流虚化；小青眯眼，快步追上男生并挽住他的手臂，镜头跟拍中景。
    4-6秒：男生身体僵住、表情懵，镜头推近到近景。
    7-10秒：男生甩开她的手后退一步，镜头摇到全景定格。"
7. 只输出 JSON。"""


def _mock_groups(script=None, seconds=10):
    """兜底示例：结构与真输出一致。镜头时长按 H3 秒数档位整切。"""
    n = seconds if seconds in (5, 10, 15) else 10
    title = (script or {}).get("title", "示例分镜")

    def rng(i):  # 第 i 个镜头（从 0 起）的 0 起点连续时间段
        a, b = i * n, (i + 1) * n
        fmt = lambda t: f"{t // 60}:{t % 60:02d}"
        return f"{fmt(a)}-{fmt(b)}"

    return [
        {"groupNumber": 1, "groupTitle": f"开场（{title}）",
         "timeRange": f"0:00-{(2 * n) // 60}:{(2 * n) % 60:02d}",
         "bridgeState": "主角站在门口，手已握住门把手，门内透出光——下一组从推门进屋接。",
         "shots": [
             {"shotNumber": 1, "timeRange": rng(0), "shotType": "远景",
              "cameraMove": "固定", "productionMode": "montage",
              "action": "老式公寓楼走廊纵深构图，尽头一扇门缝透出暖光，墙面潮湿有水渍",
              "timeline": "0-2秒：走廊纵深，镜头缓推，灯管闪烁\n2-5秒：门缝暖光变亮，镜头推近特写",
              "lighting": "走廊灯管闪烁，暖黄与青灰对撞", "dialogue": "", "soundDesign": "远处滴水声、电流嗡鸣",
              "assetRefs": ["@scene:旧公寓"], "dramaticTension": 2,
              "imagePrompt": "cinematic wide shot, dim apartment corridor, single door with warm light spilling out, damp concrete wall, flickering fluorescent tube, moody teal and amber contrast, film grain, 35mm"},
             {"shotNumber": 2, "timeRange": rng(1), "shotType": "近景",
              "cameraMove": "推镜", "productionMode": "dialogue",
              "action": "林晚（黑色短发及肩、深邃眼型、深色风衣）的侧脸，手缓缓抬起悬在门把手上方，眼神警惕",
              "timeline": "0-2秒：侧脸特写，镜头微推，眯眼警惕\n2-5秒：手抬起悬在门把手上方，呼吸放慢",
              "lighting": "门缝暖光打亮半张脸，另一半在阴影里", "dialogue": "谁在里面？",
              "soundDesign": "呼吸声放大，心跳渐起", "assetRefs": ["@character:林晚", "@scene:旧公寓"],
              "dramaticTension": 5,
              "imagePrompt": "close-up portrait, young Asian woman with shoulder-length black hair, deep-set eyes, dark trench coat, hand hovering above door handle, half face lit by warm door light, other half in shadow, cinematic lighting, highly detailed, 85mm"},
         ]},
        {"groupNumber": 2, "groupTitle": "真相一角",
         "timeRange": f"{(2 * n) // 60}:{(2 * n) % 60:02d}-{(4 * n) // 60}:{(4 * n) % 60:02d}",
         "bridgeState": "房间内灯光骤亮，桌上放着三年前的自己——下一组从她后退的反应接。",
         "shots": [
             {"shotNumber": 3, "timeRange": rng(2), "shotType": "全景",
              "cameraMove": "摇镜", "productionMode": "montage",
              "action": "房间整洁如昨，桌面上放着与自己一模一样的人，保持坐姿，一动不动",
              "timeline": "0-2秒：空房间全景，镜头缓摇，惨白顶光\n2-5秒：桌上同款身影入画，镜头推近，静止",
              "lighting": "顶灯惨白，室内无阴影", "dialogue": "", "soundDesign": "耳鸣，绝对安静",
              "assetRefs": ["@character:林晚", "@scene:旧公寓"], "dramaticTension": 8,
              "imagePrompt": "wide interior shot, perfectly tidy apartment, identical woman sitting motionless at a desk, cold white ceiling light, unsettling stillness, symmetrical composition, cinematic, highly detailed"},
             {"shotNumber": 4, "timeRange": rng(3), "shotType": "中景",
              "cameraMove": "手持", "productionMode": "dialogue",
              "action": "林晚连退三步撞到墙上，手中那枚旧戒指掉落，在地板上弹跳",
              "timeline": "0-2秒：手部特写，戒指脱手，镜头下摇\n2-5秒：撞墙后退，手持晃动，瞪大双眼",
              "lighting": "顶灯忽明忽暗", "dialogue": "不可能……",
              "soundDesign": "撞击声、戒指弹地声", "assetRefs": ["@character:林晚", "@prop:旧戒指"],
              "dramaticTension": 9,
              "imagePrompt": "medium shot, young woman with black hair stumbling backward against wall, ring falling from her hand, handheld camera feel, flickering cold light, dynamic motion blur, cinematic"},
         ]},
    ]


def _norm_groups(raw):
    """把模型输出规整成统一结构，缺字段的给默认值，避免前端到处判空。"""
    if not isinstance(raw, list) or not raw:
        return _mock_groups()
    out = []
    for gi, g in enumerate(raw):
        if not isinstance(g, dict):
            continue
        shots = []
        for si, s in enumerate(g.get("shots") or []):
            if not isinstance(s, dict):
                continue
            refs = s.get("assetRefs")
            if isinstance(refs, str):
                refs = [refs]
            try:
                tension = int(float(s.get("dramaticTension") or 5))
            except (TypeError, ValueError):
                tension = 5
            shots.append({
                "shotNumber": _num(s.get("shotNumber"), si + 1),
                "timeRange": str(s.get("timeRange") or ""),
                "shotType": str(s.get("shotType") or ""),
                "cameraMove": str(s.get("cameraMove") or ""),
                "productionMode": str(s.get("productionMode") or "").strip().lower(),
                "action": str(s.get("action") or ""),
                "lighting": str(s.get("lighting") or ""),
                "dialogue": str(s.get("dialogue") or ""),
                "soundDesign": str(s.get("soundDesign") or ""),
                "assetRefs": [str(x) for x in (refs or [])],
                "dramaticTension": max(1, min(10, tension)),
                "timeline": str(s.get("timeline") or "").strip(),
                "imagePrompt": str(s.get("imagePrompt") or s.get("prompt") or ""),
                # 二段转换产物：已有值要保留（拆完镜转好后再重新拆的极端情况少见，
                # 但 _norm_groups 也被 /api/projects 回读路径复用时不能吞掉）
                "videoPrompt": str(s.get("videoPrompt") or ""),
            })
        if not shots:
            continue
        out.append({
            "groupNumber": _num(g.get("groupNumber"), gi + 1),
            "groupTitle": str(g.get("groupTitle") or f"第 {gi + 1} 组"),
            "timeRange": str(g.get("timeRange") or ""),
            "bridgeState": str(g.get("bridgeState") or ""),
            "shots": shots,
        })
    return out or _mock_groups()


def _num(v, d):
    try:
        return int(float(v))
    except (TypeError, ValueError):
        return d


def generate_storyboard(cfg, script, extra="", shot_seconds=None):
    """script = {scriptBody, characters, scenes, props, duration}
    shot_seconds: MiniMax H3 秒数档位 5/10/15，None 时从 duration 字符串猜。"""
    script = script or {}
    body = (script.get("scriptBody") or "").strip()
    if not body:
        raise LlmError("还没有剧本正文，无法拆分镜。先跑第一步「生成剧本」。")

    if shot_seconds not in (5, 10, 15):
        shot_seconds = guess_shot_seconds(script.get("duration"))
    rules = h3_templates.storyboard_rules(shot_seconds)

    c = resolve_config(cfg)
    chars = script.get("characters") or []
    scenes = script.get("scenes") or []
    props = script.get("props") or []
    if not c["configured"]:
        return {"groups": _mock_groups(script, shot_seconds), "shot_seconds": shot_seconds,
                "model": "示例数据（未配置 API）", "mock": True}

    txt = chat(c, STORYBOARD_SYSTEM, STORYBOARD_PROMPT.format(
        scriptBody=body[:12000],
        characters=json.dumps(chars, ensure_ascii=False, indent=2)[:4000] if chars
                   else "（剧本未提供角色档案。请只根据正文里明确写到的外貌信息来写；正文没写外貌的，"
                        "appearance 留空字符串，不要凭空编造外貌——编出来的外貌会和用户后续设定冲突）",
        scenes=json.dumps(scenes, ensure_ascii=False, indent=2)[:2500] if scenes else "（无场景档案）",
        props=json.dumps(props, ensure_ascii=False)[:1200] if props else "（无道具）",
        duration=script.get("duration") or "30秒",
        shotRules=rules,
        extra=("\n额外要求：\n" + extra) if (extra or "").strip() else "",
    ), temperature=0.4)

    data = extract_json(txt)
    if not data or not isinstance(data, dict):
        raise LlmError("大模型返回的内容不是预期的 JSON。换一个模型再试。")
    groups = _norm_groups(data.get("groups"))
    return {"groups": groups, "shot_seconds": shot_seconds,
            "model": f"{c['label']} / {c['model']}", "mock": False}


def guess_shot_seconds(duration):
    """老项目没存档位时按单集时长猜：短片配 5 秒档省算力，长片配 10 秒档。"""
    s = str(duration or "")
    try:
        if "分钟" in s:
            secs = float(s.replace("分钟", "")) * 60
        else:
            secs = float(s.replace("秒", ""))
    except ValueError:
        return 10
    return 5 if secs <= 30 else 10


def generate_h3_prompts(cfg, groups, shot_seconds=10, images=None, template_mode="compact", script=None, language="zh"):
    """二段转换：分镜镜头 → 符合 MiniMax H3 标准的全参考视频提示词（R2VA 六段格式）。
    images: [(名字, 类型)] 参考图清单（决定 图N 编号），可为空。

    返回 {"prompts": {shotNumber: 正文}, "errors": {shotNumber: 真实原因}, "shot_seconds": n}

    ⚠️ 串行一个接一个地转，不做并发：魔搭（ModelScope）等免费端点对并发非常敏感，
    同时发多个长输出请求会被限流甚至封号。需要并发的是收费端点——那种场景由前端
    决定并发度（前端按端点类型判断后分批发请求），服务端永远串行处理收到的每一组。

    12-09 修正：以前任何失败都被前端统一写成「模型没按六段格式返回」，把 400、
    429、超时、空返回全掩盖了，用户换模型也白换。现在真实错误逐镜头回传；
    只有「模型确实没吐出可解析块」才自动重试一次，API 报错不重试。"""
    c = resolve_config(cfg)
    if not c["configured"]:
        raise LlmError("还没有配置大模型 API：去「在线 API 设置」页填好端点和 Key 再转换。")
    flat = []
    for g in groups or []:
        for s in g.get("shots") or []:
            flat.append(s)
    if not flat:
        raise LlmError("还没有分镜，先拆完镜再来转换。")
    system = h3_templates.build_h3_system(shot_seconds, template_mode, language)
    out, errs = {}, {}
    zh = (language or "zh") in ("zh", "cn", "chinese", "中文")

    def _snippet(t):
        return " ".join((t or "").split())[:120]

    for s in flat:
        no = s.get("shotNumber")
        user = h3_templates.build_h3_user(
            [{"groupTitle": "", "shots": [s]}], shot_seconds, images, script, language)
        txt2 = ""
        try:
            # timeout 900：免费端点单镜头长输出也要几分钟；max_tokens 防端点默认 4096 腰斩
            txt = chat(c, system, user, temperature=0.3, max_tokens=8192, timeout=900)
            blocks = h3_templates.parse_h3_blocks(txt, 1)
            v = blocks.get(no) or (list(blocks.values())[0] if blocks else "")
            if not v:
                # 只重试「格式没出来」。模型会写，只是没按契约写；补一记重锤通常能救回来。
                repair = (user +
                          f"\n\n【重试要求】上一次没有按六段格式输出。现在只重写镜头 {no} 这一块："
                          f"第 1 行必须写 ===镜头 {no}===，后面严格跟六段小标题（保留英文段名），"
                          f"subject_definitions: / summary: / retention_analysis: / "
                          f"detailed_description: / overall_soundscape: / non_diegetic_music:。"
                          + ("每段正文用简体中文写。" if zh else "每段正文用英文写。")
                          + f"不要前言、不要代码块、不要解释。")
                txt2 = chat(c, system, repair, temperature=0.3, max_tokens=8192, timeout=900)
                blocks2 = h3_templates.parse_h3_blocks(txt2, 1)
                v = blocks2.get(no) or (list(blocks2.values())[0] if blocks2 else "")
            if v:
                out[no] = v
                errs.pop(str(no), None)
            else:
                errs[str(no)] = "模型没按六段格式返回（已重试一次）；模型开头：" + _snippet(txt2 or txt)
        except LlmError as e:
            errs[str(no)] = str(e)
        except Exception as e:
            errs[str(no)] = f"{type(e).__name__}: {e}"
    if not out and errs:
        first = next(iter(errs.values()))
        more = "；还有 %d 个镜头失败" % (len(errs) - 1) if len(errs) > 1 else ""
        raise LlmError("全部镜头转换失败：" + first + more)
    return {"prompts": out, "errors": errs, "shot_seconds": shot_seconds}


# ---------------- 分镜 → 可复制的提示词文本 ----------------
def storyboard_to_text(groups, script=None):
    """把分镜拼成一段可直接复制的纯文本，粘到别处也能看懂。"""
    lines = []
    if script:
        t = script.get("title")
        if t:
            lines.append(f"《{t}》")
        if script.get("logline"):
            lines.append(f"一句话故事：{script['logline']}")
    lines.append("")
    for g in groups or []:
        lines.append(f"━━ {g.get('groupTitle') or ''}  [{g.get('timeRange') or ''}]")
        for s in g.get("shots") or []:
            lines.append(f"【镜头 {s.get('shotNumber')}】{s.get('timeRange') or ''}  "
                         f"{s.get('shotType') or ''} / {s.get('cameraMove') or ''}  张力 {s.get('dramaticTension')}")
            if s.get("action"):
                lines.append(f"  画面：{s['action']}")
            if s.get("lighting"):
                lines.append(f"  光线：{s['lighting']}")
            if s.get("dialogue"):
                lines.append(f"  台词：{s['dialogue']}")
            if s.get("soundDesign"):
                lines.append(f"  音效：{s['soundDesign']}")
            if s.get("imagePrompt"):
                lines.append(f"  出图提示词：{s['imagePrompt']}")
            if s.get("videoPrompt"):
                lines.append(f"  H3视频提示词：{s['videoPrompt']}")
            if s.get("assetRefs"):
                lines.append(f"  引用：{' '.join(s['assetRefs'])}")
            lines.append("")
    return "\n".join(lines).strip()

# ================= 剧本生成工作台（4 种模式） =================
# 模式对应 CineForge 的四个按钮。import 模式不走大模型（用户已有剧本，直接进下一步），
# 这一点和它一致——导入的剧本不该被 AI 改写掉。
SCRIPT_MODES = {
    "plot": "剧情描述生成剧本",
    "image": "图片生成连续性剧本",
    "rewrite": "剧本优化重生系统",
    "import": "导入已有剧本",
}

# 单集时长 → 提示词里用的秒数，方便模型控制镜头数
DURATIONS = {
    "15秒": 15, "30秒": 30, "60秒": 60, "90秒": 90,
    "2分钟": 120, "3分钟": 180, "5分钟": 300,
}

STYLE_PRESETS = [
    {"id": "palace", "label": "宫斗甜宠", "icon": "🏯", "hint": "深宅大院、身份反转、宠而不腻"},
    {"id": "rebirth", "label": "重生复仇", "icon": "🔥", "hint": "前世被害、今生反杀、爽点密集"},
    {"id": "xianxia", "label": "古风奇斗", "icon": "⚔️", "hint": "仙门恩怨、修真升级、宏大场面"},
    {"id": "mystery", "label": "悬疑推理", "icon": "🔍", "hint": "线索前置、反转不停、烧脑"},
    {"id": "urban", "label": "都市言情", "icon": "💗", "hint": "职场情感、现实共鸣、细腻"},
    {"id": "comedy", "label": "搞笑日常", "icon": "😂", "hint": "反差萌、接地气、笑点密"},
    {"id": "inspire", "label": "逆袭励志", "icon": "🌟", "hint": "底层崛起、打脸逆袭、热血"},
    {"id": "apocalypse", "label": "末世未来", "icon": "☄️", "hint": "废土生存、科幻设定、末世人性"},
    {"id": "wuxia", "label": "武侠江湖", "icon": "🗡️", "hint": "恩怨情仇、快意恩仇、动作爽感"},
]
STYLE_MAP = {s["id"]: s for s in STYLE_PRESETS}

# ---------- 题材创作模板（自建） ----------
# CineForge 的模板在它自己服务器上拿不到，这里按短剧行业通行的题材公式自建一套：
# 每个题材给「节拍结构 + 钩子类型 + 视觉锚点 + 雷区」，注入剧本提示词，
# 让任何模型都按成熟套路写，而不是临场发挥。
GENRE_TEMPLATES = {
    "palace": {
        "beats": [
            "开局受辱/被算计（当众罚跪、落水、赐婚羞辱），3 秒内让观众憋一口气",
            "女主亮底牌的一次小反击（一句话、一个眼神、一件信物），打脸第一波",
            "男主/权力者注意到她，关系从轻视转为探究",
            "中型反转：原来羞辱她的人才是有罪的那个（证据呈堂）",
            "甜而不腻的互动一场（撑伞、上药、并肩），情绪回血",
            "结尾新危机或身份悬念（她袖中的旧诏书/他known的秘密）留下集",
        ],
        "hook": "反差钩子：最低微的处境 × 最不服软的眼神",
        "visual": "深红宫墙、飞檐雪景、烛殿、凤钗红衣、护甲上的金线——场景务必给出这些锚点",
        "taboo": "忌哭诉式复仇；忌男主无底线护妻（爽点会泄）；台词忌文白夹杂看不懂",
    },
    "rebirth": {
        "beats": [
            "前世死亡画面闪回（被害瞬间，10 秒讲完），带着记忆醒来",
            "醒来节点必须选在'还能挽回'的关键事件前 1-3 天",
            "第一次改写命运：用前世信息提前截胡（抢契约、救人、验毒）",
            "仇人察觉不对但不知道她为何变了——信息差就是爽感",
            "中段连环打脸：前世害她的人一个个当众现出原形",
            "结尾改写的是最大那件事（生死局），同时抛出一个前世也不知道的新变量",
        ],
        "hook": "预知钩子：她知道所有人的底牌，所有人不知道她知道",
        "visual": "前世/今生用色调区分（前世冷灰、今生暖金）；关键道具重复出现（同一支簪两个结局）",
        "taboo": "忌重生后还被动挨打超过两个场次；忌复仇线拖到结尾才开张",
    },
    "xianxia": {
        "beats": [
            "开场即奇景：剑墟/雷劫/秘境入口，观众 5 秒内看到'这个世界不正常'",
            "主角身处底层但有异样（废灵根实为禁忌体质之类）",
            "一次越级出手引发关注（以小博大，代价明确）",
            "师门/宗门恩怨揭开一角，牵扯主角身世",
            "大场面反转：法阵、斗法、天象异变（分镜要能画出奇观）",
            "结尾埋更大世界观钩子（上界/古族/封印松动）",
        ],
        "hook": "奇观钩子：第一帧就必须出现非现实的视觉元素",
        "visual": "悬浮山、剑冢、雷云漩涡、灵纹发光的特写；服装宽袖流仙、材质要能反光",
        "taboo": "忌设定堆砌（观众要的是看得懂的强弱关系）；忌斗法没有代价",
    },
    "mystery": {
        "beats": [
            "开场尸体/失踪/怪事，同时给出一个'不对劲的细节'（观众能自己看）",
            "调查推进：每 2 个线索配 1 次误导，让观众和侦探同步犯错再同步纠正",
            "嫌疑人各有一个'说得出但没道理'的行为",
            "中段小反转：最像凶手的不是凶手",
            "真相揭开前的最后一块拼图必须来自前期埋的可见细节（公平性）",
            "结尾留一个没解释的余味（第二案引子）",
        ],
        "hook": "细节钩子：开头 10 秒里藏一个观众回看才会发现的破绽",
        "visual": "低照度侧光、雨夜霓虹、反光里的第二个人影；关键证物给大特写",
        "taboo": "忌靠嘴炮交代案情（要用画面回演）；忌凶手毫无铺垫",
    },
    "urban": {
        "beats": [
            "开场双主角因尴尬事故相遇（认错人、泼咖啡、会议室对峙）",
            "现实压力线立住：房租、KPI、催婚——情感必须长在生活的缝隙里",
            "一次各取所需的假扮/合作，产生近距离接触",
            "外部阻力（前任、家庭、职场竞争）撕开两人之间的谎",
            "低谷：现实问题压垮感情，观众信他们真的会分开",
            "结尾用行动而非表白解决（赶末班车、当众辞职来见她），留一小段余甜",
        ],
        "hook": "共鸣钩子：开场 15 秒演出一个观众正在经历的窘境",
        "visual": "写字楼夜灯、地铁、便利店暖光、雨中共伞；穿搭要具体（通勤风/衬衫袖扣）",
        "taboo": "忌悬浮霸总人设；忌误会拖三集不说开（短剧没三集）",
    },
    "comedy": {
        "beats": [
            "开场即荒诞：一件小事滚成不可收拾的连锁反应（误会/吹牛/装病）",
            "每 10 秒一个笑点，笑点靠'预期违背'不靠讲段子",
            "角色各有一个认真执行的错误认知（越认真越好笑）",
            "中段升级：谎滚到必须当众圆",
            "爆点：谎言以最小成本的方式戳破",
            "结尾留一个'下一个麻烦'的尾巴",
        ],
        "hook": "反差钩子：最严肃的态度 × 最丢人的处境",
        "visual": "夸张肢体与表情特写、场景错位（西装革履蹲在路边摊）；节奏靠快切",
        "taboo": "忌角色自嘲式搞笑（观众笑的是人物的认真）；忌梗依赖网络流行语过时快",
    },
    "inspire": {
        "beats": [
            "开场展示主角被轻视的具体瞬间（不是惨，是'不被当人'）",
            "埋一个可验证的能力（他做的菜/写的代码/打的路人局无人识货）",
            "第一个小舞台：被迫上场，一鸣惊人的前 3 秒仍是怀疑",
            "打脸高潮：质疑者逐一闭嘴，用专业细节而不是运气赢",
            "身份/成果公开，曾经轻视者的态度反转（拍马屁被拒）",
            "结尾站上更大舞台，同时点出新对手",
        ],
        "hook": "憋屈钩子：开场让观众替主角生气，气多久就爽多久",
        "visual": "前后对比构图（同一场景，人群位置镜像反转）；专业操作给手部特写",
        "taboo": "忌成功来自贵人赏赐（必须自己挣的）；忌报复过度变反派",
    },
    "apocalypse": {
        "beats": [
            "开场灾变瞬间（倒计时、天象异变、警报），世界观 15 秒讲完",
            "生存规则一条说清（水/辐射/夜行的东西），规则即悬念",
            "小队各怀目的集结，人性摩擦先于外部危机",
            "资源短缺逼出道德选择（救不救陌生人）",
            "外部威胁总攻：用规则漏洞反杀而不是火力碾压",
            "结尾揭示灾变更大的真相或'安全区'的谎言",
        ],
        "hook": "危机钩子：开场主角离死亡只剩一个具体距离（探照灯已锁定）",
        "visual": "锈蚀金属、应急红光、夜雾、护目镜反光；物资要看得见摸得着",
        "taboo": "忌角色无代价存活；忌灾变背景沦为爱情戏的布景板",
    },
    "wuxia": {
        "beats": [
            "开场一桩江湖事（劫镖、灭门、悬赏），主角被动卷入",
            "恩怨交代必须可视化（信物/伤疤/半句话），忌说书式旁白",
            "第一次交手：点到为止但分出高下，留一个'他让了我'的疑窦",
            "身世/门派阴谋浮出，师友反转（最亲近的人是卧底或恩人之后）",
            "雨夜/大漠/断崖式的动作高潮，招式有记忆点（一柄刀、三步）",
            "结尾事了拂衣去，带一句下集的江湖传闻",
        ],
        "hook": "悬念钩子：开场就死人，但死者手里握着主角的东西",
        "visual": "斗笠蓑衣、刀鞘缠布、酒旗风、月光瓦脊；打斗剪影化避免穿帮",
        "taboo": "忌武功设定前后矛盾；忌恩怨无人可信（观众要一条清楚的情感线）",
    },
}


def genre_guide(style_id):
    """把题材模板拼成一段注入提示词的'创作攻略'。认不出就返回空串。"""
    t = GENRE_TEMPLATES.get(style_id)
    if not t:
        return ""
    lines = ["【题材创作攻略——严格按此套路执行】"]
    lines.append("节拍结构（按顺序铺排，每条至少占一个场次）：")
    for i, b in enumerate(t["beats"], 1):
        lines.append(f"  {i}. {b}")
    lines.append(f"开场钩子类型：{t['hook']}")
    lines.append(f"视觉锚点（写进场景与人物外观，供 AI 出图使用）：{t['visual']}")
    lines.append(f"雷区（绝不能犯）：{t['taboo']}")
    return "\n".join(lines)



def duration_seconds(duration):
    """'2分钟' -> 120。认不出来就按 30秒算。"""
    if isinstance(duration, (int, float)):
        return int(duration)
    s = str(duration or "").strip()
    if s in DURATIONS:
        return DURATIONS[s]
    try:
        if s.endswith("秒"):
            return int(float(s[:-1]))
        if s.endswith("分钟") or s.endswith("分"):
            return int(float(s[:-2]) * 60)
        return int(float(s))
    except (ValueError, TypeError):
        return 30


def _style_text(style_id, custom):
    """风格预设 id + 自定义文本，拼成给模型看的一段描述。"""
    if style_id and style_id != "custom" and style_id in STYLE_MAP:
        s = STYLE_MAP[style_id]
        return f"{s['label']}（{s['hint']}）"
    if custom and custom.strip():
        return custom.strip()
    return "不限，按素材本身的气质来"


# ---------- 模式对应的提示词 ----------
def _script_prompt_plot():
    return """根据下面的素材，写一份适合 AI 视频生成的短剧/微电影剧本。

【素材类型】用户写的一段话或剧情描述
【素材】{material}
【单集时长】{duration}（约 {seconds} 秒）
【风格】{style}

要求：
- 素材里没写到的细节（人物性格、场景、时间线）你来补，但不要推翻素材给的核心设定。
- 开头 {hook_sec} 秒必须有钩子（悬念 / 反差 / 危机），这是短剧完播率的关键。
- 冲突要密：每 {beat_sec} 秒一个转折或信息点，别铺垫。
- 台词用中文口语，短句，一句不超过 20 字。

只输出 JSON：
{{
  "title": "剧名（不超过 8 字，hook 要强）",
  "logline": "一句话故事",
  "genre": "题材",
  "duration": "{duration}",
  "hook": "前 {hook_sec} 秒的钩子，具体写清楚画面",
  "characters": [
    {{ "name": "角色名", "role": "主角/反派/配角", "age": "年龄",
      "appearance": "外貌特征，要具体到 AI 能画出来（发型/脸型/身高/服装/标志性物件）",
      "personality": "性格", "arc": "人物弧光：从什么变成什么" }}
  ],
  "scenes": [
    {{ "name": "场景名", "location": "具体地点", "time": "日/夜/黄昏",
      "atmosphere": "氛围与光线基调", "keyElements": ["关键陈设"] }}
  ],
  "props": ["需要跨镜头保持一致的关键道具"],
  "structure": {{ "act1": "建置", "act2": "冲突升级", "act3": "反转", "ending": "结尾留钩" }},
  "scriptBody": "完整剧本正文"
}}

scriptBody 格式（严格遵守，用 ## 标记场次）：
## 场次1 地点 时间
**画面**：环境与构图
**动作**：角色做什么
**台词**：
- 角色名：台词
**音效**：环境声

## 场次2 地点 时间
...

只输出 JSON，不要任何解释或 markdown 代码块标记。"""


def _script_prompt_image():
    return """用户会给你一张或多张图片的描述，请据此写一份**视觉连续性剧本**，
用于让 AI 生成一整组画面一致的短剧。

【素材】{material}
【单集时长】{duration}（约 {seconds} 秒）
【风格】{style}

这份剧本的特殊要求：
1. **视觉锚点**：从素材里提取人物的标志性视觉特征（发型、脸型、服装、配饰），
   写进每个角色的 appearance，且必须在正文里反复重申——这是 AI 出图不崩脸的关键。
2. **场景延续**：如果素材描述的是同一个空间，要明确指出"同一场景、不同机位"，
   避免 AI 每张图重新设计场景。
3. 镜头之间要有明确的**视觉衔接**（前一个镜头的结尾状态 = 后一个镜头的起点）。
4. 不添加素材里没有的人物和场景。

只输出 JSON（结构同剧本模式）：
{{
  "title": "剧名", "logline": "一句话故事", "genre": "题材", "duration": "{duration}",
  "hook": "开场画面设计",
  "characters": [{{ "name":"角色名","role":"","age":"","appearance":"详细视觉锚点","personality":"","arc":"" }}],
  "scenes": [{{ "name":"","location":"","time":"","atmosphere":"","keyElements":[] }}],
  "props": ["视觉上必须保持一致的东西"],
  "structure": {{ "act1":"","act2":"","act3":"","ending":"" }},
  "scriptBody": "含 ## 场次 的剧本正文，每个场次的'画面'要写清机位与构图"
}}
只输出 JSON。"""


def _script_prompt_rewrite():
    return """用户给你一段已有剧本，请**保留核心剧情**的前提下优化它，让它更适合短剧平台传播。

【原剧本】{material}
【单集时长】{duration}（约 {seconds} 秒）
【风格】{style}

优化方向（按优先级）：
1. **压缩**：铺垫砍掉一半，把动作提前。开头 {hook_sec} 秒直接进冲突。
2. **强化冲突**：每 {beat_sec} 秒一个转折，别让主角"想"而不是"做"。
3. **集中爆点**：把最有冲击力的情节挪到前 1/3，别都堆在结尾。
4. **删冗余**：重复信息、对白啰嗦、没推进作用的支线，一律砍。
5. **加钩子**：结尾必须留一个让人想看下一集的悬念。

请同时给出诊断（原文问题在哪）和优化后的完整正文。

只输出 JSON：
{{
  "title": "剧名",
  "logline": "一句话故事",
  "genre": "题材",
  "duration": "{duration}",
  "diagnosis": "原文的 3-5 个主要问题，逐条说清楚",
  "hook": "优化后的开场钩子",
  "characters": [{{ "name":"","role":"","age":"","appearance":"","personality":"","arc":"" }}],
  "scenes": [{{ "name":"","location":"","time":"","atmosphere":"","keyElements":[] }}],
  "props": [],
  "structure": {{ "act1":"","act2":"","act3":"","ending":"" }},
  "scriptBody": "优化后的完整剧本正文（## 场次格式）"
}}
只输出 JSON。"""


def _mock_script_v2(mode, material, duration, style):
    """未配置 API 时的兜底。四种模式结构一致，前端无需分支。"""
    core = (material or "").strip()
    excerpt = core[:40] + ("…" if len(core) > 40 else "")
    s = mock_script(core or "一个还没写素材的故事", duration)
    titles = {
        "plot": "《示例剧本（未配置 API）》",
        "image": "《示例连续性剧本（未配置 API）》",
        "rewrite": "《示例优化剧本（未配置 API）》",
        "import": "《导入的剧本》",
    }
    s["title"] = titles.get(mode, titles["plot"])
    s["hook"] = f"开场 {min(15, duration_seconds(duration))} 秒：主角在画面正中，手里攥着一件关键道具，眼神从犹豫变成决绝。"
    if mode == "rewrite":
        s["diagnosis"] = (
            "1) 开头 30 秒全是铺垫，冲突出现太晚；\n"
            "2) 主角在前半段一直在犹豫不决，缺少实际动作；\n"
            "3) 最有冲击力的转折埋在结尾，来不及传播；\n"
            "4) 有两处对白重复表达同一信息；\n"
            "5) 结尾收得太完整，没有留钩子。")
        s["scriptBody"] = ("【优化后示例】你没配置 API，所以这里是格式演示。\n\n"
                           f"原素材：{excerpt}\n\n"
                           "场次1 内景 夜\n"
                           "画面：开场不给全景，直接给主角手部特写——她正在把一枚戒指塞回信封。\n"
                           "动作：手停住了。她抬头看向门口。\n"
                           "台词：\n- 她：你终于来了。\n\n"
                           "场次2 门口 夜\n"
                           "画面：他站在门口，逆光，脸上没有表情。\n"
                           "台词：\n- 他：那东西，你藏哪了。")
    elif mode == "image":
        s["scriptBody"] = ("【视觉连续性示例】你没配置 API。\n\n"
                           "场次1 同场景·机位A\n"
                           "画面：中景。女主站在吧台右侧，黑色高领毛衣，左耳单只银耳钉——这是全片视觉锚点，每一镜都要带。\n"
                           "动作：她擦拭杯子，目光看向门口。\n\n"
                           "场次2 同场景·机位B（衔接上场结尾状态）\n"
                           "画面：过肩镜头，从她肩后看向门口。同样的吧台、同样的灯光方向，只换机位。\n"
                           "动作：门被推开，光影变化。")
    elif mode == "import":
        s["scriptBody"] = ("【导入的剧本】原文已保留，未做任何改写。\n\n"
                           + (core[:1200] if core else "（没有内容）"))
        # 不塞占位角色：characters 为空，前端会显示"导入模式不自动提取角色"的空态提示。
        # 之前塞了条 appearance="待补充..."，结果这句话会被分镜步骤当成真实外貌
        # 写进出图提示词里（"角色外貌：待补充（导入模式下不自动提取角色…）"）。
        s["characters"] = []
    s["mock"] = True
    s["mode"] = mode
    s["style"] = style
    return s


def generate_script_v2(cfg, mode="plot", material="", duration="30秒", style_id="", custom_style=""):
    """剧本生成工作台入口。返回结构与旧的 generate_script 一致，前端可复用同一套渲染。"""
    mode = mode if mode in SCRIPT_MODES else "plot"
    material = (material or "").strip()
    seconds = duration_seconds(duration)
    style = _style_text(style_id, custom_style)

    # 导入模式：不调大模型，原文就是剧本
    if mode == "import":
        if not material:
            raise LlmError("导入模式：请粘贴或上传剧本正文。")
        s = _mock_script_v2("import", material, duration, style)
        return {"script": s, "model": "导入原文（未做任何改写）", "mock": False}

    if not material:
        raise LlmError("素材不能为空：写一段剧情，或者把小说段落粘进来。")
    if len(material) > 20000:
        material = material[:20000] + "\n…（素材过长已截断）"

    c = resolve_config(cfg)
    if not c["configured"]:
        return {"script": _mock_script_v2(mode, material, duration, style),
                "model": "示例数据（未配置 API）", "mock": True}

    prompt = {"plot": _script_prompt_plot, "image": _script_prompt_image,
              "rewrite": _script_prompt_rewrite}[mode]()
    body = prompt.format(
        material=material, duration=str(duration), seconds=seconds, style=style,
        hook_sec=min(15, max(3, seconds // 8)),
        beat_sec=max(5, seconds // 10),
    )
    # 题材攻略附加在提示词末尾（拼接而非 format 注入，模板里出现任何符号都不影响）
    guide = genre_guide(style_id)
    if guide:
        body = body.replace("只输出 JSON，不要任何解释或 markdown 代码块标记。",
                            guide + "\n\n只输出 JSON，不要任何解释或 markdown 代码块标记。")
        body = body.replace("只输出 JSON。", guide + "\n\n只输出 JSON。")
    txt = chat(c, SCRIPT_SYSTEM, body, temperature=0.85)

    data = extract_json(txt)
    if not data or not isinstance(data, dict):
        raise LlmError("大模型返回的内容不是预期的 JSON。换一个模型再试，或把素材写得更明确些。")
    if not data.get("scriptBody"):
        raise LlmError("大模型返回的剧本缺少正文（scriptBody）。换个模型重试。")
    # 兜住模型漏掉的字段，前端不用到处判空
    data.setdefault("title", "未命名剧本")
    data.setdefault("logline", "")
    data.setdefault("characters", [])
    data.setdefault("scenes", [])
    data.setdefault("props", [])
    data.setdefault("structure", {})
    data["duration"] = data.get("duration") or str(duration)
    data["mode"] = mode
    data["style"] = style
    return {"script": data, "model": f"{c['label']} / {c['model']}", "mock": False}


# ================= 审核评分 =================
REVIEW_SYSTEM = "你是一位短剧剧本审片人，负责给出客观、可执行的评分与修改意见。只输出 JSON。"

REVIEW_PROMPT = """给下面这份短剧剧本打分并指出问题。

【剧本】{script}

按 100 分制打分，四个维度各占25 分：
1. 钩子（开头 {hook_sec} 秒能不能抓住人）
2. 冲突密度（有没有拖沓、有没有"想"而不是"做"）
3. 人物与视觉可执行性（外貌描述够不够让 AI 出图）
4. 结构完整性（有开场、有转折、有结尾钩子）

输出**严格符合以下结构**的 JSON：
{{
  "score": 85,
  "dimensions": {{
    "hook": {{"score": 22, "comment": "开场钩子做得好的地方或问题" }},
    "conflict": {{"score": 20, "comment": "冲突密度评价" }},
    "character": {{"score": 21, "comment": "人物与视觉可执行性评价" }},
    "structure": {{"score": 22, "comment": "结构评价" }}
  }},
  "verdict": "一句话总评",
  "issues": ["具体问题1（要具体到哪一段哪个问题）", "问题2", "问题3"],
  "suggestions": ["可执行的修改建议1", "建议2"]
}}

要求：
- 分数要真实，不要都给高分。没做好的地方就扣分。
- issues 和 suggestions 要具体到能直接改，不要"节奏可以更快"这种空话。
- 只输出 JSON。"""


def _mock_review(script=None):
    return {"score": 90, "mock": True,
            "dimensions": {
                "hook": {"score": 23, "comment": "开场钩子够快，前 3 秒就有信息量"},
                "conflict": {"score": 22, "comment": "转折点分布均匀，没有明显拖沓"},
                "character": {"score": 22, "comment": "角色外貌描述具体，可直接出图"},
                "structure": {"score": 23, "comment": "三幕完整，结尾有钩子"},
            },
            "verdict": "示例评分（未配置 API）。这是一份结构完整的剧本。",
            "issues": ["没配置 API，所以这只是示例评分", "实际评分需要配置大模型"],
            "suggestions": ["在「在线API设置」里填上 API Key 后重新评分"]}


def review_script(cfg, script):
    body = ((script or {}).get("scriptBody") or "").strip()
    if not body:
        raise LlmError("没有可审核的剧本正文。")
    c = resolve_config(cfg)
    if not c["configured"]:
        return {"review": _mock_review(script), "model": "示例数据（未配置 API）", "mock": True}

    seconds = duration_seconds((script or {}).get("duration") or "30秒")
    txt = chat(c, REVIEW_SYSTEM, REVIEW_PROMPT.format(
        script=body[:12000], hook_sec=min(15, max(3, seconds // 8))), temperature=0.4)
    data = extract_json(txt)
    if not data or not isinstance(data, dict):
        raise LlmError("审核结果不是预期的 JSON。换一个模型再试。")

    dims = data.get("dimensions") or {}
    def _dim(key):
        d = dims.get(key) or {}
        return {"score": _safe_int(d.get("score"), 20), "comment": str(d.get("comment") or "")}
    data["dimensions"] = {k: _dim(k) for k in ("hook", "conflict", "character", "structure")}
    data["score"] = max(0, min(100, _safe_int(data.get("score"),
                                              sum(d["score"] for d in data["dimensions"].values()))))
    data.setdefault("verdict", "")
    data["issues"] = [str(x) for x in (data.get("issues") or [])]
    data["suggestions"] = [str(x) for x in (data.get("suggestions") or [])]
    return {"review": data, "model": f"{c['label']} / {c['model']}", "mock": False}


def _safe_int(v, d):
    try:
        return int(float(v))
    except (TypeError, ValueError):
        return d


# ================= 资产提取（角色 / 场景 / 道具） =================
# 参考 CineForge 的 assetExtraction：分 3 次独立调用，每次一类资产，
# 这样慢的时候能看出进度卡在哪一步（用户能看到"正在提取场景…"）。
# 字段抄自它的 normalizeCharacters / normalizeScenes / normalizeProps。

ASSET_SYSTEM = (
    "你是一位短剧美术指导（AI 视觉资产设计师）。"
    "你的任务是从剧本里提取出用于 AI 出图的视觉资产。"
    "只输出 JSON 数组，不要任何解释或 markdown 代码块标记。"
)

ASSET_CHARACTER_PROMPT = """从下面剧本中提取所有**角色**资产。

【剧本】
{script}

对每个角色输出一个对象，字段如下：
- name：角色名
- role：定位（女主/男主/反派/配角/群演）
- aliases：别名数组（剧本里出现过的其他称呼/称谓）
- appearance：外貌特征，**必须具体到 AI 能画出来**：年龄、脸型、发型发色、眉眼、肤色、体型。
  禁止写"漂亮""英俊"这种空话。剧本没写的留空字符串。
- clothing：服装描述，面料+款式+颜色+配饰
- personality：性格
- colorPalette：这个角色的专属配色（写实一点，如"冷白+暗红"）
- visualAnchor：**视觉锚点**——这个角色跨镜头必须保持一致的2-3 个标志性特征
  （如"左耳单只银耳钉""右手无名指旧戒"）。这是 AI 出图不崩脸的关键。
- aiPrompt：用于生成该角色立绘的提示词，中英文都要，描述主体+外貌+服装+表情+光线+风格

只输出 JSON 数组，格式：[{{"name":"","role":"","aliases":[],"appearance":"","clothing":"","personality":"","colorPalette":"","visualAnchor":"","aiPrompt":""}}]"""

ASSET_SCENE_PROMPT = """从下面剧本中提取所有**场景**资产。

【剧本】
{script}

对每个场景输出一个对象：
- name：场景名
- aliases：别名数组
- timeOfDay：时间（清晨/正午/黄昏/夜晚/凌晨）
- atmosphere：氛围（光线基调、情绪、天气感）
- materials：主要材质（墙面、地面、家具、织物…）
- landmarks：标志性陈设（2-4 个具体物件，要能出现在画面里）
- colorTemperature：色温倾向（如"暖黄偏橙，冷部压暗"）
- visualAnchor：**视觉锚点**——这个场景跨镜头必须保持一致的特征
  （如"同样的老式铁门+闪烁灯管"）
- aiPrompt：生成该场景概念图的提示词，中英文都要，含空间关系+材质+光线+氛围+风格

只输出 JSON 数组，格式：[{{"name":"","aliases":[],"timeOfDay":"","atmosphere":"","materials":"","landmarks":[],"colorTemperature":"","visualAnchor":"","aiPrompt":""}}]"""

ASSET_PROP_PROMPT = """从下面剧本中提取所有**关键道具**资产。

【剧本】
{script}

只提取有戏的道具（推动剧情/有象征意义的），不要提取"桌子""椅子"这种场景陈设。
对每个道具输出：
- name：道具名
- aliases：别名数组
- dramaticFunction：**戏剧功能**——它在剧情里起什么作用（如"权力象征，摘下凤冠=放弃正室地位"）
- form：外形（尺寸、形状、构造）
- material：材质
- surfaceState：表面状态（磨损程度、锈迹、污渍、光泽）
- visualAnchor：视觉锚点——跨镜头必须一致的细节（如"戒面内侧刻着模糊的名字"）
- aiPrompt：生成该道具特写图的提示词，中英文都要，含形态+材质+光线+微距视角+风格

只输出 JSON 数组，格式：[{{"name":"","aliases":[],"dramaticFunction":"","form":"","material":"","surfaceState":"","visualAnchor":"","aiPrompt":""}}]"""


def _extract_json_array(text):
    """从模型输出里挖 JSON 数组。"""
    t = (text or "").strip()
    m = re.search(r"```(?:json)?\s*([\s\S]*?)```", t)
    if m:
        t = m.group(1).strip()
    try:
        v = json.loads(t)
        if isinstance(v, list):
            return v
    except Exception:
        pass
    m = re.search(r"\[[\s\S]*\]", t)
    if m:
        try:
            v = json.loads(m.group(0))
            if isinstance(v, list):
                return v
        except Exception:
            pass
    return None


def _norm_characters(raw):
    if not isinstance(raw, list) or not raw:
        return []
    out = []
    for c in raw:
        if not isinstance(c, dict):
            continue
        al = c.get("aliases")
        out.append({
            "id": uuid.uuid4().hex[:8],
            "name": str(c.get("name") or "未命名").strip(),
            "role": str(c.get("role") or "").strip(),
            "aliases": [str(x) for x in (al if isinstance(al, list) else ([al] if al else []))],
            "appearance": str(c.get("appearance") or "").strip(),
            "clothing": str(c.get("clothing") or "").strip(),
            "personality": str(c.get("personality") or "").strip(),
            "colorPalette": str(c.get("colorPalette") or "").strip(),
            "visualAnchor": str(c.get("visualAnchor") or "").strip(),
            "aiPrompt": str(c.get("aiPrompt") or "").strip(),
        })
    return out


def _norm_scenes(raw):
    if not isinstance(raw, list) or not raw:
        return []
    out = []
    for s in raw:
        if not isinstance(s, dict):
            continue
        al = s.get("aliases")
        lm = s.get("landmarks")
        out.append({
            "id": uuid.uuid4().hex[:8],
            "name": str(s.get("name") or "未命名").strip(),
            "aliases": [str(x) for x in (al if isinstance(al, list) else ([al] if al else []))],
            "timeOfDay": str(s.get("timeOfDay") or "").strip(),
            "atmosphere": str(s.get("atmosphere") or "").strip(),
            "materials": str(s.get("materials") or "").strip(),
            "landmarks": [str(x) for x in (lm if isinstance(lm, list) else ([lm] if lm else []))],
            "colorTemperature": str(s.get("colorTemperature") or "").strip(),
            "visualAnchor": str(s.get("visualAnchor") or "").strip(),
            "aiPrompt": str(s.get("aiPrompt") or "").strip(),
        })
    return out


def _norm_props(raw):
    if not isinstance(raw, list) or not raw:
        return []
    out = []
    for p in raw:
        if not isinstance(p, dict):
            continue
        al = p.get("aliases")
        out.append({
            "id": uuid.uuid4().hex[:8],
            "name": str(p.get("name") or "未命名").strip(),
            "aliases": [str(x) for x in (al if isinstance(al, list) else ([al] if al else []))],
            "dramaticFunction": str(p.get("dramaticFunction") or "").strip(),
            "form": str(p.get("form") or "").strip(),
            "material": str(p.get("material") or "").strip(),
            "surfaceState": str(p.get("surfaceState") or "").strip(),
            "visualAnchor": str(p.get("visualAnchor") or "").strip(),
            "aiPrompt": str(p.get("aiPrompt") or "").strip(),
        })
    return out


def _mock_assets(script=None):
    """未配置 API 时的兜底资产。结构与真输出一致。"""
    chars = (script or {}).get("characters") or []
    scenes = (script or {}).get("scenes") or []
    props = (script or {}).get("props") or []
    mc = _norm_characters([{
        "name": c.get("name"), "role": c.get("role"), "aliases": [],
        "appearance": c.get("appearance"), "clothing": "", "personality": c.get("personality"),
        "colorPalette": "", "visualAnchor": "", "aiPrompt": "",
    } for c in chars]) if chars else [{
        "id": "mc1", "name": "苏晚棠", "role": "女主", "aliases": ["晚棠"],
        "appearance": "二十出头，杏眼，鹅蛋脸，眉目清冷", "clothing": "素色襦裙",
        "personality": "隐忍、坚定", "colorPalette": "浅粉+素白",
        "visualAnchor": "写实古装，柔和自然光", "aiPrompt": "示例角色立绘（未配置 API）",
    }]
    ms = _norm_scenes([{
        "name": s.get("name"), "aliases": [], "timeOfDay": "日",
        "atmosphere": s.get("atmosphere"), "materials": "", "landmarks": s.get("keyElements") or [],
        "colorTemperature": "", "visualAnchor": "", "aiPrompt": "",
    } for s in scenes]) if scenes else [{
        "id": "ms1", "name": "王府大婚", "aliases": [], "timeOfDay": "日",
        "atmosphere": "豪华压抑", "materials": "红木地板、金箔墙面",
        "landmarks": ["主位凤椅", "两侧宫灯", "正中红毯"],
        "colorTemperature": "暖色偏冷", "visualAnchor": "纵深强，主光从正上方",
        "aiPrompt": "示例场景概念图（未配置 API）",
    }]
    mp = _norm_props([{"name": p, "aliases": []} for p in props]) if props else [{
        "id": "mp1", "name": "凤冠", "aliases": ["金凤"],
        "dramaticFunction": "权力象征，摘下凤冠=放弃正室地位", "form": "凤头造型的头冠",
        "material": "黄金，嵌红宝石", "surfaceState": "全新打磨，光泽饱满",
        "visualAnchor": "精致金属质感", "aiPrompt": "示例道具特写（未配置 API）",
    }]
    for a in mc:
        a["aiPrompt"] = a["aiPrompt"] or f"{a['name']}：{a['appearance']}，{a['clothing']}，正面半身，柔和自然光，写实电影感"
    for a in ms:
        a["aiPrompt"] = a["aiPrompt"] or f"{a['name']}场景概念图：{a['atmosphere']}，{a['materials']}，广角，写实电影感"
    for a in mp:
        a["aiPrompt"] = a["aiPrompt"] or f"{a['name']}特写：{a['form']}，{a['material']}，微距，棚拍光，写实"
    return mc, ms, mp


def extract_assets(cfg, script, progress=None):
    """从剧本提取角色/场景/道具三类资产。
    progress: 可选回调 progress(step, stepIndex, totalSteps, data)，用于前端显示进度。"""
    body = ((script or {}).get("scriptBody") or "").strip()
    if not body:
        raise LlmError("还没有剧本正文，无法提取资产。")

    c = resolve_config(cfg)
    if not c["configured"]:
        mc, ms, mp = _mock_assets(script)
        if progress:
            progress("character", 1, 3, {"characters": mc, "scenes": [], "props": []})
            progress("scene", 2, 3, {"characters": mc, "scenes": ms, "props": []})
            progress("prop", 3, 3, {"characters": mc, "scenes": ms, "props": mp})
        return {"characters": mc, "scenes": ms, "props": mp,
                "model": "示例数据（未配置 API）", "mock": True}

    body = body[:10000]
    # 1/3 角色
    if progress:
        progress("character", 1, 3, None)
    t = chat(c, ASSET_SYSTEM, ASSET_CHARACTER_PROMPT.format(script=body), temperature=0.2)
    mc = _norm_characters(_extract_json_array(t) or [])
    if progress:
        progress("character", 1, 3, {"characters": mc, "scenes": [], "props": []})
    # 2/3 场景
    if progress:
        progress("scene", 2, 3, None)
    t = chat(c, ASSET_SYSTEM, ASSET_SCENE_PROMPT.format(script=body), temperature=0.2)
    ms = _norm_scenes(_extract_json_array(t) or [])
    if progress:
        progress("scene", 2, 3, {"characters": mc, "scenes": ms, "props": []})
    # 3/3 道具
    if progress:
        progress("prop", 3, 3, None)
    t = chat(c, ASSET_SYSTEM, ASSET_PROP_PROMPT.format(script=body), temperature=0.2)
    mp = _norm_props(_extract_json_array(t) or [])
    if progress:
        progress("prop", 3, 3, {"characters": mc, "scenes": ms, "props": mp})

    return {"characters": mc, "scenes": ms, "props": mp,
            "model": f"{c['label']} / {c['model']}", "mock": False}


def assets_to_text(assets):
    """把资产导出成可复制的文本，方便贴到别处或存进分镜提示词。"""
    L = []
    for label, key, fields in (
        ("角色", "characters", [("role", "定位"), ("appearance", "外貌"), ("clothing", "服装"),
                              ("colorPalette", "配色"), ("visualAnchor", "视觉锚点")]),
        ("场景", "scenes", [("timeOfDay", "时间"), ("atmosphere", "氛围"), ("materials", "材质"),
                          ("colorTemperature", "色温"), ("visualAnchor", "视觉锚点")]),
        ("道具", "props", [("dramaticFunction", "戏剧功能"), ("form", "外形"), ("material", "材质"),
                          ("surfaceState", "表面状态"), ("visualAnchor", "视觉锚点")]),
    ):
        items = (assets or {}).get(key) or []
        if not items:
            continue
        L.append(f"══ {label}（{len(items)}）══")
        for a in items:
            L.append(f"【{a.get('name', '')}】")
            for fk, fl in fields:
                v = a.get(fk)
                if v:
                    L.append(f"  {fl}：{v}")
            if a.get("aiPrompt"):
                L.append(f"  AI提示词：{a['aiPrompt']}")
            L.append("")
    return "\n".join(L).strip()


# ================= 分集短剧：整剧大纲 + 逐集展开 =================
# 产品需求：给一份剧本/素材，生成 N 集（3/5/10/30/60…）短剧，每集时长可不同。
# 分两层做：
#   1) generate_series：先定全剧"设定圣经"（人物/场景/道具，跨集复用不崩脸），
#      再分批生成每集梗概/钩子/集尾悬念（每批 ≤10 集，避免长输出被截断）。
#   2) expand_episode：把某一集梗概 + 全剧设定展开成完整单集剧本，
#      结构跟 generate_script_v2 的 script 一致，可直接走审核/资产/拆分镜/H3 全链路。
SERIES_BATCH = 10   # 大纲单次生成的最大集数，多了模型容易截断/偷懒

SERIES_SYSTEM = (
    "你是一位资深短剧总编剧，擅长把一条故事线拆成多集连续短剧。"
    "你写的每集都要有钩子、冲突和集尾悬念，人物跨集保持一致、不改名不改外貌。"
    "只输出 JSON，不要任何解释、前后缀或 markdown 代码块标记。"
)

_SERIES_JSON_BATCH = """{
  "title": "全剧剧名（≤10字，有钩子）",
  "logline": "一句话故事（30字内）",
  "genre": "题材，如 都市悬疑 / 重生复仇 / 古风虐恋",
  "worldview": "全剧世界观、时间地点与整体基调",
  "characters": [{"name":"角色名","role":"主角/反派/配角","age":"年龄","appearance":"具体到AI能画出的外貌：发型/脸型/身高/服装/标志物","personality":"性格","arc":"全剧人物弧光：从什么变成什么"}],
  "scenes": [{"name":"场景名","location":"具体地点","time":"日/夜/黄昏","atmosphere":"氛围与光线基调","keyElements":["关键陈设"]}],
  "props": ["跨集必须保持一致的关键道具"],
  "episodes": [
    {"no":起始集号,"title":"本集标题（≤10字）","synopsis":"本集梗概80-150字，写清冲突与转折","hook":"开场3秒的具体画面钩子","cliffhanger":"集尾悬念：为什么必须看下一集"}
  ]
}"""

_EPISODE_JSON = """{
  "title": "本集标题",
  "logline": "本集一句话",
  "genre": "题材",
  "duration": "本集时长",
  "hook": "开场钩子，具体到画面",
  "characters": [{"name":"","role":"","age":"","appearance":"","personality":"","arc":""}],
  "scenes": [{"name":"","location":"","time":"","atmosphere":"","keyElements":[]}],
  "props": [],
  "structure": {"act1":"建置","act2":"冲突升级","act3":"反转","ending":"留钩"},
  "scriptBody": "## 场次1 地点 时间\\n**画面**：环境与构图\\n**动作**：角色做什么\\n**台词**：\\n- 角色名：台词\\n\\n## 场次2 ..."
}"""


def _series_batch_prompt(material, style, start, count, prev_lines, bible_text, duration):
    parts = [
        "把下面的故事拆成连续短剧的分集大纲。",
        "【原始素材】" + (material or ""),
        "【全剧风格】" + (style or "不限"),
        "【单集时长基准】" + str(duration) + "（各集可单独指定，本大纲不必写每集时长）",
        "【本次任务】写第 %d 集到第 %d 集，共 %d 集。" % (start, start + count - 1, count),
    ]
    if bible_text:
        parts.append("【全剧固定设定，人物名字和外貌必须原样沿用，不要改】\n" + bible_text)
        parts.append("注意：characters / scenes / props / worldview / title / logline / genre 请原样带回，不要重新设计。")
    else:
        parts.append("这是第一批：请同时定下全剧固定设定（剧名、人物、场景、道具、世界观），后续所有集必须复用。")
    if prev_lines:
        parts.append("【前面各集已经发生的事，本批要接得上、不重复】\n" + "\n".join(prev_lines))
    parts.append(
        "硬性要求：\n"
        "1. 每集梗概必须有冲突和转折，不要流水账、不要复述前集。\n"
        "2. 每集 cliffhanger 必须制造「不看下一集不行」的悬念。\n"
        "3. 人物 appearance 具体到 AI 能画出来，不写「英俊」「漂亮」这种空话。\n"
        "4. episodes 必须正好 %d 条，no 从 %d 到 %d。\n" % (count, start, start + count - 1)
        + "5. 严格输出 JSON，结构如下：\n" + _SERIES_JSON_BATCH
    )
    return "\n\n".join(parts)


def _mock_series(material, episode_count, duration, style, mode):
    """未配置 API 时的兜底：结构完整，前端能照样渲染、展开、走流程。"""
    core = (material or "").strip()
    excerpt = core[:60] + ("…" if len(core) > 60 else "")
    bible = {
        "worldview": excerpt or "一个还没写素材的故事",
        "characters": [
            {"name": "主角", "role": "主角", "age": "青年",
             "appearance": "黑色短发、深色眼睛、身形清瘦、简单深色外套",
             "personality": "坚韧、不服输", "arc": "从被动承受变成主动反击"}
        ],
        "scenes": [{"name": "主场景", "location": "故事发生的主要地点", "time": "日",
                    "atmosphere": "偏冷色调、有压迫感", "keyElements": ["贯穿全剧的关键陈设"]}],
        "props": ["贯穿全剧的关键道具"],
    }
    episodes = []
    for i in range(1, max(1, int(episode_count)) + 1):
        episodes.append({
            "no": i,
            "title": "第%d集 示例" % i,
            "synopsis": "示例梗概：沿用素材「%s」，本集推进主线冲突，人物关系出现一次反转。" % excerpt,
            "hook": "开场3秒：主角攥紧一件关键道具的手部特写，眼神从犹豫变决绝。",
            "cliffhanger": "集尾：本该消失的人出现在门口，主角手里的道具不翼而飞。",
            "duration": str(duration),
        })
    return {
        "title": "示例分集短剧（未配置API）",
        "logline": excerpt or "一条尚未细化的故事线",
        "genre": "短剧",
        "mode": mode, "style": style, "duration": str(duration),
        "episode_count": len(episodes),
        "bible": bible, "episodes": episodes, "mock": True,
    }


def generate_series(cfg, material, episode_count=10, duration="30秒",
                    style_id="", custom_style="", mode="plot"):
    """素材 → 整剧分集大纲。返回 {series, model, mock}。
    series.episodes = [{no,title,synopsis,hook,cliffhanger,duration}]，
    series.bible = 全剧共享设定（展开每一集时复用，保证 60 集人物不崩）。"""
    material = (material or "").strip()
    if not material and mode != "import":
        raise LlmError("素材不能为空：写一段剧情或粘贴小说片段。")
    if len(material) > 20000:
        material = material[:20000] + "\n…（素材过长已截断）"
    try:
        n = int(episode_count)
    except (TypeError, ValueError):
        n = 10
    n = max(1, min(n, 200))   # 硬上限，防止误填 10000 集把端点打爆
    style = _style_text(style_id, custom_style)
    c = resolve_config(cfg)
    if not c["configured"]:
        return {"series": _mock_series(material, n, duration, style, mode),
                "model": "示例数据（未配置 API）", "mock": True}

    bible = None
    meta = {}
    episodes = []
    start = 1
    while start <= n:
        count = min(SERIES_BATCH, n - start + 1)
        bible_text = json.dumps(bible, ensure_ascii=False) if bible else ""
        prev_lines = [
            "第%d集《%s》：%s；结尾：%s" % (
                e.get("no", 0), e.get("title", ""), e.get("synopsis", ""), e.get("cliffhanger", ""))
            for e in episodes[-12:]
        ]
        body = _series_batch_prompt(material, style, start, count, prev_lines, bible_text, duration)
        guide = genre_guide(style_id)
        if guide:
            body += "\n\n【题材攻略，务必参考】\n" + guide
        # max_tokens 8192 / timeout 900：10 集大纲也不短，别让端点默认 4096 腰斩
        txt = chat(c, SERIES_SYSTEM, body, temperature=0.85, max_tokens=8192, timeout=900)
        data = extract_json(txt)
        if not isinstance(data, dict):
            raise LlmError("生成分集大纲失败：模型没有返回 JSON。换个模型或把素材写得更明确些。")
        if not bible:
            meta = {"title": data.get("title") or "", "logline": data.get("logline") or "",
                    "genre": data.get("genre") or ""}
            bible = {
                "worldview": data.get("worldview") or "",
                "characters": data.get("characters") or [],
                "scenes": data.get("scenes") or [],
                "props": data.get("props") or [],
            }
            if not bible["characters"]:
                bible["characters"] = [{"name": "", "role": "", "age": "", "appearance": "",
                                        "personality": "", "arc": ""}]
        batch = data.get("episodes") or []
        if not isinstance(batch, list) or not batch:
            raise LlmError("生成分集大纲失败：第 %d-%d 集没有返回内容。" % (start, start + count - 1))
        for j, e in enumerate(batch[:count]):
            if not isinstance(e, dict):
                continue
            no = start + j
            episodes.append({
                "no": no,
                "title": str(e.get("title") or ("第%d集" % no)),
                "synopsis": str(e.get("synopsis") or ""),
                "hook": str(e.get("hook") or ""),
                "cliffhanger": str(e.get("cliffhanger") or ""),
                "duration": str(e.get("duration") or duration),
            })
        start += count
    series = {
        "title": (meta.get("title") or "未命名短剧").strip("《》"),
        "logline": meta.get("logline") or "",
        "genre": meta.get("genre") or "",
        "mode": mode, "style": style, "duration": str(duration),
        "episode_count": n,
        "bible": bible, "episodes": episodes[:n], "mock": False,
    }
    return {"series": series, "model": "%s / %s" % (c["label"], c["model"]), "mock": False}


def expand_episode(cfg, series, episode, duration=None, style_id="", custom_style=""):
    """某一集梗概 → 完整单集剧本。返回结构同 generate_script_v2，可直接进下游链路。"""
    series = series or {}
    ep = episode or {}
    no = ep.get("no") or 1
    dur = str(duration or ep.get("duration") or series.get("duration") or "30秒")
    seconds = duration_seconds(dur)
    style = (_style_text(style_id, custom_style) if (style_id or custom_style)
             else (series.get("style") or "不限，按素材本身的气质来"))
    bible = series.get("bible") or {}
    bc = bible.get("characters") or []
    bs = bible.get("scenes") or []
    bp = bible.get("props") or []
    series_title = re.sub(r"[《》]", "", str(series.get("title") or ""))
    c = resolve_config(cfg)

    def _finalize(s, model, mock):
        s.setdefault("title", "第%d集 %s" % (no, ep.get("title") or ""))
        s.setdefault("logline", "")
        s.setdefault("genre", series.get("genre") or "短剧")
        # 模型常把"沿用设定"理解成不重复输出 characters/scenes/props → 空列表。
        # 空就用全剧 bible 补齐，否则下游资产/拆镜拿不到人物外貌，60 集会崩脸。
        if not s.get("characters"):
            s["characters"] = bc
        if not s.get("scenes"):
            s["scenes"] = bs
        if not s.get("props"):
            s["props"] = bp
        s.setdefault("structure", {})
        s.setdefault("hook", ep.get("hook") or "")
        s["duration"] = dur
        s["series_no"] = no
        s["series_title"] = series_title
        s["mode"] = series.get("mode") or "plot"
        s["style"] = style
        s["mock"] = mock
        return {"script": s, "model": model, "mock": mock}

    if not c["configured"]:
        s = _mock_script_v2("plot", ep.get("synopsis") or series.get("logline") or "", dur, style)
        s["title"] = "第%d集 %s" % (no, ep.get("title") or "")
        s["hook"] = ep.get("hook") or s.get("hook") or ""
        s["characters"] = bc
        s["scenes"] = bs
        s["props"] = bp
        s["scriptBody"] = (
            "【示例单集正文（未配置 API）】\n\n"
            "本集：第%d集《%s》\n本集梗概：%s\n\n" % (no, ep.get("title") or "", ep.get("synopsis") or "")
            + "## 场次1 主场景 日\n**画面**：中景，沿用全剧人物设定与场景光线。\n"
            + "**动作**：开场钩子——" + (ep.get("hook") or "主角攥紧关键道具，眼神变决绝。") + "\n"
            + "**台词**：\n- 主角：这件事，今天必须了结。\n\n"
            + "## 场次2 主场景 夜\n**画面**：同场景不同机位，保持人物外貌一致。\n"
            + "**动作**：冲突升级。\n**台词**：\n- 对手：你以为你赢定了？\n\n"
            + "**集尾悬念**：" + (ep.get("cliffhanger") or "门口出现一个本该消失的人。")
        )
        return _finalize(s, "示例数据（未配置 API）", True)

    user = (
        "把下面这一集的梗概展开成一份完整的单集剧本，供 AI 视频拆镜直接使用。\n\n"
        "【全剧名】" + series_title + "\n"
        "【全剧一句话】" + str(series.get("logline") or "") + "\n"
        "【本集】第 " + str(no) + " 集《" + str(ep.get("title") or "") + "》\n"
        "【本集梗概】" + str(ep.get("synopsis") or "") + "\n"
        "【本集开场钩子】" + str(ep.get("hook") or "") + "\n"
        "【本集结尾悬念】" + str(ep.get("cliffhanger") or "") + "\n"
        "【本集时长】" + dur + "（约 " + str(seconds) + " 秒）\n"
        "【全剧风格】" + style + "\n\n"
        "【必须沿用的全剧人物设定（名字、外貌、配色一律不要改）】\n"
        + json.dumps(bc, ensure_ascii=False) + "\n\n"
        "【必须沿用的全剧场景设定】\n" + json.dumps(bs, ensure_ascii=False) + "\n\n"
        "【必须沿用的全剧关键道具】\n" + json.dumps(bp, ensure_ascii=False) + "\n\n"
        "硬性要求：\n"
        "1. characters / scenes / props 必须沿用上面的全剧设定，不改名字、外貌、配色；只可补充本集新增的。\n"
        "2. scriptBody 开头 " + str(min(15, max(3, seconds // 8)))
        + " 秒必须把本集开场钩子落实成具体画面。\n"
        "3. scriptBody 结尾必须落到本集结尾悬念，不要写成大结局。\n"
        "4. 每 " + str(max(5, seconds // 10)) + " 秒一个转折或信息点；台词中文口语短句。\n"
        "5. 用「## 场次N 地点 时间」标记场次，每个场次都能拆成独立分镜。\n\n"
        "只输出 JSON：\n" + _EPISODE_JSON
    )
    txt = chat(c, SCRIPT_SYSTEM, user, temperature=0.85, max_tokens=8192, timeout=900)
    data = extract_json(txt)
    if not isinstance(data, dict) or not data.get("scriptBody"):
        raise LlmError("展开第%d集失败：模型没有返回完整剧本。重试一次，或换个模型。" % no)
    return _finalize(data, "%s / %s" % (c["label"], c["model"]), False)
