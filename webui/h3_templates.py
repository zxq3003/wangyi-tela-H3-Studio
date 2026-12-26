# -*- coding: utf-8 -*-
"""MiniMax H3 提示词模板库（后台内置，界面不显示）。

模板原件来自用户整合包（已拷贝到 app/templates/）：
- 多功能提示词模版5S.md / 10S.md / 15S.md —— H3 单段视频只有 5/10/15 秒三档，
  决定拆镜时长粒度和"生成一段N秒…"开篇结构。
- R2VA加强版提示词模板.md —— 多参考图(full-reference)视频提示词的六段标准格式，
  拆完分镜后把镜头数据转成这个格式，直接喂给「Minimax_h3_多参考图生视频」工作流。

调用策略：默认用压缩版规范（约 1K tokens）。完整版 93KB ≈ 23K tokens，
塞进每次请求太贵，而且免费端点小上下文模型直接爆。完整原件保留在这里，
需要时 template_mode="full" 可切。
"""
import functools
import os
import re


TEMPLATES_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "templates")

SHOT_SECONDS = (5, 10, 15)
H3_ASPECT = "16:9"


def _resource_templates_dir():
    """EXE 里模板文件在 _MEIPASS/app/templates；源码运行在本目录。"""
    d = TEMPLATES_DIR
    return d


@functools.lru_cache(maxsize=8)
def load_template(name):
    p = os.path.join(_resource_templates_dir(), name)
    try:
        with open(p, encoding="utf-8") as f:
            return f.read()
    except OSError:
        return ""


def storyboard_rules(seconds):
    """注入 STORYBOARD_PROMPT 的镜头时长硬规则（MiniMax H3 标准）。"""
    n = int(seconds) if seconds in SHOT_SECONDS else 10
    return (
        f"每个镜头的时长必须恰好 {n} 秒——MiniMax H3 单段视频只能生成 5 秒、10 秒或 15 秒，"
        f"不允许出现 3 秒、12 秒这类任意时长。\n"
        f"镜头总数 = 总时长 ÷ {n}（向下取整，多余的零头舍弃），"
        f"timeRange 从 0:00 起连续无缺口推进：0:00-0:{n:02d}、"
        f"0:{n:02d}-0:{2 * n:02d}……（超过 59 秒进位成 m:ss）。\n"
        f"分“组”只是剧情段落划分，组内每个镜头仍必须是 {n} 秒整，"
        f"不要按'单镜头2~4秒'的自由节奏拆。\n"
        f"台词必须能在 {n} 秒内自然说完；对白镜头每镜最多 {1 if n == 5 else 2 if n == 10 else 3} 句短句。\n"
        f"每个镜头选一个 productionMode：dialogue（文戏：关系变化/对白/微表情）、"
        f"action（武戏：连续攻防，{n} 秒内至少 {6 if n == 5 else 10 if n == 10 else 14} 个有效动作）"
        f"或 montage（氛围/转场蒙太奇）。"
    )


