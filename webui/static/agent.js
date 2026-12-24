// AI 控制：mcp_server.py 通过后台把操作排给这个界面执行。
// 生成参数、素材、分镜 md 都用界面里的同一份状态：AI 改的界面上看得到，用户在界面上改的 AI 也读得到。
(function () {
  const A = {};
  const need = (c, m) => { if (!c) throw new Error(m); };
  const tabOf = t => { t = t || tab; need(TAB_IDS.includes(t), `没有这个页面：${t}（可选 ${TAB_IDS.join(', ')}）`); return t; };
  const withTab = (t, fn) => { const p = tab; tab = t; try { return fn(); } finally { tab = p; } };
  const rerender = () => { renderComposer(); renderInspector(); renderAssets(); renderComposerBar(); renderStage(); };
  const show = t => { if (t !== tab) switchTab(t); else rerender(); };
  const say = m => toast('AI：' + m, 'info', 2600);
  const plain = x => JSON.parse(JSON.stringify(x === undefined ? null : x));

  // 表单里每个参数的意思（describe 一起返回，AI 照着填）
  const FIELDS = {
    prompt: '提示词（六段式或自然语言；分窗口时用 || 分段）',
    neg: '反向提示词（分窗口生成时不生效）',
    ckpt: '主模型：checkpoint 的完整路径或文件名；空 = 按页面自动挑',
    preset: '采样预设 id（见各页面 presets）',
    pika: '人物替换页「加速 LoRA」预设的 pika 开关：true / false',
    loras: '额外 LoRA 列表：[{file: 路径或文件名, strength: 数字, mode: ""|"fold"|"branch"|"ref"}]',
    refmods: 'RefMod 列表（新引擎）：[{name, strength, copies: 1-4}]',
    ratio: '画幅："16:9" "9:16" "1:1" "4:3" "3:4" "21:9" 等，或 "auto"（跟参考视频）',
    side: '视频短边像素：480 544 640 736 864 1088',
    tier: '生图页的尺寸档位（1-6）',
    sec: '时长，整秒 1-600（帧数自动向上取到 17k+5，成片按实际帧数输出，不裁切，会比这个秒数略长）',
    seed: '随机种子（seedLock 为 true 时才用）',
    seedLock: 'true = 用固定 seed；false = 每次随机',
    audio: '声音：见各页面 audio_options（forced 原片声音 / generate 生成 / none 无声）',
    count: '生图页一次出几张',
    winOn: '长视频分窗口开关',
    winFrames: '窗口帧数：17n+5，73–719（约 3–30 秒），常用 141 / 243 / 362 / 481；重叠固定 39',
    winOverlap: '窗口重叠帧数（默认 39）',
    sampler: '采样器；空 = 跟预设',
    steps: '步数；空 = 跟预设',
    cfg: 'CFG；空 = 跟预设（分窗口时固定 1）',
    autoFill: '自动补齐提示词',
    autoFix: '人物替换出片后自动修脸（新引擎）',
    faceBlur: '人物替换参考视频的原片人脸："" 不处理 / "white" 白模（完整写法 "white:强度1-6:遮罩%:偏移%"，如 "white:6:130:-10"）',
    inp: '局部重绘：{mode: ""|"face"|"mask", grow, feather, invert, denoise, facefix}',
    showNeg: '界面上是否展开反向提示词',
    shiftV: '视频 sigma 偏移（ComfyUI SigmaShift 的 shift_video）；空 = 跟预设（tela 默认 12）',
    shiftA: '音频 sigma 偏移（shift_audio）；空 = 跟预设（默认 3）。音频 sigma 由视频 sigma 按这两个数换算',
    refSize: '参考图读入大小：""（匹配成片面积，默认）或 "max"（短边最多 2048，不放大）。单张图只给文本编码器看：update_asset 的 props.promptOnly',
    audioWin: '人物替换「原片声音只锁一段」：{on: true/false, s: 开始秒, e: 结束秒 或 ""=结尾}，只在 audio=forced 时有效，不能和 latent 二采同用',
    up: '放大：{mode: ""|"latent"|"pixel", file: latent 放大模型（latent_upscale_models/xxx.safetensors，空=第一个）, scale: 1-4（默认 1.5）, lmode: "split" 分段续采|"refine" 整片重采|"up" 只放大, s1: 一采步数, s2: 二采步数, denoise: 0.2-0.9（refine 用）, pixel: "relayvsr"|"relayvsr-x4"|"seedvr2"|"seedvr2-7b"|"seedvr2-7b-sharp", detail: 0-1（RelayVSR 细节）, interval: ""|1-120（RelayVSR 关键帧间隔，空=15）, cfix: "lab"|"wavelet"|"adain"|"off"（SeedVR2 颜色校正）, tile: 0|512|768|1024（SeedVR2 分块解码，0=自动）, chain: true/false（mode=latent 时二采完自动再用 pixel 超分一次）}',
    cn: 'ControlNet：{on, file: model_patches/xxx.safetensors（空=第一个）, strength: 0-2, start: 0-1, end: 0-1, src: "edges"（人物替换用参考视频的边缘）|"file"（用 control 素材格里的图/视频）}；不能和分窗口、局部重绘同用',
    dials: 'dial 风格引导：[{file: dials/xxx.safetensors, strength: -2~2, hold: true/false}]',
  };
  const EXTRA = ['inp', 'refmods', 'faceBlur', 'autoFix', 'pika', 'plora', 'showNeg'];

  function slotInfo(t, sl) {
    const m = slotMax(sl);
    return { key: sl.key, label: sl.label, kind: sl.kind, also: sl.also || null, max: m === Infinity ? null : m, multi: slotMulti(sl), optional: !!sl.optional,
      available: m > 0 && (!sl.show || !!sl.show(ST[t])), tip: sl.tip || '' };
  }
  function assetsOf(t) {
    const s = ST[t], out = {};
    for (const k in s.assets) out[k] = s.assets[k].map((x, i) => ({ index: i, path: x.path, name: x.name, kind: x.kind, duration: x.meta && x.meta.duration, width: x.meta && x.meta.width, height: x.meta && x.meta.height, trim: x.trim || null, mp: x.mp || null, win: x.win || null, promptOnly: !!x.promptOnly }));
    return out;
  }
  function mdInfo() {
    if (!MDM) return null;
    const plans = planShotMd(MDM.md);
    return { name: MDM.name, current: MDM.cur, merge: !!MDM.merge, aspect: MDM.md.aspect || null, errors: MDM.md.errors, skipped: MDM.md.skipped,
      blocks: MDM.md.blocks.map((b, i) => ({ index: i, n: b.n, start: b.start, end: b.end, seconds: plans[i] && +plans[i].len.toFixed(2), frames: plans[i] && plans[i].frames, on: !!MDM.on[i], problem: (plans[i] && plans[i].bad) || null, prompt: i === MDM.cur && tab === 'ref' ? ST.ref.prompt : b.prompt })) };
  }
  function derived(t) {
    return withTab(t, () => {
      const T = TABS[t], s = ST[t], frames = T.image ? null : refFrames();
      const win = T.window && s.winOn && frames ? winPlan(frames, +s.winFrames, +s.winOverlap || 0, guideOf() ? 0 : s.sec) : null;
      return { checkpoint: ckptOf(t), preset: presetOf(t).id, size: currentSize(t).size || null, frames, seconds: T.image ? null : s.sec,
        single_pass_max_frames: singleMaxF(), windows: win && win.length > 1 ? win.map((w, i) => ({ window: i + 1, from: +w.a.toFixed(2), to: +w.b.toFixed(2) })) : null };
    });
  }

  A.describe = () => ({
    current_tab: tab, engine_new: isNew(), fps: FPS, sides: SIDES, samplers: SAMPLERS_NEW.map(x => x[0]).filter(v => v !== 'res_2s' || cap('res2s')), lora_modes: LMODE,
    engine_caps: STATUS.tela && STATUS.tela.caps || {}, latent_upscalers: (CFG.latent_upscalers || []).map(x => x.file), controlnets: (CFG.controlnets || []).map(x => x.file), dials: (CFG.dials || []).map(x => x.file), pixel_upscalers: CFG.upscalers || {},
    window_presets: WIN_PRESETS.map(([f, n]) => ({ frames: f, overlap: WIN_OV, name: n, seconds: +(f / FPS).toFixed(2), usable: f <= singleMaxF() })),
    fields: FIELDS,
    tabs: TAB_IDS.map(t => { const T = TABS[t]; return { id: t, name: T.name, short: T.short, image: !!T.image, window: !!T.window,
      audio_options: T.audio ? T.audio.map(([v, n]) => ({ value: v, label: n })) : null, ratio_auto: T.ratioAuto || null,
      slots: T.slots.map(sl => slotInfo(t, sl)),
      presets: T.presets.map(p => ({ id: p.id, name: p.name, desc: p.desc || '', sampler: p.sampler || null, steps: p.steps || null, cfg: p.cfg ?? null, pika: !!p.pika, loras: plain(p.loras || []) })) }; }),
  });

  A.get_state = ({ tab: t } = {}) => {
    t = tabOf(t);
    const s = ST[t], form = {};
    for (const k in s) if (k !== 'assets') form[k] = s[k];
    return { tab: t, current_tab: tab, form: plain(form), assets: assetsOf(t), derived: derived(t), storyboard_md: t === 'ref' ? mdInfo() : null };
  };

  A.switch_tab = ({ tab: t }) => { t = tabOf(t); switchTab(t); return { tab: t }; };

  const findPath = (list, v, what) => {
    if (!v) return '';
    const hit = list.find(x => x === v) || list.find(x => baseName(x) === v) || list.find(x => baseName(x).toLowerCase().includes(String(v).toLowerCase()));
    need(hit, `找不到${what}：${v}`); return hit;
  };
  A.set_form = ({ tab: t, params = {} }) => {
    t = tabOf(t);
    const s = ST[t], T = TABS[t], keys = new Set([...Object.keys(DEF(t)), ...EXTRA]), warn = [];
    keys.delete('assets'); keys.delete('frames');
    for (const [k, v] of Object.entries(params)) {
      if (!keys.has(k)) { warn.push(`不认识的参数 ${k}，已忽略`); continue; }
      if (k === 'preset') { need(T.presets.some(p => p.id === v), `「${T.name}」没有预设 ${v}`); s.preset = v; }
      else if (k === 'pika') setPika(!!v, t);
      else if (k === 'sec') { need(+v >= 1, 'sec 要是 1-60 的整数'); s.sec = clamp(Math.round(+v), 1, 60); s.frames = framesFor(s.sec); }
      else if (k === 'side') { need(SIDES.includes(+v), `side 只能是 ${SIDES.join(' / ')}`); s.side = +v; }
      else if (k === 'audio') { need(T.audio && T.audio.some(a => a[0] === v), `audio 只能是 ${(T.audio || []).map(a => a[0]).join(' / ') || '（这页没有声音）'}`); s.audio = v; }
      else if (k === 'ckpt') s.ckpt = findPath((CFG.checkpoints || []).map(c => c.path), v, '主模型');
      else if (k === 'loras') { need(Array.isArray(v), 'loras 要是数组'); s.loras = v.map(l => ({ file: findPath(allLoras().map(x => x.file), l.file, 'LoRA'), strength: l.strength == null ? 1 : +l.strength, mode: l.mode || '' })); }
      else if (k === 'refmods') { need(Array.isArray(v), 'refmods 要是数组'); s.refmods = v.map(r => ({ name: r.name, strength: r.strength == null ? 1 : +r.strength, copies: clamp(+r.copies || 1, 1, 4) })); }
      else if (k === 'inp') Object.assign(inpOf(s), v || {});
      else if (k === 'sampler') { need(!v || SAMPLERS_NEW.some(x => x[0] === v), `没有采样器 ${v}`); s.sampler = v || ''; }
      else if (k === 'steps' || k === 'cfg') s[k] = v === '' || v == null ? '' : +v;
      else if (k === 'winFrames' || k === 'winOverlap') s[k] = +v;
      else if (k === 'up' || k === 'cn' || k === 'audioWin') { need(v && typeof v === 'object', `${k} 要是对象`); Object.assign(s[k], v);
        if (k === 'up') { need(['', 'latent', 'pixel'].includes(s.up.mode), 'up.mode 只能是 "" / latent / pixel'); need(['split', 'refine', 'up'].includes(s.up.lmode), 'up.lmode 只能是 split / refine / up'); if (v.file) s.up.file = findPath((CFG.latent_upscalers || []).map(x => x.file), v.file, 'latent 放大模型'); }
        if (k === 'cn' && v.file) s.cn.file = findPath((CFG.controlnets || []).map(x => x.file), v.file, 'ControlNet 模型'); }
      else if (k === 'dials') { need(Array.isArray(v), 'dials 要是数组'); s.dials = v.map(d => ({ file: findPath((CFG.dials || []).map(x => x.file), d.file, 'dial'), strength: d.strength == null ? 1 : +d.strength, hold: !!d.hold })); }
      else if (k === 'refSize') { need(['', 'max'].includes(v || ''), 'refSize 只能是 "" 或 "max"'); s.refSize = v || ''; }
      else if (k === 'shiftV' || k === 'shiftA') s[k] = v === '' || v == null ? '' : +v;
      else if (k === 'faceBlur') { need(['', 'auto', '1', '2', '3', '4', '5'].includes(String(v ?? '')), 'faceBlur 只能是 "" / auto / 1-5'); s.faceBlur = String(v ?? ''); }
      else s[k] = v;
    }
    save(); if (t === tab) rerender();
    say(`改了「${T.short || T.name}」的参数`);
    return { warnings: warn, ...A.get_state({ tab: t }) };
  };

  A.add_asset = ({ tab: t, slot, item, index = null, props = {} }) => {
    t = tabOf(t);
    const sl = TABS[t].slots.find(x => x.key === slot);
    need(sl, `「${TABS[t].name}」没有素材格 ${slot}（可选 ${TABS[t].slots.map(x => x.key).join(', ')}）`);
    need(slotMax(sl) > 0, `${sl.label}在当前引擎下用不了`);
    need(item && item.path, '缺少素材');
    need(item.kind === sl.kind || item.kind === sl.also, `${sl.label}只能放${{ image: '图片', video: '视频', audio: '音频' }[sl.kind]}，这个是 ${item.kind}`);
    const n0 = ST[t].assets[slot].length;
    addItem(t, slot, item, index);
    const list = ST[t].assets[slot];
    need(list.length > n0 || index !== null || !slotMulti(sl), `${sl.label}放满了（最多 ${slotMax(sl)} 个）`);
    const at = index !== null && slotMulti(sl) ? Math.min(index, list.length - 1) : slotMulti(sl) ? list.length - 1 : 0;
    if (props && Object.keys(props).length) A.update_asset({ tab: t, slot, index: at, props, quiet: true });
    save(); if (t === tab) rerender();
    say(`把 ${item.name || baseName(item.path)} 放进「${sl.label}」`);
    return { index: at, assets: assetsOf(t)[slot] };
  };
  A.remove_asset = ({ tab: t, slot, index = null }) => {
    t = tabOf(t);
    const list = ST[t].assets[slot]; need(list, `没有素材格 ${slot}`);
    if (index === null || index === undefined) list.splice(0, list.length);
    else { need(index >= 0 && index < list.length, `${slot} 里没有第 ${index} 个`); list.splice(index, 1); }
    save(); if (t === tab) rerender();
    return { assets: assetsOf(t)[slot] };
  };
  A.update_asset = ({ tab: t, slot, index = 0, props = {}, quiet }) => {
    t = tabOf(t);
    const list = ST[t].assets[slot]; need(list && list[index], `${slot} 里没有第 ${index} 个`);
    const x = list[index];
    if (props.trim) { const d = (x.meta && x.meta.duration) || 0; const s0 = clamp(+props.trim.start || +props.trim.s || 0, 0, d), e0 = clamp(+(props.trim.end ?? props.trim.e ?? d), 0, d); need(e0 > s0, 'trim 的结束要大于开始'); x.trim = { s: s0, e: e0 }; }
    if ('mp' in props) x.mp = props.mp || undefined;
    if ('win' in props) x.win = props.win || undefined;
    if ('promptOnly' in props) x.promptOnly = !!props.promptOnly;
    if (!quiet) { save(); if (t === tab) rerender(); }
    return { asset: assetsOf(t)[slot][index] };
  };

  A.load_md = ({ name, text }) => { need(text, 'md 内容是空的'); loadShotMd(name || 'storyboard.md', text, null); need(MDM, '没读出分镜块'); return mdInfo(); };
  A.md_set = ({ on, merge, current }) => {
    need(MDM, '现在没有读入分镜 md');
    if (Array.isArray(on)) MDM.md.blocks.forEach((b, i) => { MDM.on[i] = on.includes(b.n) || on.includes(String(b.n)); });
    if (merge != null) MDM.merge = !!merge;
    if (current != null) { const i = MDM.md.blocks.findIndex(b => String(b.n) === String(current)); need(i >= 0, `没有分镜 ${current}`); if (tab !== 'ref') switchTab('ref'); mdSelect(i); }
    renderMdStrip(); return mdInfo();
  };
  A.md_exit = () => { if (MDM) mdExit(); return { ok: true }; };

  // 拼任务（和点「生成」一样），再看分窗口的提示词段数对不对
  function build(t) {
    show(t);
    if (MDM && t === 'ref') {
      mdKeep();
      const rows = planShotMd(MDM.md).filter((p, i) => MDM.on[i] && !p.bad);
      need(rows.length, '分镜 md 里没有能跑的块');
      const cid = Math.random().toString(16).slice(2, 10) + Date.now().toString(16);
      return { jobs: mdJobs(rows, cid), cid };
    }
    return { jobs: buildJobs(), cid: null };
  }
  function winCheck(jobs) {
    const isV = p => /\.(mp4|mov|mkv|webm|avi|m4v)(:|$)/i.test(p), bad = [];
    jobs.forEach((j, i) => {
      const r = j.request || {};
      if (!(+r.window_frames > 0 && +r.frames > +r.window_frames) || r.canvas || (r.refs || []).some(isV)) return;
      const w = winPlan(+r.frames, +r.window_frames, +r.window_overlap || 0, j.cut), p = r.prompt || '';
      const n = p.includes('||') ? p.split('||').length : 1;
      if (n !== w.length) bad.push({ job: i, label: j.chain ? `分镜 ${j.chain.n}` : '', windows: w.map((x, k) => ({ window: k + 1, from: +x.a.toFixed(2), to: +x.b.toFixed(2) })), segments: n, has_shots: n === 1 && hasShots(p) });
    });
    return bad;
  }
  const brief = j => plain({ tab: j.tab, request: j.request, profile: j.profile, trim: j.trim, cut: j.cut, expand: j.expand, inpaint: j.inpaint, refmods: j.refmods, blur: j.blur, autofix: j.autofix, chain: j.chain });

  A.preview = ({ tab: t } = {}) => {
    t = tabOf(t);
    const { jobs } = build(t);
    return { jobs: jobs.map(brief), window_mismatch: winCheck(jobs) };
  };

  A.generate = async ({ tab: t, on_window_mismatch = 'abort' } = {}) => {
    t = tabOf(t);
    const { jobs, cid } = build(t), bad = winCheck(jobs);
    if (bad.length) {
      if (on_window_mismatch === 'abort')
        throw new Error('分窗口的提示词段数和窗口数对不上：' + JSON.stringify(bad) + '。用 || 按窗口分段（get_window_template 有写法），或 on_window_mismatch="split" 按 [Shot n] 自动拆，或 "ignore" 照样生成（每个窗口会从头重演）');
      if (on_window_mismatch === 'split') {
        for (const b of bad) {
          const r = jobs[b.job].request;
          const sp = b.has_shots ? splitByShots(r.prompt, +r.frames, +r.window_frames, +r.window_overlap || 0) : null;
          need(sp, `${b.label || '这条'}提示词里没有 [Shot n]，没法自动拆`);
          r.prompt = sp;
        }
        if (!cid && jobs.length === 1) { S().prompt = jobs[0].request.prompt; save(); renderComposer(); }
      }
    }
    const bck = (CFG.checkpoints || []).find(c => c.path === ckptOf());
    need(!(bck && bck.bad), `tela 读不了这个主模型：${shortName(bck ? bck.name : '')}，换一个带 pruned 的`);
    const ids = [], errors = [];
    for (const j of jobs) { const r = await api('/api/jobs', j); if (r.ok) ids.push(r.id); else errors.push(r.error); }
    if (cid && ids.length) { MDM.cid = cid; MDM.sig = ''; renderMdStrip(); }
    poll();
    say(ids.length ? `提交了 ${ids.length} 个生成任务` : '提交失败');
    need(ids.length, errors.join('；') || '没有提交成功');
    return { job_ids: ids, errors, jobs: jobs.map(brief) };
  };

  A.get_window_template = ({ tab: t } = {}) => {
    t = tabOf(t);
    return withTab(t, () => { const s = ST[t]; return { template: winTemplate(refFrames(), +s.winFrames, +s.winOverlap || 0, TABS[t].image ? 0 : s.sec), window_on: !!s.winOn }; });
  };
  A.split_by_shots = ({ tab: t } = {}) => {
    t = tabOf(t);
    return withTab(t, () => {
      const s = ST[t]; need(s.winOn, '先打开长视频分窗口（set_form winOn: true）');
      const sp = splitByShots(s.prompt, refFrames(), +s.winFrames, +s.winOverlap || 0);
      need(sp, '拆不了：提示词里没有 [Shot n]、已经用了 ||，或者只有一个窗口');
      s.prompt = sp; save(); if (t === tab) renderComposer();
      return { prompt: sp, segments: sp.split('||').length };
    });
  };
  A.show_history = ({ id }) => { const h = hItem(id); need(h, '历史里没有这一条'); sel[h.tab] = id; save(); if (h.tab !== tab) switchTab(h.tab); else renderStage(); return { tab: h.tab }; };
  A.refresh = async () => {
    const x = await api('/api/settings'); if (x && x.settings) SETTINGS = x.settings;
    await refreshModels(true); await loadHist(); rerender(); return { ok: true };
  };

  async function loop() {
    for (;;) {
      let r;
      try { r = await (await fetch('/api/agent/next')).json(); } catch (e) { await new Promise(z => setTimeout(z, 3000)); continue; }
      const c = r && r.cmd; if (!c) continue;
      let out;
      try { const f = A[c.action]; need(f, '界面不认识这个操作：' + c.action); out = { ok: true, data: await f(c.args || {}) }; }
      catch (e) { out = { ok: false, error: (e && e.message) || String(e) }; }
      try { await fetch('/api/agent/result', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: c.id, ...out }) }); } catch (e) { }
    }
  }
  window.H3Agent = A;
  setTimeout(loop, 1500);
})();