# ---------------- 二段转换：分镜镜头 → H3 标准视频提示词 ----------------
# 压缩版规范：忠实保留 R2VA 加强版的六段契约核心（去掉产品/品牌/UI/纸艺等
# 与本场景无关的专业触发规则）。图片引用按 MiniMax H3 中文习惯写成
# 「小青@图1」——图N 与上传参考图的顺序一一对应，直接可用。
R2VA_COMPACT = """# Role & Task
You are an expert MiniMax H3 R2VA / Ref2VA full-reference video prompt engineer. Convert the user's shot material into a strictly standardized 6-section full-reference video prompt.

# Absolute Output Contract
For EACH input shot, output one complete prompt block. Nothing else—no greetings, no explanations, no code fences, no checklists.
Blocks are separated by a single marker line: `===镜头 <shotNumber>===` (the shotNumber copied from the input). The first block starts directly with `===镜头 ...===`.
Each block must contain exactly these six sections in this order, each section name on its own line ending with a colon:
1. `subject_definitions:`
2. `summary:`
3. `retention_analysis:`
4. `detailed_description:`
5. `overall_soundscape:`
6. `non_diegetic_music:`

# Core Rules
- Rewrite vs. expansion: this is a prompt-creation brief—you may expand just enough to make the video playable and coherent (mouth movement, breath, gaze, continuity handoffs), but never contradict or replace the given subject, action, scene, camera, dialogue, lighting or sound material.
- Language: write all six sections in English. Preserve the original (Chinese) wording inside dialogue tags.
- Image references (CRITICAL): reference images are numbered 图1, 图2, 图3... following the provided image list order. NEVER renumber them. The first time a subject or scene appears, write it as `中文原名@图N` (e.g. `小青@图1`, `旧公寓@图2`, `旧戒指@图3`) — keep the Chinese name as-is, never translate it to pinyin or English. Keep the same `@图N` binding everywhere the subject reappears. One image with multiple subjects: bind each subject to the same number.
- ONLY use the images explicitly listed in the user message. NEVER invent new image references, never split one image into several numbers, never merge two images into one. If a subject or element has no listed image, describe it in plain text WITHOUT any `@图N` tag.
- `subject_definitions:` one line per reference image, e.g. `图1：小青，人物定妆照，保留脸型、发型、服装与关键配饰。` / `图2：旧公寓，场景图，保留空间布局、光线与色调。`
- `summary:` begins with a bracketed task-type prefix chosen ONLY from: `[reference generation]`, `[keyframe completion + reference generation]`, `[video editing + reference generation]`, `[audio reuse + reference generation]`. Then one short paragraph stating duration and format: "a {N}-second, 16:9, 2K video with native stereo sound". Lock the exact given duration in every block.
- `retention_analysis:` one line per reference image using `fully_preserved` / `partially_preserved` / `weak_reference` markers.
- `detailed_description:` opens with 1-2 sentences establishing style, lighting/color language and format (the {N}-second duration, aspect ratio). Then one continuous shot covering exactly 0—{N} seconds with no gaps. Use per-second directives in natural prose: `From 00:00-00:02, ...` covering action/pose/expression, camera, spatial position, audio cue and handoff. Camera movement must be concrete (speed, amplitude, axis); if static, say it is locked off.
- Dialogue: if the subject speaks, describe synchronized mouth movement and put the exact Chinese line as `<d>[中文] 台词原文</d>`. Keep the original Chinese words exactly; standardize punctuation to , . ? ! only. If the shot has no dialogue, do not invent any.
- Sound: performed speech goes in `detailed_description`; physical ambience/Foley goes in `overall_soundscape` (1-4 sentences); audience-only score goes in `non_diegetic_music` (1-3 sentences, or `N/A`).
- Shot quality: give every moment one clear visual owner; a cut (if any) must land on meaningful action or beat; keep faces, mouths and key actions unobstructed; all descriptions positive (state what to render, never what to avoid), except style-protection constraints.
- Mode flavor: for dialogue shots (文戏), stage one clear relationship/emotional change across the timeline with micro-expressions that stay consistent; for action shots (武戏), chain real attack-dodge-reaction beats where every contact changes distance, posture or control; for montage shots, develop one visual motif with camera rhythm.
- The {N}-second timeline must never be under- or over-filled. End with a visible result beat (last 0.5-1 second shows the aftermath or final hold)."""


# 中文正文版：段名、===镜头N===、图号 @图N、任务前缀、保留标记这些「机器 token」
# 一律保留英文原样（解析器/下游靠它们识别），只有给人读的描述正文改成简体中文。
# 用户诉求：全英文在生成视频前不好改，中文一眼能看出哪里要调。MiniMax H3 是国产模型，
# 中文提示词完全支持，且模板本身的对白/图名本来就是中文。
R2VA_COMPACT_ZH = """# 角色与任务
你是 MiniMax H3 R2VA / Ref2VA 全参考视频提示词专家。把用户给的镜头素材改写成严格标准化的六段式全参考视频提示词。

# 输出契约（绝对遵守）
对每个输入镜头输出一个完整的提示词块，别的一律不写——不要问候、解释、代码块、清单。
块与块之间只用一个标记行分隔：`===镜头 <shotNumber>===`（shotNumber 照抄输入的镜头号）。第一块直接从 `===镜头 ...===` 开始。
每块必须严格按以下顺序包含六段，段名单独一行、以英文冒号结尾（段名是格式标记，必须是英文）：
1. `subject_definitions:`
2. `summary:`
3. `retention_analysis:`
4. `detailed_description:`
5. `overall_soundscape:`
6. `non_diegetic_music:`

# 语言规则（关键）
- 六个段名、镜头标记 `===镜头 N===`、图号 `图N` 与 `@图N`、任务前缀 `[reference generation]` 等、保留标记 `fully_preserved` 等——这些是**机器标记，一律保留英文原样**，不要翻译成中文。
- 除上述标记外，**所有描述正文一律用简体中文写**：画面、动作、表情、运镜、光线、声音、人物说明全部用中文，让人一眼就能看懂、能随手改。
- 对白：把中文台词原文原样放进 `<d>[中文] 台词原文</d>`，标点统一成 , . ? !；镜头没对白就不要编。
- 人物/场景名保持中文原名，不转拼音、不翻成英文。

# 核心规则
- 改写与扩写：这是提示词创作简报——可以适度补充让视频能连贯播放的细节（口型、呼吸、视线、衔接），但绝不违背或替换给定的主体、动作、场景、运镜、对白、光线、声音素材。
- 图片引用（关键）：参考图按用户给的清单顺序编号 图1、图2、图3……绝不重新编号。主体或场景第一次出现时写成 `中文原名@图N`（如 `小青@图1`、`旧公寓@图2`、`旧戒指@图3`）——中文名照抄，不翻译。同一主体再次出现时 `@图N` 绑定保持一致。一张图有多个主体时，每个主体都绑到同一个编号。
- 只用用户消息里明确列出的图片。绝不虚构图号、不把一张图拆成多个编号、不把多张图合并成一张。某主体没有对应图时，用纯文字描述、不要加任何 `@图N`。
- `subject_definitions:`：每张参考图一行，如 `图1：小青，人物定妆照，保留脸型、发型、服装与关键配饰。` / `图2：旧公寓，场景图，保留空间布局、光线与色调。`
- `summary:`：以方括号任务前缀开头，只能从这四个里选：`[reference generation]`、`[keyframe completion + reference generation]`、`[video editing + reference generation]`、`[audio reuse + reference generation]`。接着用一小段中文写清时长与格式：`一段 {N} 秒、16:9、2K、带原生立体声的视频`。每块都锁死给定的准确时长。
- `retention_analysis:`：每张参考图一行，用 `fully_preserved` / `partially_preserved` / `weak_reference` 标记。
- `detailed_description:`：开头用 1-2 句中文交代风格、光线/色彩基调与格式（{N} 秒时长、画幅）。然后一个连续镜头正好覆盖 0—{N} 秒、不留空档。用逐秒推进的中文叙述：`从 00:00-00:02，……`（涵盖主体动作/姿态/表情、运镜、空间位置、声音提示、衔接）。运镜要具体（速度、幅度、轴向）；固定机位就明确说固定。
- 声音：说出来的台词写在 `detailed_description`；实体环境声/拟音写在 `overall_soundscape`（1-4 句中文）；只有观众听得到的配乐写在 `non_diegetic_music`（1-3 句中文，没有就写 `N/A`）。
- 镜头质量：每一刻都要有明确的视觉主体；若有剪辑，必须落在有意义的动作或节拍上；脸、嘴、关键动作不要被挡；描述都写正面（要渲染什么，不写要避免什么），风格保护类约束除外。
- 模式风格：文戏镜头要在时间线里演出一段清晰的关系/情绪变化，微表情前后一致；武戏镜头要串起真实的进攻-闪避-反应节拍，每次接触都改变距离、姿态或主动权；蒙太奇镜头要围绕一个视觉母题配合运镜节奏展开。
- {N} 秒时间线绝不能填不满或超长。结尾要有一个可见的结果镜头（最后 0.5-1 秒展示余波或定格）。"""


def _secs(n):
    return int(n) if n in SHOT_SECONDS else 10


def build_h3_system(seconds, template_mode="compact", language="zh"):
    n = _secs(seconds)
    zh = (language or "zh") in ("zh", "cn", "chinese", "中文")
    if template_mode == "full":
        full = load_template("R2VA加强版提示词模板.md")
        if full:
            if zh:
                override = (
                    "\n\n# 本部署覆盖规则（最高优先级）\n"
                    f"一次回复里转换多个镜头，每个镜头输出一个完整六段提示词块，用 `===镜头 <shotNumber>===` 分隔。"
                    f"每段视频锁死 {n} 秒、16:9、2K、原生立体声，{n} 秒时间线不留空档。\n"
                    "语言：除段名、镜头标记、图号 @图N、任务前缀、保留标记这些机器 token 保持英文外，"
                    "所有描述正文一律用简体中文，方便用户看懂并随手修改。"
                )
            else:
                override = (
                    "\n\n# Batch Override (this deployment)\n"
                    "Convert MULTIPLE shots in one response. For each input shot output one complete "
                    "six-section prompt block separated by the marker line `===镜头 <shotNumber>===`. "
                    "Lock every video to exactly {n} seconds, 16:9, 2K, native stereo. "
                    "The {n}-second timeline must be covered with no gaps."
                ).format(n=n)
            return full + override
    tpl = R2VA_COMPACT_ZH if zh else R2VA_COMPACT
    return tpl.replace("{N}", str(n))


def _mmss(total):
    m, s2 = divmod(int(total), 60)
    return f"{m:02d}:{s2:02d}"


def build_h3_user(groups, seconds, images=None, script=None, language="zh"):
    """groups: 分镜数据（含 shots）；script: 剧本档案（角色/场景），用于兜底补齐参考图。
    images 参数已废弃（兼容旧调用）：参考图清单按镜头现算，每个镜头最多 9 张。"""
    n = _secs(seconds)
    zh = (language or "zh") in ("zh", "cn", "chinese", "中文")
    lines = [f"目标规格：每段视频恰好 {n} 秒、16:9、2K、原生立体声（MiniMax H3）。", ""]
    lang_tip = ("六段格式，段名和镜头标记保留英文、描述正文全部用简体中文，对白保留中文原文"
                if zh else "六段格式，全部用英文，对白保留中文原文")
    lines.append(f"请把下面每一个镜头改写成 H3 全参考视频提示词（{lang_tip}）：")
    for g in groups or []:
        gt = g.get("groupTitle") or ""
        for s in g.get("shots") or []:
            lines.append(f"--- 镜头 {s.get('shotNumber')}（{gt}）{s.get('timeRange') or ''} ---")
            mode = {"dialogue": "文戏 dialogue", "action": "武戏 action", "montage": "蒙太奇 montage"}.get(
                s.get("productionMode"), "自动判断文戏/武戏/蒙太奇")
            lines.append(f"模式建议：{mode}")
            # 本镜头的参考图清单（最多 9 张，编号连续 图1..图N）
            imgs = shot_images([s], script)
            if imgs:
                lines.append("本镜头随提示词一起提交的参考图（按顺序编号，提示词里必须写成「名字@图N」）：")
                for i, im in enumerate(imgs, 1):
                    kind = {"character": "人物定妆照", "scene": "场景图", "prop": "道具图"}.get(im["type"], "参考图")
                    lines.append(f"- 图{i}：{im['name']}（{kind}）")
                lines.append("只能引用上面这几张图，绝不允许出现清单之外的图号。")
            if s.get("shotType"):
                lines.append(f"景别：{s['shotType']}")
            if s.get("cameraMove"):
                lines.append(f"运镜：{s['cameraMove']}")
            if s.get("timeline"):
                lines.append("秒级时间线（detailed_description 必须严格按这条时间线逐段展开，秒数不许改、"
                             "不许合并成一大段，每段都要写主体动作+运镜+表情）：")
                lines.append(s["timeline"])
            elif s.get("action"):
                lines.append(f"画面：{s['action']}")
            if s.get("lighting"):
                lines.append(f"光线：{s['lighting']}")
            if s.get("dialogue"):
                lines.append(f"台词（必须原样保留中文，放进 <d>[中文] ...</d>）：{s['dialogue']}")
            if s.get("soundDesign"):
                lines.append(f"音效：{s['soundDesign']}")
            lines.append("")
    lines.append(f"输出 {sum(len(g.get('shots') or []) for g in groups or [])} 个提示词块，"
                 f"用 ===镜头 N=== 分隔，每块都是完整六段、时长锁死 {n} 秒，从 00:00 覆盖到 {_mmss(n)}。")
    lines.append("")
    lines.append("【输出格式硬性要求，违反即失败】")
    lines.append(f"1. 第 1 行直接写：===镜头 <第一个镜头的shotNumber>===")
    lines.append("2. 之后每写完一个提示词块，另起一行写：===镜头 <下一个镜头的shotNumber>===")
    lines.append("3. 每个块必须完整包含六段：subject_definitions: / summary: / retention_analysis: / "
                 "detailed_description: / overall_soundscape: / non_diegetic_music:")
    tl_hint = ("4. detailed_description 必须按上面给的秒级时间线逐段写：从 00:00-00:03，…… / "
               "从 00:03-00:06，…… 每段用中文写清谁在做什么、什么运镜、什么表情。"
               if zh else
               "4. detailed_description 必须按上面给的秒级时间线逐段写：From 00:00-00:03, ... "
               "From 00:03-00:06, ... 每段写清谁在做什么、什么运镜、什么表情。")
    lines.append(tl_hint)
    lines.append("5. subject_definitions 只能列本镜头清单里的图，图号连续（清单有几张就列几张，最多 9 张）。")
    lines.append("6. 块与块之间、标记行之外，不要写任何解释、前言、总结。")
    lines.append("7. 不要用 markdown 代码块（```）包裹整个回复。")
    if zh:
        lines.append("8. 语言：六段内容除机器标记（段名、图号@图N、任务前缀、保留标记、时间戳、对白标签）外，"
                     "一律用简体中文，不要写英文句子。")
    return "\n".join(lines)


H3_SECTIONS = (
    "subject_definitions", "summary", "retention_analysis",
    "detailed_description", "overall_soundscape", "non_diegetic_music",
)
_H3_ZH_SECTIONS = {
    "主体定义": "subject_definitions", "摘要": "summary", "保留分析": "retention_analysis",
    "详细描述": "detailed_description", "整体音效": "overall_soundscape", "非叙事音乐": "non_diegetic_music",
}


def _normalize_h3_text(txt):
    """把模型常见的“格式差不多但解析不了”的写法归一成契约要求的样子。

    模型完全有能力写六段提示词。之前的“没按六段格式返回”绝大多数不是它不会写，
    而是它写了 Markdown 标题、加粗、中文冒号或中文段名，旧解析器只认裸英文键。
    """
    t = (txt or "").strip()
    t = re.sub(r"^```[a-zA-Z]*\s*\n", "", t)
    t = re.sub(r"\n```\s*$", "", t)

    def _head(word):
        # 行首：可选 Markdown 标题/列表序号；可选加粗或反引号；中英文冒号。
        # 只替换「段名+冒号」这个前缀，冒号后面的正文原样留下——中文段名经常
        # 写成「主体定义：图1：男生」这种同一行的形式，旧版要求整行结束会漏掉。
        return re.compile(
            r"^[ \t]*(?:#{1,6}[ \t]*|[-*][ \t]*|\d+[.)][ \t]*)?"
            r"(?:\*\*|__|`)?" + word + r"(?:\*\*|__|`)?[ \t]*[:：][ \t]*(?:\*\*|__)?[ \t]*",
            re.I | re.M,
        )

    for k in H3_SECTIONS:
        word = r"[\s_]*".join(re.escape(x) for x in k.split("_"))
        t = _head(word).sub(k + ":", t)
    for zh, en in _H3_ZH_SECTIONS.items():
        t = _head(re.escape(zh)).sub(en + ":", t)
    return t


def parse_h3_blocks(txt, total_shots):
    """把响应解析成 {shotNumber: 提示词正文}。

    依次尝试：约定标记 → 全角/空格变体 → 中文方头标记 → 按六段头切块。
    解析前先做格式归一，避免把“会写但写法不同”误判成失败。
    """
    t = _normalize_h3_text(txt)
    if not t:
        return {}

    def _clean(b):
        b = re.sub(r"^```[a-z]*\n?", "", b)
        return re.sub(r"\n?```\s*$", "", b).strip()

    # 1) 约定标记：===镜头 N===（容忍全角等号、任意空格、N 前后噪声）
    m = re.findall(r"[=＝]{2,}\s*镜\s*头\s*(\d+)\s*[=＝]{2,}", t)
    if len(m) >= 1:
        parts = re.split(r"[=＝]{2,}\s*镜\s*头\s*(\d+)\s*[=＝]{2,}", t)
        out = {}
        for i in range(1, len(parts) - 1, 2):
            try:
                no = int(parts[i])
            except ValueError:
                continue
            body = _clean(parts[i + 1])
            if body and no not in out:
                out[no] = body
        if out:
            return out

    # 2) 中文方头/横线标记：【镜头 N】 / --- 镜头 N ---
    parts = re.split(r"(?:【|-{2,})\s*镜\s*头\s*(\d+)\s*(?:】|-{2,})", t)
    if len(parts) > 1:
        out = {}
        for i in range(1, len(parts) - 1, 2):
            try:
                no = int(parts[i])
            except ValueError:
                continue
            body = _clean(parts[i + 1])
            if body and no not in out:
                out[no] = body
        if out:
            return out

    # 3) fallback：按六段头切块（模型不写任何分隔标记时，数 subject_definitions: 个数）
    if "subject_definitions:" in t:
        chunks = re.split(r"(?=subject_definitions:)", t)
        chunks = [_clean(c) for c in chunks if _clean(c)]
        # 只取前 total_shots 块，按顺序映射 1..N
        if chunks:
            if len(chunks) == 1 and total_shots == 1:
                return {1: chunks[0]}
            return {i + 1: c for i, c in enumerate(chunks[:total_shots])}

    return {}


def collect_shot_images(groups):
    """按镜头分组收集参考图清单：{镜头号: [{name,type}]}。
    每个镜头的清单最多 9 张（人物≤5 + 场景≤2 + 道具≤2）——H3 多参考图工作流
    的 ref_images 动态组官方 max=9，全片汇总成一个清单会编出"图15"这种不存在的编号。"""
    out = {}
    for g in groups or []:
        for s in g.get("shots") or []:
            no = str(s.get("shotNumber") or "")
            if no:
                out[no] = shot_images([s])
    return out


# 服装/外观/氛围类不是独立参考图（人物定妆照里已经包含），占图位只会浪费槽位。
# 注意：眼镜是独立道具（用户常要"眼镜@图3"），所以不按"眼"字过滤。
_NOT_A_REF = ("衫", "裤", "包", "鞋", "帽", "裙", "袜", "恤", "毛衣", "外套", "大衣",
              "衬衫", "牛仔", "运动", "背心", "围巾", "短发", "长发", "发型", "头发",
              "脸", "眼神", "眼睛", "眼眸", "眉", "唇", "肤", "阳光", "光线", "光影",
              "氛围", "背景", "虚化", "色调", "音乐", "声音", "人流", "人群")


def _shot_text(s):
    return " ".join([str(s.get(k) or "") for k in
                      ("action", "timeline", "dialogue", "lighting", "soundDesign")])


# 配角别名：档案里叫"路人男生"、镜头里写"陌生男生"，靠核心身份词对上。
_ID_WORDS = ("男生", "女生", "男人", "女人", "男孩", "女孩", "大叔", "大妈", "少年", "少女",
             "学生", "老人", "小孩", "孩子")


def _core_id(name):
    for w in _ID_WORDS:
        if w in name:
            return w
    return name


def _match_characters(chars, text, limit):
    """按剧本角色档案在镜头文字里找人：先全名，再用核心身份词（唯一匹配才算）。"""
    out = []
    for c in chars or []:
        name = str(c.get("name") or "").strip()
        if name and name in text and name not in out:
            out.append(name)
    if len(out) < limit:
        cands = []
        for c in chars or []:
            name = str(c.get("name") or "").strip()
            if not name or name in out:
                continue
            core = _core_id(name)
            if core != name and core in text and core not in [ _core_id(x) for x in out ]:
                cands.append(name)
        if len(cands) == 1:      # 只在唯一匹配时用，避免把"男生"配错人
            out.append(cands[0])
    return out[:limit]


def shot_images(shots, script=None):
    """某个镜头真正要上传的参考图清单（最多 9 张，编号连续 图1..图N）。
    script: 剧本档案 {characters:[{name}], scenes:[{name}]}，用来兜底补齐
    模型漏写的出场人物和场景——漏一个就会导致跨镜头人物/场景对不上。

    ⚠️ 上限必须是 9 而不是 5：MiniMax H3 的 ref_images 动态组官方 max=9
    （object_info 里 `template: {prefix: 'ref_image_', min: 0, max: 9}`），
    批量页的槽位数与工作流的槽位数必须一致——槽位少了，前端传不满、
    后端又按 fields.images 顺序填，会出现「第 6 张传不上去」或图号错位。
    分配：人物≤5 + 场景≤2 + 道具≤2 = 9。"""
    chars, scenes, props = [], [], []
    for s in shots or []:
        text = _shot_text(s)
        # 1) 拆镜时模型给的引用
        for r in (s.get("assetRefs") or []):
            r = str(r)
            if ":" in r:
                typ, name = r.split(":", 1)
                typ = typ.lstrip("@").strip()
                name = name.strip()
            else:
                typ, name = "other", r.strip()
            if not name or any(w in name for w in _NOT_A_REF):
                continue
            if typ == "character" and len(chars) < 5 and name not in chars:
                chars.append(name)
            elif typ == "scene" and len(scenes) < 2 and name not in scenes:
                scenes.append(name)
            elif typ == "prop" and len(props) < 2 and name not in props:
                props.append(name)
        # 2) 兜底：剧本角色档案里，名字出现在本镜头文字中的（模型漏写的人物）
        extra = _match_characters((script or {}).get("characters"), text, 5 - len(chars))
        for name in extra:
            if name not in chars:
                chars.append(name)
        # 3) 兜底场景：剧本场景档案里，名字出现在本镜头文字中的
        #    注意：**不**盲用档案里的第一个场景——剧本档案和分镜可能不是同一版
        #    （用户改过剧本/重拆过分镜），给错场景图比不给更糟。识别不到就留空，
        #    用户在批量页手动上传一张场景图即可。
        if not scenes:
            for sc in ((script or {}).get("scenes") or []):
                name = str(sc.get("name") or "").strip()
                if name and name in text:
                    scenes.append(name)
                    break
    out = []
    for typ, names in (("character", chars), ("scene", scenes), ("prop", props)):
        for n in names:
            out.append({"name": n, "type": typ})
    return out[:9]
