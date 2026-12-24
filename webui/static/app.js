/* WangYi AI Studio 前端。四个标签页共用一套组件，按 TABS 配置生成。 */
'use strict';

// ================================================================== 基础工具
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fileUrl = (p, dl) => p ? '/file?path=' + encodeURIComponent(p) + (dl ? '&dl=1' : '') : '';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mmss = s => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const secs = s => (s || 0) < 60 ? (+(s || 0)).toFixed(1) + ' 秒' : mmss(s);
const deep = o => JSON.parse(JSON.stringify(o));
async function api(path, body) {
  const r = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
}

const P = {
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  frames: '<rect x="2" y="6" width="7" height="12" rx="1.5"/><rect x="15" y="6" width="7" height="12" rx="1.5"/><path d="M9.5 12h5M13 10l2 2-2 2"/>',
  speech: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  video: '<path d="m16 13 5.22 3.48a.5.5 0 0 0 .78-.42V7.94a.5.5 0 0 0-.78-.42L16 11"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  star: '<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  redo: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  sliders: '<path d="M20 7h-9M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
  terminal: '<path d="m4 17 6-6-6-6M12 19h8"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-14.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65M22 12.65l-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  play: '<path d="M6 3l14 9-14 9z"/>',
  pause: '<path d="M7 4v16M17 4v16"/>',
  vol: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9.5l5 5M22 9.5l-5 5"/>',
  max: '<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>',
  scissors: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
  chevD: '<path d="m6 9 6 6 6-6"/>',
  chevR: '<path d="m9 18 6-6-6-6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  dice: '<rect width="18" height="18" x="3" y="3" rx="3"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01" stroke-width="2.6"/>',
  lock: '<rect width="16" height="11" x="4" y="11" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  unlock: '<rect width="16" height="11" x="4" y="11" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.9-1"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  spark: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.29 1.29L3 12l5.8 1.9a2 2 0 0 1 1.29 1.29L12 21l1.9-5.8a2 2 0 0 1 1.29-1.29L21 12l-5.8-1.9a2 2 0 0 1-1.29-1.29Z"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  send: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  power: '<path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.77.04"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  cols: '<rect width="18" height="16" x="3" y="4" rx="2"/><path d="M12 4v16"/>',
  wipe: '<path d="M12 3v18"/><path d="M8 8l-4 4 4 4M16 8l4 4-4 4"/>',
  single: '<rect width="18" height="16" x="3" y="4" rx="2"/>',
  doc: '<path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z"/><path d="M9 13h6M9 17h3"/>',
  mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>',
  minus: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  frame: '<path d="M16 5h6M19 2v6"/><path d="M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/><circle cx="9" cy="9" r="2"/>',
  stop: '<rect width="14" height="14" x="5" y="5" rx="2"/>',
  cpu: '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>',
};
const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24">${P[n] || ''}</svg>`;
const WY_PACK_URL = 'https://fcnfvp8qowdj.feishu.cn/wiki/Rr4XwST66iMhtdkxv28cr5eyn2f?renamingWikiNode=true';
const WY_PACK_SLOT = `<div class="slot"><div class="slot-head"><span class="name">wangyi-ComfyUI超级整合包</span></div>
  <div class="drop" data-wylink="${WY_PACK_URL}" style="min-height:72px;flex-direction:row;gap:10px"><div class="big">${ic('zap')}</div><div><b>内置200多精品工作流</b><br><small><a class="wy-link" href="${WY_PACK_URL}" target="_blank" rel="noopener noreferrer">详情点击了解</a></small></div></div>
</div>`;

// ================================================================== 常量与页面配置
const FPS = 24;
const MAX_SEC = 600;                                                              // 时长上限 10 分钟（超过显存一次能生成的长度时分窗口生成）
const VALID = Array.from({ length: Math.ceil((MAX_SEC * FPS - 5) / 17) }, (_, k) => 17 * (k + 1) + 5);   // 22 … 14404
// H3 一次只能生成 17k+5 帧。选区多长成片就多长：帧数往上取一档，多出来的几帧由后端裁掉
const MAXF = VALID[VALID.length - 1];
// 一次（不分窗口）大约能生成多少帧：按设置里的「显存上限」，选自动时按显卡显存。
// tela 文档：开 Spark 单次最长约 651 帧（27 秒）；其他档位是估算。显存不够时 tela 自己也会自动分窗口
let GPU_MB = 0;
// 显存上限「自动」时留给桌面的量，和 server.py 的 vram_reserve_gb 一致：24 GB 以下留 1~2 GB，24 GB 及以上留 2 GB
function vramReserve(mb) { const n = Math.round(mb / 1024); return n >= 24 ? 2 : n <= 8 ? 1 : 1.5; }
function autoVramGb(mb) { return mb ? Math.max(3, Math.floor((mb - vramReserve(mb) * 1024) / 256) * 256 / 1024) : 0; }
function singleMaxF() {
  const b = (SETTINGS && SETTINGS.vram_budget) || 'auto';
  const v = b === 'auto' ? autoVramGb(GPU_MB) : b === 'unlimited' ? GPU_MB / 1024 : parseFloat(b) / (b.endsWith('mb') ? 1024 : 1);
  if (!v) return 362;
  return v >= 30 ? 651 : v >= 22 ? 481 : v >= 14 ? 362 : v >= 10 ? 243 : 141;
}
// tela 的窗口划分：步长按 17 帧取整（约等于 窗口 - 重叠），最后一个窗口贴着结尾放
function winList(frames, wf, wo) {
  if (!(wf > 0) || frames <= wf) return [[0, frames]];
  const st = Math.max(17, Math.round((wf - wo) / 17) * 17), out = [];
  for (let a = 0; a + wf < frames; a += st) out.push([a, a + wf]);
  out.push([frames - wf, frames]);
  return out;
}
function winWarnText() { return `超过当前显存一次能生成的长度（约 ${Math.floor(singleMaxF() / FPS)} 秒），建议打开「长视频分窗口」`; }
function tipWin() { const T = TABS[tab]; if (T.window && !S().winOn && refFrames() > singleMaxF()) toast(winWarnText(), 'info', 4500); }
// 分窗口的预设：窗口帧数（都要是 17k+5），重叠都用 tela 文档的 39 帧
const WIN_OV = 39, WIN_PRESETS = [[141, '标准'], [243, '中'], [362, '大'], [481, '特大']];
// 窗口大小滑杆：3–30 秒，一格 17 帧，帧数总是 17n+5（73 … 719）
const WIN_N0 = 4, WIN_N1 = 42;
const winLabel = s => `${s.winFrames} 帧<small>约 ${(s.winFrames / FPS).toFixed(1)} 秒 · 重叠 ${s.winOverlap} 帧</small>`;
const winWarn = s => +s.winFrames > singleMaxF() ? `<div class="hint warn">超过当前显存一次能生成的长度（约 ${Math.floor(singleMaxF() / FPS)} 秒），可能会失败或很慢。</div>` : '';
// 生成前检查：分窗口而且没有参考视频带节奏的，提示词要用 || 分成和窗口一样多的段；没分好就弹窗，点了确定才继续
// —— 按 [Shot n] 把提示词拆成每个窗口一段（用 || 连起来）
// 镜头时间认三种写法：[Shot 3] 3.00–4.50 秒（起止）、[Shot 3] At 00:04.200,（只写切点）、不写时间（平均分）
const SEC_NAMES = ['subject_definitions', 'summary', 'retention_analysis', 'detailed_description', 'overall_soundscape', 'non_diegetic_music'];
const SHOT_RE = /^[ \t]*\[Shot\s*(\d+)\]/gim;
const hasShots = p => /^[ \t]*\[Shot\s*\d+\]/im.test(p || '');
function shotsOf(desc, total) {
  const ms = [...desc.matchAll(SHOT_RE)];
  if (!ms.length) return { head: desc, shots: [] };
  const shots = ms.map((m, i) => {
    const body = desc.slice(m.index, i + 1 < ms.length ? ms[i + 1].index : desc.length), tag = m[0].length;
    const r = /(\d+(?:\.\d+)?)\s*(?:秒|s|sec)?\s*[–—\-~～至到]\s*(\d+(?:\.\d+)?)\s*(秒|s\b|sec\b|seconds?\b)/i.exec(body.slice(tag, tag + 120));
    const a = /\bAt\s+(?:(\d+):)?(\d+(?:\.\d+)?)\s*(?:s\b|秒)?\s*[,，]?\s*/i.exec(body.slice(tag, tag + 40));
    const sh = { n: +m[1], body, t0: null, t1: null, kind: 'none' };
    if (r && (!a || r.index < a.index)) Object.assign(sh, { t0: +r[1], t1: +r[2], kind: 'range', at: tag + r.index, len: r[0].length, unit: r[3] });
    else if (a) Object.assign(sh, { t0: +a[2] + 60 * (+a[1] || 0), kind: 'at', at: tag + a.index, len: a[0].length });
    return sh;
  });
  if (shots.every(x => x.t0 == null)) shots.forEach((x, i) => { x.t0 = total * i / shots.length; });
  if (shots[0].t0 == null) shots[0].t0 = 0;
  for (let i = 0; i < shots.length; i++) if (shots[i].t0 == null) {
    let j = i; while (j < shots.length && shots[j].t0 == null) j++;
    const a = shots[i - 1].t0, b = j < shots.length ? shots[j].t0 : total;
    for (let k = i; k < j; k++) shots[k].t0 = a + (b - a) * (k - i + 1) / (j - i + 1);
    i = j;
  }
  shots.forEach((x, i) => { if (x.t1 == null) x.t1 = i + 1 < shots.length ? shots[i + 1].t0 : Math.max(total, x.t0); });
  return { head: desc.slice(0, ms[0].index), shots };
}
// 实测出来的分窗规则：成片 = 窗口 1 整段 + 后面每个窗口在上一个窗口结束之后的部分。
// 每段里写的秒数模型不太认，它会把一段里列出的镜头全部按顺序演进自己新生成的那部分，
// 所以每段只写这个窗口新出现的镜头；第 2 段起开头一句「接着上一段原样延续」（对应带过来的重叠帧）
function winPlan(frames, wf, wo, cutSec) {
  const wins = winList(frames, wf, wo), end = cutSec ? Math.min(cutSec, frames / FPS) : frames / FPS;
  return wins.map((w, k) => ({ a: (k ? wins[k - 1][1] : 0) / FPS, b: Math.min(w[1], frames) / FPS })).map(x => ({ a: Math.min(x.a, end), b: Math.min(x.b, end) }));
}
function splitByShots(prompt, frames, wf, wo) {
  if (!prompt || prompt.includes('||')) return null;
  const wins = winList(frames, wf, wo); if (wins.length < 2) return null;
  const total = frames / FPS, W = wf / FPS, C = wo / FPS, f2 = x => x.toFixed(2);
  const mmss = x => `${String(Math.floor(x / 60)).padStart(2, '0')}:${(x % 60).toFixed(3).padStart(6, '0')}`;
  // 六段式按段名切开；没有段名就整段当画面描述
  const re = new RegExp(`^(${SEC_NAMES.join('|')})\\s*:\\s*$`, 'gm'), parts = []; let last = 0, name = null, m;
  while ((m = re.exec(prompt))) { if (m.index > last || name !== null) parts.push([name, prompt.slice(last, m.index)]); name = m[1]; last = m.index + m[0].length; }
  parts.push([name, prompt.slice(last)]);
  const di = parts.findIndex(x => x[0] === 'detailed_description');
  const { head, shots } = shotsOf(di >= 0 ? parts[di][1] : prompt, total);
  if (!shots.length) return null;
  // 每个镜头只放进一段：开始时间落在哪个窗口新生成的范围里就归哪段；台词跟着镜头走，自然只说一次
  const own = wins.map((w, k) => [(k ? wins[k - 1][1] : 0) / FPS, w[1] / FPS]);
  const segOf = t => { for (let k = own.length - 1; k > 0; k--) if (t >= own[k][0] - 0.05) return k; return 0; };
  const groups = own.map(() => []); shots.forEach(x => groups[segOf(x.t0)].push(x));
  const timed = (x, l0, l1) => x.kind === 'range' ? x.body.slice(0, x.at) + `${f2(l0)}–${f2(l1)} ${x.unit}` + x.body.slice(x.at + x.len)
    : x.kind === 'at' ? x.body.slice(0, x.at) + (l0 < 0.05 ? '' : `At ${mmss(l0)}, `) + x.body.slice(x.at + x.len) : x.body;
  return own.map(([a, b], k) => {
    const g = groups[k], keep = [];
    // 窗口里的时间：第 1 段照原样；后面的段把新镜头排在重叠帧之后，铺满到窗口结尾
    const a2 = k && g.length ? Math.max(a, g[0].t0) : a, b2 = g.length ? Math.min(b, g[g.length - 1].t1) : b;
    const map = t => k ? C + (Math.min(t, b2) - a2) * (W - C) / Math.max(0.01, b2 - a2) : Math.min(t, W);
    if (k) keep.push(`[Shot 0] ${shots[0].kind === 'range' ? `0.00–${f2(C)} ${shots[0].unit}，` : ''}接着上一段的画面原样延续，不加新动作，没有人说话。\n`);
    g.forEach((x, i) => keep.push(timed(x, map(x.t0), i === g.length - 1 ? W : map(x.t1)).trimEnd() + '\n'));
    if (!g.length) keep.push('[Shot +] 继续当前这个镜头，人物保持穿着、位置和情绪，动作自然延续，不切回前面的镜头，不说新的台词。\n');
    const only = g.length ? `这一段只演 ${g.map(x => 'Shot ' + x.n).join('、')}；别的镜头在其他段里，这里不要演，也不要重复前面演过的镜头和台词。` : '这一段不加新镜头，也不要重复前面演过的镜头和台词。';
    const desc = head + keep.join('');
    if (di < 0) return (only + '\n' + desc).trim();
    return parts.map(([n, c], i) => (n ? n + ':' : '') + (i === di ? desc : n === 'summary' ? c.replace(/\s*$/, '\n' + only + '\n\n') : c)).join('').trim();
  }).join('\n || \n');
}
// 分窗改写模板：带上这条视频的窗口时间和提示词，复制给别的 AI 改写
function winTemplate(frames, wf, wo, cutSec) {
  const pl = winPlan(frames, wf, wo, cutSec), n = pl.length, W = wf / FPS, C = wo / FPS, f2 = x => x.toFixed(2);
  const sec = pl[n - 1].b;
  const lines = pl.map((p, k) => `- 第 ${k + 1} 段：成片 ${f2(p.a)}–${f2(p.b)} 秒（${k ? '新内容' : '共'}约 ${(p.b - p.a).toFixed(1)} 秒）`).join('\n');
  return `请帮我把下面的视频提示词改写成「分窗口」格式。这是给 MiniMax H3 视频模型（tela 长视频分窗口）用的，请严格按下面的规则改写。

【这条视频怎么分】
成片共 ${+sec.toFixed(2)} 秒，分成 ${n} 个窗口，每个窗口单独读一段提示词：
${lines}

【改写规则】
1. 一共写 ${n} 段，段与段之间用单独一行的 || 隔开，段数必须正好是 ${n}。
2. 每段都是完整的六段式：subject_definitions、summary、retention_analysis、detailed_description、overall_soundscape、non_diegetic_music。人物和场景的定义每段都要写全（哪怕这一段里没出场），<Picture n>、<Subject n>、(S1)/(S2) 这些编号全片保持一致。
3. 把我的提示词里的镜头按成片时间分给各段：镜头开始的时间落在哪一段的范围里，就放进哪一段。每个镜头只放进一段。
4. 第 1 段照常写，镜头时间从 0.00 秒排到 ${f2(W)} 秒。
5. 从第 2 段起，detailed_description 的第一个镜头固定写成：
   [Shot 1] 0.00–${f2(C)} 秒，接着上一段的画面原样延续，不加新动作，没有人说话。
   后面只写这一段新出现的镜头，编号接着往下排，时间从 ${f2(C)} 秒排到 ${f2(W)} 秒。
6. 不要重写前面段里已经出现过的镜头、服装、动作或台词。模型会把一段里列出的镜头全部演一遍：写了旧镜头就会重播，旧台词会再说一遍。
7. 每句台词只在一段里出现。新内容不到 2 秒的那一段，只放一个镜头。
8. 每段的 summary 和 overall_soundscape 只写这一段里的画面和声音。
9. 只输出改写好的提示词本身，不要解释。

【格式示例】（只示意结构，省略号处按我的提示词填）
subject_definitions:
<Subject 1> 是……（人物 1 的定义，每段都写全）
<Subject 2> 是……（人物 2 的定义，这一段没出场也要写）
<Subject 3> 是……（场景的定义）

summary:
……（只写第 1 段里发生的事）

retention_analysis:
……

detailed_description:
……（画质、布光、景别这些全片通用的要求）
[Shot 1] 0.00–……秒，……
[Shot 2] ……–${f2(W)} 秒，……<Subject 1> (S1) 说：<d>[Chinese] ……</d>

overall_soundscape:
……（只写第 1 段里的声音）

non_diegetic_music:
N/A.
||
subject_definitions:
（和第 1 段一样，全部写全）

summary:
……（只写第 2 段里新发生的事）

retention_analysis:
……

detailed_description:
……（全片通用的要求，和第 1 段一样）
[Shot 1] 0.00–${f2(C)} 秒，接着上一段的画面原样延续，不加新动作，没有人说话。
[Shot 2] ${f2(C)}–……秒，……（这一段新出现的镜头）
[Shot 3] ……–${f2(W)} 秒，……

overall_soundscape:
……（只写第 2 段里的声音）

non_diegetic_music:
N/A.${n > 2 ? `
||
……（第 3${n > 3 ? `～${n}` : ''} 段和第 2 段的写法一样）` : ''}

【我的提示词】
我的提示词可能贴在这条消息的这里，也可能在下一条消息里单独发给你。
- 这里已经有提示词：直接按上面的规则改写。
- 这里还没有提示词：先只回复一句「规则收到，请发提示词」，不要自己编内容；等我发来提示词后，再按上面的规则改写。之后我再发别的提示词，也都按这套规则改。
`;
}
const TPLS = {};
async function copyTpl(t) {
  try { await navigator.clipboard.writeText(t); toast('改写模板已复制：粘贴到 AI 聊天窗口，提示词可以贴在模板最后一起发，也可以下一条再发；改好的结果贴回提示词框', 'info', 6500); }
  catch (e) { openText('分窗改写模板', t); }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-copytpl]'); if (!b) return;
  const k = b.dataset.copytpl, s = S();
  copyTpl(k === 'cur' ? winTemplate(refFrames(), +s.winFrames, +s.winOverlap || 0, TABS[tab].image ? 0 : s.sec) : TPLS[k] || '');
});
// 生成前检查：分窗口而且没有参考视频带节奏的，提示词要用 || 分成和窗口一样多的段；没分好就弹窗，点了才继续。
// 提示词里有 [Shot n] 的，可以一键按镜头时间拆好再生成。返回 false = 不生成
async function askWinSplit(jobs, name) {
  const isV = p => /\.(mp4|mov|mkv|webm|avi|m4v)(:|$)/i.test(p);
  const bad = [];
  for (const j of jobs) {
    const r = j.request || {};
    if (!(+r.window_frames > 0 && +r.frames > +r.window_frames) || r.canvas || (r.refs || []).some(isV)) continue;
    const w = winList(+r.frames, +r.window_frames, +r.window_overlap || 0), p = r.prompt || '';
    const n = p.includes('||') ? p.split('||').length : 1;
    if (n !== w.length) bad.push({ j, w, n, shots: n === 1 && hasShots(p) ? [...p.matchAll(SHOT_RE)].length : 0 });
  }
  if (!bad.length) return true;
  const single = bad.length === 1 && !bad[0].j.chain, canSplit = bad.some(b => b.shots);
  const ov = ((+bad[0].j.request.window_overlap || 0) / FPS).toFixed(1);
  const state = b => b.n > 1 ? `写了 <b>${b.n} 段</b>，和窗口数对不上` : '<b>没有用 || 分段</b>';
  bad.forEach((b, i) => { const r = b.j.request; TPLS['w' + i] = winTemplate(+r.frames, +r.window_frames, +r.window_overlap || 0, b.j.cut); });
  const rows = bad.map((b, i) => `<div class="ws-row">${single ? '' : `<div class="ws-h"><b class="ws-n">${esc(name(b.j))}</b><span>${b.w.length} 个窗口 · ${state(b)}</span><span class="grow"></span><button class="gbtn ws-cp" data-copytpl="w${i}">${ic('doc', 's')}复制这块的模板</button></div>`}
    <div class="ws-wins">${winPlan(+b.j.request.frames, +b.j.request.window_frames, +b.j.request.window_overlap || 0, b.j.cut).map(({ a, b: c }, i) => `<i title="窗口 ${i + 1} 在成片里占 ${a.toFixed(2)}–${c.toFixed(2)} 秒">窗口 ${i + 1}<em>${a.toFixed(1)}–${c.toFixed(1)} 秒</em></i>`).join('')}</div></div>`).join('');
  const html = `<div class="ws">
    <p class="ws-lead">${single ? `这条视频会分成 <b>${bad[0].w.length} 个窗口</b>，提示词${state(bad[0])}。` : `下面 ${bad.length} 块会分窗口，提示词没有按窗口分段。`}</p>
    ${rows}
    <p class="ws-why"><b class="warn">不分段的后果：</b>tela 每个窗口只读一段提示词。没分段时每个窗口都拿到整段，<b>会从头再演一遍，看起来像在循环</b>。</p>
    <p class="ws-how"><b>怎么写：</b>用 <code>||</code> 分成和窗口一样多的段，每段一个完整的六段式。第 2 段起，开头一句「接着上一段的画面原样延续」（约 ${ov} 秒），后面<b>只写这个窗口新出现的镜头</b>。前面演过的镜头和台词不要再写，写了会重播。</p>
    <div class="ws-tpl"><div class="t"><b>${ic('spark', 's')}让 AI 帮你改</b><span>复制改写模板（已经带上这条视频的窗口时间），粘贴到 ChatGPT、Claude、DeepSeek 这类 AI 聊天窗口，提示词可以贴在模板最后一起发，也可以下一条再发，把改好的结果贴回提示词框。</span></div>${single ? `<button class="gbtn ws-cp big" data-copytpl="w0">${ic('doc', 's')}复制模板</button>` : ''}</div>
    ${canSplit ? `<p class="ws-shot">${single ? `提示词里有 <b>${bad[0].shots} 个 [Shot n]</b>` : '有的块里写了 <b>[Shot n]</b>'}，也可以<b>按镜头时间自动分好</b>：每个镜头只放进一个窗口，台词只说一次。</p>` : ''}
  </div>`;
  const ans = await askBox('提示词要按窗口分段', { html, cls: 'ws-box', ok: '照样生成', cancel: '回去改', extra: canSplit ? '按 Shot 分割并生成' : '' });
  if (ans !== 'extra') return ans === true;
  let done = 0;
  for (const b of bad) {
    const r = b.j.request, sp = b.shots ? splitByShots(r.prompt, +r.frames, +r.window_frames, +r.window_overlap || 0) : null;
    if (sp) { r.prompt = sp; done++; }
  }
  if (single && done && !bad[0].j.chain) { S().prompt = bad[0].j.request.prompt; save(); renderComposer(); }
  toast(`已按 Shot 分成每个窗口一段${single ? '，提示词框里是分好的内容' : `（${done} 块）`}`, 'info', 4500);
  return true;
}
// 选的是整秒；H3 只能生成 17k+5 帧，实际按向上取整的帧数生成，按实际长度出片，不裁切
const durLabel = sec => `<small title="H3 的帧数有固定规律：按 ${framesFor(sec)} 帧（${(framesFor(sec) / FPS).toFixed(2)} 秒）生成，成片按实际长度输出，不裁切">生成 ${framesFor(sec)} 帧</small>`;                                   // 超过 15 秒（362 帧）自动打开长视频分窗口
const framesFor = sec => VALID.find(v => v >= sec * FPS - 0.5) || MAXF;
const trimFrames = v => { const { s, e } = trimOf(v); return framesFor(e - s); };
const cutLen = v => { const { s, e } = trimOf(v); return Math.min(e - s, MAXF / FPS); };
const lenLabel = len => `<b>${Math.min(len, MAXF / FPS).toFixed(1)} 秒</b> · ${Math.round(Math.min(len, MAXF / FPS) * FPS)} 帧`;
const K6 = '1.0,0.972973,0.923077,0.8,0.571429,0.333333,0.0';   // tela 默认预设里给 pika flex 配的 6 步
const PIKA_FILE = 'pika_h3_flex_ref2va_v1_bf16.safetensors';
const KREMAKE = '1.0,0.990476,0.965243,0.923077,0.8,0.631579,0.0';
// 这几个采样器要记前几步的结果，分窗口时只能一段接一段（pin）
const MULTISTEP = ['res_multistep', 'dpmpp_2m', 'dpmpp_2m_sde', 'er_sde', 'dpmpp_3m_sde'];
const SAMPLERS_NEW = [['euler', 'euler'], ['lcm', 'lcm'], ['piflow', 'piflow'], ['euler_ancestral', 'euler_ancestral · 带随机'], ['res_2s', 'res_2s · 两段式，每步算两次'], ['res_multistep', 'res_multistep · 二阶'], ['dpmpp_2m', 'dpmpp_2m · 二阶'], ['dpmpp_2m_sde', 'dpmpp_2m_sde · 二阶带随机'], ['er_sde', 'er_sde · 细节和动感更强'], ['dpmpp_3m_sde', 'dpmpp_3m_sde · 三阶带随机']];
const K8 = '1.0,0.976744,0.947368,0.909091,0.857143,0.782609,0.666667,0.461538,0.0';
const K25 = '1.0,0.986,0.972,0.957,0.940,0.923,0.905,0.885,0.864,0.842,0.818,0.792,0.765,0.735,0.702,0.667,0.628,0.585,0.538,0.486,0.429,0.364,0.290,0.207,0.111,0.0';
const VRATIOS = [['9:16', 736, 1312], ['3:4', 832, 1120], ['1:1', 1024, 1024], ['4:3', 1120, 832], ['16:9', 1312, 736], ['21:9', 1728, 736]];
const IRATIOS = [['9:16', 9 / 16], ['3:4', 3 / 4], ['1:1', 1], ['4:3', 4 / 3], ['16:9', 16 / 9], ['21:9', 21 / 9]];
// 自定义宽高：都对齐到 32，限制在 256–4096
const snapWH = v => clamp(Math.round((+v || 0) / 32) * 32, 256, 4096);
const customWH = s => [snapWH(s.cw || 1280), snapWH(s.ch || 544)];
const SIDES = [480, 544, 640, 736, 864, 1088];   // 视频短边，都是 32 的倍数
const snap32 = v => Math.max(64, Math.round(v / 32) * 32);
const sideOf = (t = tab) => SIDES.includes(ST[t].side) ? ST[t].side : 736;
// 按短边和宽高比算出尺寸（长边取到 32 的倍数）
const sideSize = (side, ar) => ar >= 1 ? [snap32(side * ar), side] : [side, snap32(side / ar)];
// “跟随”时照着哪份素材的比例：人物替换看参考视频，首尾帧看首帧
function srcAspect(t = tab) {
  const a = ST[t].assets || {}, x = (a.video || [])[0] || (a.first || [])[0], m = x && x.meta;
  return m && m.width && m.height ? m.width / m.height : 0;
}
const ITIERS = [[2, '2MP'], [4, '4MP'], [8, '8MP'], [16, '16MP']];
const imgSize = (ratio, mp) => {
  const r = (IRATIOS.find(x => x[0] === ratio) || IRATIOS[1])[1];
  const w = Math.round(Math.sqrt(mp * 1e6 * r) / 32) * 32, h = Math.round(Math.sqrt(mp * 1e6 / r) / 32) * 32;
  return [w, h];
};
const TURBO_FL = { file: 'H3/minimax_h3_fl2v_turbo_8step_v1.0_768p_comfyui_bf16.safetensors', strength: 1 };
const TURBO_REF = { file: 'H3/minimax_h3_ref2v_turbo_8step_v1.1_768p_comfyui_bf16.safetensors', strength: 1 };

// ControlNet 的控制图 / 控制视频（深度、骨骼、边缘）。只在打开 ControlNet、又不是「用参考视频的边缘」时出现
const CTRL_SLOT = { key: 'control', label: 'ControlNet 控制素材', kind: 'image', also: 'video', single: true, plain: '控制', needNew: true, show: s => s.cn && s.cn.on && !(s.cn.src === 'edges' && tab === 'ref'), tip: '深度图、骨骼图或边缘线稿，图片或视频都行。会按成片尺寸居中裁切；视频比成片短时停在最后一帧' };
const cap = k => !!(STATUS.tela && STATUS.tela.caps && STATUS.tela.caps[k]);
// 任意步数的 sigma 表：和预设步数相同就用预设那张，否则按 shift 公式均匀生成（和 stepKnots 一样的规则）
function knotsForN(n, t = tab) {
  const base = knotsOf(t);
  if (base && base.split(',').length - 1 === n) return base;
  const sh = n <= 12 ? 6 : 3;
  return Array.from({ length: n + 1 }, (_, i) => { const x = 1 - i / n; return +(sh * x / (1 + (sh - 1) * x)).toFixed(6); }).map(v => v === 1 ? '1.0' : v === 0 ? '0.0' : String(v)).join(',');
}
const TABS = {
  ref: {
    name: '多参视频 / 动作迁移&人物替换', short: '人物替换', label: '多参视频/动作迁移&人物替换', icon: 'users',
    slots: [
      { key: 'pics', label: '人物图', kind: 'image', multi: true, tip: '按顺序对应 <Picture 1>、<Picture 2>…，可放全身图 + 脸部特写' },
      { key: 'video', label: '参考视频', kind: 'video', tip: '动作来源，对应 <Video 1>。可以只截其中一段' },
      { key: 'vids', label: '附加参考视频', kind: 'video', optional: true, multi: true, max: 3, needNew: true, fold: true, tip: '可选，最多 3 段，按顺序对应 <Video 2>、<Video 3>、<Video 4>。可以一段给动作、一段给场景和镜头；时长跟中间那段参考视频走' },
      { key: 'mask', label: '重绘遮罩', kind: 'image', also: 'video', single: true, plain: '遮罩', needNew: true, show: s => (s.inp || {}).mode === 'mask', tip: '白色的地方重画，黑色的地方保留，灰色是过渡。放一张黑白 PNG，或一段和参考视频一样长的黑白视频' },
      { key: 'audio', label: '音频参考', kind: 'audio', optional: true, multi: true, max: 3, tip: '可选，单独提供一段声音', tipMulti: '可选，最多 3 段。按顺序对应 <Audio 1>、<Audio 2>、<Audio 3>，可以给不同的人各配一个音色' },
      CTRL_SLOT,
    ],
    ckpt: /ref2va_pruned_int8/i, rec: /ref2va/i,
    presets: [
      { id: 'turbo8', name: '加速 LoRA', desc: '加一个加速 LoRA 少步数出片。默认 ref2v turbo 8 步；打开右上角的 pika 开关，就换成 pika flex LoRA 和它的 6 步 sigma。CFG 1，和 ComfyUI 原生工作流一样快；成片里的人被照抄成原片的人时，在「更多设置」里把 CFG 调到 1.5（采样时间约翻倍）。', sampler: 'euler', cfg: 1, knots: K8, loras: [TURBO_REF], pika: true },
      { id: 'default', name: 'tela 默认', desc: '不加预设 LoRA，步数和采样器由 tela 决定，CFG 1.5。', cfg: 1.5 },
      { id: 'std25', name: '标准 25 步', desc: 'Euler 25 步，不加速，CFG 1.5。质量稳，速度慢。', sampler: 'euler', cfg: 1.5, knots: K25 },
      { id: 'remake', name: 'Viggle Remake', tag: '新', needNew: true, desc: 'Viggle Remake 换人：参考视频当画布，人物图当角色表，6 步，CFG 1。主模型用 viggle_remake 专用的，或者用普通底模再在下面挂一个 viggle_remake 的 LoRA，两种都行。', sampler: 'euler', cfg: 1, knots: KREMAKE, opts: ['remake=on', 'keyframe-until=0.9'] },
    ],
    ratioAuto: '0.92mp', ratioAutoName: '跟随', audio: [['forced', '原片声音'], ['generate', '生成'], ['none', '无声']], window: true, durationWhenNoGuide: true,
    ph: '描述要做什么。例：把 <Video 1> 里的人换成 <Picture 1> 里的人，保留原视频的动作、表情、镜头运动和光线，真实画质。',
    templates: [
      ['人物替换 · 自动扩写', '把 <Video 1> 里的人换成 <Picture 1> 里的人，保留原视频的动作、表情、镜头运动和光线，真实画质，皮肤有自然纹理。'],
      ['人物替换 · 六段式手动填写', "subject_definitions:\n<Subject 1> 是 <Picture 1> 中的目标人物：脸、五官、［发型］、身材比例、［上衣］、［下装］和［配饰］全部按 <Picture 1>。\n<Subject 2> 是 <Video 1> 中那个［原人物的一句外观］完整的身体动作和面部表演，由 <Subject 1> 完成。\n<Audio 1> 是 <Video 1> 的同步原声。\n\nsummary:\n[video editing + audio reuse] 把 <Video 1> 里［在哪、做什么］的［原人物］换成 <Subject 1>，动作和表情跟随原片，人物和画面一样是［一句环境色］，场景和镜头保留原片。\n\nretention_analysis:\n<Subject 1>: fully_preserved - 长相、脸型、发型、身材、服装和配饰全部来自 <Picture 1>，整体色调和受光融入 <Video 1>。\n<Video 1>: weak_reference - 场景、其他人物、道具、光线、色调、机位、景别、运镜和节奏。\n<Subject 2>: attribute_transfer - 原片的动作、姿势、表情、视线和嘴型由 <Subject 1> 完成。\n<Audio 1>: partially_copy - 原片的声音。\n\ndetailed_description:\n[Shot 1] 从这个镜头的第一帧起，<Video 1> 里［位置 + 外观］的那个人就是 <Subject 1>，从头到脚都是 <Picture 1> 里的样子。原人物的［发型、上衣、下装、配饰］，换成人物的［发型、上衣、下装、配饰］。人物手里拿的东西照原片。\n动作跟随原片：［一两句动作，按顺序］。表情、眉眼、眨眼、视线和嘴型逐刻跟随原片，嘴型配合 <Audio 1>，转头和换角度时保持 <Subject 1> 的脸型。头发和衣服随动作自然摆动。\n［环境色：画面整体是什么颜色，人物的皮肤、头发和每件衣服在这种光下是什么颜色］\n服装的款式和本来的颜色按 <Picture 1>，跟周围画面融成一体，像是在原片现场一起拍下来的。场景、光线、景别和运镜保留原片。真实画质，皮肤有自然纹理。\n\noverall_soundscape:\n<Audio 1> 的原声。\n\nnon_diegetic_music:\n<Audio 1> 里的配乐，保持原片的时间。"],
      ['动作迁移', '<Picture 1> 里的人在［场景］中，完整做出 <Video 1> 里的动作，镜头跟随人物，表情自然变化，真实画质。'],
      ['多图参考', '<Picture 1> 是人物全身，<Picture 2> 是脸部特写。把 <Video 1> 里的人换成这个人，五官以 <Picture 2> 为准，保留动作和光线。'],
    ],
    need: s => (s.assets.pics.length || s.assets.video.length) ? '' : '至少放一张人物图或一段参考视频',
  },
  fl: {
    name: '首尾帧生视频', short: '首尾帧', label: '首尾帧生视频', icon: 'frames',
    slots: [
      { key: 'first', label: '首帧', kind: 'image', single: true, optional: true, tip: '只给首帧 = 图生视频' },
      { key: 'last', label: '尾帧', kind: 'image', single: true, optional: true, tip: '首尾放同一张图 = 无缝循环' },
      CTRL_SLOT,
    ],
    ckpt: /fl2va_pruned_int8/i, rec: /fl2va/i,
    presets: [
      { id: 'turbo8', name: 'Turbo 8 步', desc: '官方推荐：fl2v turbo 8 步 LoRA，shift 6/3。', sampler: 'euler', cfg: 1, shift: '6/3', knots: K8, loras: [TURBO_FL] },
      { id: 'std25', name: '标准 25 步', desc: '不加 LoRA，Euler 25 步，最稳但慢约 3 倍。', sampler: 'euler', cfg: 1, shift: '6/3', knots: K25 },
      { id: 'default', name: 'tela 默认', desc: '不指定采样参数。' },
    ],
    ratioAuto: 'omit', ratioAutoName: '跟随', audio: [['generate', '生成声音'], ['none', '无声']], window: true, dialogue: true,
    ph: '描述首帧到尾帧之间发生什么。例：镜头缓慢推近，人物从看向窗外转为看向镜头，光线保持连贯。',
    templates: [
      ['平滑过渡', '镜头从首帧平稳过渡到尾帧，［动作描述］，光线和色调保持连贯，真实画质。'],
      ['无缝循环', '画面轻微运动后回到起始状态，［循环动作］，首尾完全衔接。'],
      ['图生视频', '［主体］在画面中［动作］，镜头［运镜］，环境声自然。'],
    ],
    need: s => (s.assets.first.length || s.assets.last.length) ? '' : '至少放一张首帧或尾帧',
  },
  t2v: {
    name: '文生视频', short: '文生视频', label: '文生视频', icon: 'speech',
    slots: [CTRL_SLOT],
    ckpt: /fl2va_pruned_int8/i, rec: /fl2va/i,
    presets: [
      { id: 'turbo8', name: 'Turbo 8 步', desc: '官方推荐：fl2v turbo 8 步 LoRA，shift 6/3。', sampler: 'euler', cfg: 1, shift: '6/3', knots: K8, loras: [TURBO_FL] },
      { id: 'std25', name: '标准 25 步', desc: '不加 LoRA，Euler 25 步。说话和口型更稳。', sampler: 'euler', cfg: 1, shift: '6/3', knots: K25 },
      { id: 'default', name: 'tela 默认', desc: '不指定采样参数。' },
    ],
    ratioAuto: null, audio: [['generate', '生成声音'], ['none', '无声']], window: true, dialogue: true,
    ph: '写画面、动作和声音。要说话，点下方“台词”把要说的话包起来。',
    templates: [
      ['对镜口播', '［人物描述］坐在［场景］里，面对镜头自然地说：<d>[Chinese] ［台词］</d>，表情随语气变化，室内环境声。'],
      ['空镜', '［场景描述］，［时间与光线］，镜头［运镜］，［环境声］。'],
      ['多段台词', '［人物］对镜头说：<d>[Chinese] ［第一句］</d> || 停顿后接着说：<d>[Chinese] ［第二句］</d>'],
    ],
    need: () => '',
  },
  img: {
    name: 'H3文生&图生图', short: '生图', label: 'H3文生&图生图', icon: 'image',
    slots: [
      { key: 'pics', label: '参考图', kind: 'image', multi: true, optional: true, tip: '对应 <Picture 1>…；不放就是纯文生图' },
      { key: 'canvas', label: '底图 · 局部重绘', kind: 'image', single: true, optional: true, plain: '底图', needNew: true, tip: '可选。放一张要改的图，只重画遮罩圈出来的地方，其余原样保留' },
      { key: 'mask', label: '重绘遮罩', kind: 'image', single: true, plain: '遮罩', needNew: true, show: s => (s.assets.canvas || []).length && (s.inp || {}).mode !== 'face', tip: '白色的地方重画，黑色的地方保留，灰色是过渡。放一张黑白 PNG' },
    ],
    ckpt: /image_pruned/i, rec: /h3[-_]image/i,
    presets: [
      { id: 'default', name: 'tela 默认', desc: 'H3-Image 主模型由 tela 自动选步数和采样器。' },
      { id: 'std25', name: '标准 25 步', desc: '用 Ref2VA 主模型出 4–8MP 图时的官方写法。', sampler: 'euler', cfg: 1, knots: K25 },
    ],
    image: true,
    ph: '描述画面。例：35mm 胶片质感，<Picture 1> 里的人坐在街边咖啡馆，午后自然光，浅景深。',
    templates: [
      ['人像', '［人物］，［服装］，［场景］，［光线］，50mm 镜头，浅景深，真实摄影质感。'],
      ['参考图人像', '<Picture 1> 里的人，［新场景］，［光线］，保持五官和发型不变，真实摄影质感。'],
      ['场景', '［场景］，［时间与天气］，［构图］，电影感调色，细节丰富。'],
    ],
    need: () => '',
  },
};
const TAB_IDS = Object.keys(TABS);

const DEF = tab => {
  const t = TABS[tab], assets = {};
  t.slots.forEach(s => assets[s.key] = []);
  return {
    assets, prompt: '', neg: '', showNeg: false, ckpt: '', preset: t.presets[0].id, loras: [],
    ratio: t.image ? '3:4' : (t.ratioAuto ? 'auto' : '16:9'), tier: 4, side: 736, sec: 3, frames: 73,
    seed: 42, seedLock: false, audio: t.audio ? t.audio[0][0] : null, count: 1,
    winOn: false, winFrames: 141, winOverlap: 39, sampler: '', steps: '', cfg: '', autoFill: true,
    shiftV: '', shiftA: '', refSize: '', dials: [], audioWin: { on: false, s: 0, e: '' },
    up: { mode: '', file: '', scale: 1.5, lmode: 'split', s1: '', s2: 1, split: '', denoise: 0.55, pixel: 'relayvsr', detail: '', chain: false, interval: '', cfix: 'lab', tile: 0 },
    cn: { on: false, file: '', strength: 1, start: 0, end: 1, src: 'edges' },
    ...(t.presets[0].pika ? { pika: true, plora: { [t.presets[0].id + ':0']: PIKA_FILE } } : {}),   // 默认预设带 pika 开关的，开关默认开
  };
};

// ================================================================== 状态
let CFG = { checkpoints: [], loras: [] };
let SETTINGS = {};
// 在 Studio 窗口（WebView2）里时可以和启动器说话：界面缩放由启动器设置 ZoomFactor
const WV = window.chrome && window.chrome.webview;
let UIZ_NOW = 1;
function sendUiZoom() { if (WV) try { WV.postMessage({ ui_zoom: String((SETTINGS && SETTINGS.ui_zoom) || 'auto') }); } catch (e) { } }
if (WV) WV.addEventListener('message', e => {
  const d = e.data || {};
  if (typeof d.ui_zoom_now === 'number') { UIZ_NOW = d.ui_zoom_now; const el = $('#s_zoomV'), r = $('#s_zoom'); if (el && r) el.textContent = zoomText(+r.value); }
});
let CLOUD = false;   // 云端模式（Linux 容器）：没有「打开文件夹」，成片用「下载」
let ST = {};
let tab = TAB_IDS.includes(localStorage.getItem('h3tela_tab')) ? localStorage.getItem('h3tela_tab') : 'ref';
let STATUS = { tela: { state: 'stopped' }, gpu: {}, current: null, queue: [] };
let HIST = [];
let sel = {};                         // 每页当前预览的历史 id
let view = { ref: 'side', fl: 'result' };
let filter = 'all';
let UPLOADING = {};                   // `${tab}:${slot}` -> [{name,pct}]
let lastCur = null;

// 存档、历史记录里的老参数补齐成当前版本的样子：新加的素材格（额外视频、遮罩、底图…）没有就补空的
function fillState(t, src) {
  const s = Object.assign(DEF(t), src || {});
  s.assets = Object.assign(DEF(t).assets, s.assets || {});
  for (const k in s.assets) if (!Array.isArray(s.assets[k])) s.assets[k] = [];
  if (s.preset === 'pika6') { s.preset = 'turbo8'; (s.plora = s.plora || {})['turbo8:0'] = PIKA_FILE; }
  // 以前是按文件名猜是不是 pika，现在是开关：老的存档里已经换成 pika 的，开关算开着
  if (s.pika === undefined) s.pika = /pika_h3_flex/i.test((s.plora || {})['turbo8:0'] || '');
  // 时长按整秒选：老存档只有帧数，换算成最接近的秒数；帧数总是由秒数向上取到 H3 能接受的 17k+5
  if (src && src.sec == null && src.frames) s.sec = Math.round(src.frames / FPS);
  s.sec = clamp(Math.round(+s.sec || 3), 1, MAX_SEC);
  s.frames = framesFor(s.sec);
  const d = DEF(t); for (const k of ['up', 'cn', 'audioWin']) s[k] = Object.assign(d[k], s[k] || {});
  if (!Array.isArray(s.dials)) s.dials = [];
  return s;
}
function loadState() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('h3tela_v2') || '{}'); } catch (e) { }
  for (const t of TAB_IDS) ST[t] = fillState(t, saved[t]);
  // 人物替换页的默认采样改成「加速 LoRA + pika」：老存档只改这一次，之后用户自己选的照旧记着
  if (!localStorage.getItem('h3tela_def_pika')) { localStorage.setItem('h3tela_def_pika', '1'); if (ST.ref && saved.ref) setPika(true, 'ref'); }
  try { sel = JSON.parse(localStorage.getItem('h3tela_sel') || '{}'); } catch (e) { }
}
let _sv;
function save() { clearTimeout(_sv); _sv = setTimeout(() => { localStorage.setItem('h3tela_v2', JSON.stringify(ST)); localStorage.setItem('h3tela_sel', JSON.stringify(sel)); }, 150); }
const S = () => ST[tab];

// ================================================================== 提示
// 预设要的 LoRA 不在模型目录里：弹窗写清缺哪个文件、放哪里、去哪里下
function loraMissErr(pr, want) {
  const e = new Error(`「${pr.name}」要用的 LoRA 不在模型目录里：${baseName(want)}`);
  const links = ((CFG.lora_links || {})[baseName(want)]) || true;
  e.box = ['缺少加速 LoRA', `「${pr.name}」要用 ${baseName(want)}，模型目录的 loras 文件夹里没有。`,
    `下载后放进模型目录的 loras 文件夹（子文件夹也行）：${CFG.models_dir || 'models'}。放好后直接点「生成」。不想下载的话，在「更多设置 → 采样」里换成「tela 默认」或「标准 25 步」，用不到这个文件。`, links];
  return e;
}
const jobErr = (e, ms = 2800) => e && e.box ? modelBox(...e.box) : toast((e && e.message) || String(e), 'err', ms);
// 默认预设（用户没自己选过）要的 LoRA 不在：先退回「tela 默认」，提示一句；文件放进来以后自动换回去
function presetFallback() {
  const back = [];
  for (const t of TAB_IDS) {
    const s = ST[t], T = TABS[t]; if (!s || !T || !T.presets) continue;
    const def = T.presets[0], miss = presetLoras(t).some(l => !l.file);
    if (!s.presetUser && s.preset === def.id && (def.loras || []).length && miss && T.presets.some(p => p.id === 'default')) {
      s.preset = 'default'; s.steps = ''; s.presetAuto = true; back.push(T.short || T.name);
    } else if (s.presetAuto && s.preset === 'default') {
      const was = s.preset; s.preset = def.id;
      if (presetLoras(t).some(l => !l.file)) s.preset = was; else { s.presetAuto = false; s.steps = ''; }
    }
  }
  if (back.length) { save(); toast(`模型目录里没有加速 LoRA，${back.join('、')}的采样预设先用「tela 默认」。放进 loras 文件夹后会自动换回加速预设`, 'info', 7000); }
}

function toast(msg, type = 'ok', ms = 2800) {
  const el = document.createElement('div');
  el.className = 'toast ' + type;
  el.innerHTML = ic(type === 'err' ? 'alert' : type === 'info' ? 'info' : 'check') + `<span>${esc(msg)}</span>`;
  $('#toasts').appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 220); }, ms);
}

// ================================================================== 模型与预设
function ckptOf(t = tab) {
  const s = ST[t];
  if (s.ckpt && CFG.checkpoints.some(c => c.path === s.ckpt)) return s.ckpt;
  const c = CFG.checkpoints.find(c => TABS[t].ckpt.test(c.name));
  return c ? c.path : (CFG.checkpoints[0] || {}).path || '';
}
const presetOf = (t = tab) => TABS[t].presets.find(p => p.id === ST[t].preset) || TABS[t].presets[0];
const baseName = p => (p || '').split(/[\\/]/).pop();
const allLoras = () => [...CFG.loras, ...(CFG.loras_more || [])];
const loraByName = f => { const a = allLoras(); return (a.find(l => l.file === f) || a.find(l => baseName(l.file) === baseName(f)) || {}).file; };
const LMODE = { '': '自动', fold: '融合', branch: '分支', ref: '仅参考' };
const presetLoras = (t = tab) => { const pr = presetOf(t), ov = ST[t].plora || {}, sv = ST[t].plstr || {}; return (pr.loras || []).map((l, i) => { const k = pr.id + ':' + i, f = ov[k]; return { ...l, file: (f && loraByName(f)) || loraByName(l.file) || '', want: l.file, picked: !!(f && loraByName(f)), def: l.strength, strength: sv[k] != null ? sv[k] : l.strength }; }); };
// sigma 表只看 pika 开关：开 = pika 的 6 步，关 = 预设自己的
function knotsOf(t = tab) {
  const pr = presetOf(t); if (!pr.knots) return '';
  return pr.pika && ST[t].pika ? K6 : pr.knots;
}
function setPika(on, t = tab) {
  const s = ST[t], pr = TABS[t].presets.find(p => p.pika); if (!pr) return;
  s.pika = !!on; s.plora = s.plora || {};
  if (on) s.plora[pr.id + ':0'] = PIKA_FILE; else delete s.plora[pr.id + ':0'];
  s.preset = pr.id; s.steps = '';
}
// 预设自己的步数（没有 knots 的“tela 默认”是 tela 自带的 6 步）
const autoSteps = (t = tab) => { const k = knotsOf(t); return k ? k.split(',').length - 1 : (presetOf(t).steps || 6); };
const stepsOf = (t = tab) => ST[t].steps !== '' && +ST[t].steps > 0 ? +ST[t].steps : autoSteps(t);
// 手动步数对应的 sigma 表：和预设步数相同就用预设那张；否则按 shift 公式均匀生成（12 步以内 shift 6，更多步 shift 3，和 8 步 / 25 步两张预设表一致）
function stepKnots(t = tab) {
  const base = knotsOf(t), st = ST[t];
  if (st.steps === '' || !(+st.steps > 0)) return base;
  const n = Math.round(+st.steps);
  if (base && base.split(',').length - 1 === n) return base;
  if (!base && n === 6) return '';
  const sh = n <= 12 ? 6 : 3;
  return Array.from({ length: n + 1 }, (_, i) => { const x = 1 - i / n; return +(sh * x / (1 + (sh - 1) * x)).toFixed(6); }).map(v => v === 1 ? '1.0' : v === 0 ? '0.0' : String(v)).join(',');
}
function profileOf(t = tab) {
  const pr = presetOf(t), ck = ckptOf(t), q4 = /int4|w4a8|w4a4|nvfp4/i.test(baseName(ck));
  const loras = [...presetLoras(t).map(l => ({ ...l, file: l.file || l.want })), ...ST[t].loras.filter(l => l.file)].map(l => {
    const o = { file: l.file, strength: +(+l.strength).toFixed(2) }, m = l.mode || (q4 ? 'branch' : '');
    if (m) o.mode = m;
    return o;
  });
  return { checkpoint: ck, loras };
}
const shortName = p => (p || '').split(/[\\/]/).pop().replace(/\.safetensors$/, '');

// ================================================================== 素材
// 一个素材槽最多放几个。音频参考要新版 tela 才能放多段，旧引擎只认一段
const isNew = () => !!(STATUS.tela && STATUS.tela.new);      // 0.5 以后的 tela
const slotMax = sl => (sl.needNew && !isNew()) ? 0 : !sl.multi ? 1 : sl.kind === 'audio' ? ((STATUS.tela && STATUS.tela.multi_audio) ? (sl.max || 1) : 1) : (sl.max || Infinity);
const slotMulti = sl => !!sl.multi && slotMax(sl) > 1;
function tokens(t = tab) {
  const s = ST[t], out = {};
  let pi = 0, vi = 0, ai = 0;
  for (const sl of TABS[t].slots) {
    out[sl.key] = s.assets[sl.key].map(x => sl.plain ? sl.plain : sl.key === 'first' ? '首帧' : sl.key === 'last' ? '尾帧'
      : x.kind === 'image' ? `Picture ${++pi}` : x.kind === 'video' ? `Video ${++vi}` : `Audio ${++ai}`);
  }
  return out;
}
const guideOf = (t = tab) => (ST[t].assets.video || [])[0];
function trimOf(v) {
  const d = (v && v.meta && v.meta.duration) || 0;
  const tr = v.trim || { s: 0, e: Math.min(d, 15) };
  return { s: clamp(tr.s, 0, d), e: clamp(tr.e, 0, d), d };
}
function refFrames() {
  const v = guideOf();
  if (tab === 'ref' && v) return trimFrames(v);
  return S().frames;
}

function renderAssets() {
  const t = TABS[tab], s = S(), box = $('#assets');
  const visSlots = t.slots.filter(sl => slotMax(sl) > 0 && (!sl.show || sl.show(S())));
  $('.app').classList.toggle('no-cast', !visSlots.length);
  $('#assetSub').textContent = '';
  if (!visSlots.length) {
    box.innerHTML = `<div class="nomedia">${ic('speech')}<br>文生视频不需要素材。<br>直接在下方写提示词；<br>要说话就点“台词”。</div>` + WY_PACK_SLOT;
    return;
  }
  const tk = tokens();
  box.innerHTML = t.slots.filter(sl => sl.key !== 'video' && slotMax(sl) > 0 && (!sl.show || sl.show(S()))).map(sl => {
    const items = s.assets[sl.key];
    const ups = UPLOADING[tab + ':' + sl.key] || [];
    const tkLabel = sl.kind === 'image' && !sl.single ? (items.length ? `&lt;${tk[sl.key][0]}&gt;${items.length > 1 ? '…' : ''}` : '&lt;Picture n&gt;')
      : sl.key === 'vids' ? '&lt;Video 2…&gt;' : sl.kind === 'video' ? '&lt;Video 1&gt;' : '';
    let body = '';
    if (sl.plain) {
      const x = items[0];
      body = x ? `<div class="alist" data-drop="${sl.key}"><div class="acard vref" title="${esc(x.name)}"><div class="ic pv">${x.kind === 'image' || x.poster ? `<img src="${fileUrl(x.poster || x.path)}" alt="">` : ic('video')}</div><div class="t"><b>${esc(x.name)}</b><span>${sl.plain}${x.kind === 'video' && x.meta && x.meta.duration ? ' · ' + secs(x.meta.duration) : ''}</span></div><button class="mini-x" data-rm="${sl.key}:0">${ic('x', 's')}</button></div></div>`
        : ups.length ? `<div class="drop" style="min-height:72px"><b>上传中 ${ups[0].pct}%</b></div>` : dropHtml(sl, true);
    } else if (sl.kind === 'image' && sl.multi) {
      if (!items.length && !ups.length) body = dropHtml(sl);
      else body = `<div class="thumbs" data-drop="${sl.key}">` + items.map((x, i) => `
          <div class="th ${x.promptOnly && sl.key === 'pics' && cap('refsz') ? 'po-on' : ''}" draggable="true" data-th="${sl.key}:${i}" data-ins="${esc(tk[sl.key][i])}" title="${esc(x.name)} · 点击插入标签 · 拖动调整顺序 · 把图片拖到这张上是替换">
            <img src="${fileUrl(x.poster || x.path)}" alt="" draggable="false"><span class="tk">${esc(tk[sl.key][i])}</span>
            ${sl.key === 'pics' && cap('refsz') ? `<button class="po" data-po="${i}" title="${x.promptOnly ? '现在只给文本编码器看（不当画面参考）。点一下恢复成正常参考图' : '仅提示：这张图只给文本编码器看懂内容，不当画面参考（不占显存、不会照搬它的画面）'}">仅提示</button>` : ''}
            <button class="rm" data-rm="${sl.key}:${i}">${ic('x', 's')}</button></div>`).join('')
        + ups.map(u => `<div class="th add">${u.pct}%</div>`).join('')
        + `<button class="th add" data-add="${sl.key}" title="添加">${ic('plus')}</button></div>`;
    } else if (sl.kind === 'image') {
      const x = items[0];
      body = x ? `<div class="vcard"><div class="pv" style="aspect-ratio:${x.meta && x.meta.width ? x.meta.width + '/' + x.meta.height : '16/10'};max-height:220px">
          <img src="${fileUrl(x.poster || x.path)}"><span class="tk">${sl.label}</span><button class="rm" data-rm="${sl.key}:0">${ic('x', 's')}</button></div>
          <div class="nm" style="padding-bottom:10px">${esc(x.name)}${x.meta && x.meta.width ? ` · ${x.meta.width}×${x.meta.height}` : ''}</div></div>`
        : ups.length ? `<div class="drop">${ups[0].pct}%</div>` : dropHtml(sl);
    } else if (sl.kind === 'video') {
      const max = slotMax(sl), shown = items.slice(0, max), room = max - shown.length - ups.length;
      body = !shown.length && !ups.length ? dropHtml(sl, true) : `<div class="alist" data-drop="${sl.key}">` + shown.map((x, i) => `
          <div class="acard vref" data-ins="${esc(tk[sl.key][i])}" title="${esc(x.name)} · 点击插入 &lt;${esc(tk[sl.key][i])}&gt;"><div class="ic pv">${x.poster ? `<img src="${fileUrl(x.poster)}" alt="">` : ic('video')}</div>
            <div class="t"><b>${esc(x.name)}</b><span><i class="atk">${esc(tk[sl.key][i])}</i>${x.meta && x.meta.duration ? secs(x.meta.duration) : '视频'}</span>
              <div class="vopt"><select class="mini-sel" data-vmp="${i}" title="这段视频读进来的大小。只借场景和镜头时用小的就够，更快更省显存">${[['', '原大小'], ['0.5mp', '0.5 MP'], ['0.23mp', '0.23 MP']].map(([v, n]) => `<option value="${v}" ${(x.mp || '') === v ? 'selected' : ''}>${n}</option>`).join('')}</select>${s.winOn ? `<input class="mini-inp" data-vwin="${i}" value="${esc(x.win || '')}" placeholder="所有窗口" title="只在这几个窗口里用它，从 0 数起。写法：0、0-2、0,2。留空 = 所有窗口都用">` : ''}</div></div>
            <button class="mini-x" data-rm="${sl.key}:${i}">${ic('x', 's')}</button></div>`).join('')
        + ups.map(u => `<div class="acard up"><div class="ic">${ic('video')}</div><div class="t"><b>上传中 ${u.pct}%</b></div></div>`).join('')
        + (room > 0 ? `<button class="aadd" data-add="${sl.key}" title="再加一段参考视频">${ic('plus', 's')}再加一段 · 还能放 ${room} 段</button>` : '') + '</div>';
    } else {
      const max = slotMax(sl), shown = items.slice(0, max), room = max - shown.length - ups.length;
      body = !shown.length && !ups.length ? dropHtml(sl, true) : `<div class="alist" data-drop="${sl.key}">` + shown.map((x, i) => `
          <div class="acard" data-ins="${esc(tk[sl.key][i])}" title="${esc(x.name)} · 点击插入 &lt;${esc(tk[sl.key][i])}&gt;"><div class="ic">${ic('music')}</div><div class="t"><b>${esc(x.name)}</b><span>${max > 1 ? `<i class="atk">${esc(tk[sl.key][i])}</i>` : ''}${x.meta && x.meta.duration ? secs(x.meta.duration) : '音频'}</span></div>
          <button class="mini-x" data-play="${esc(x.path)}" title="试听">${ic('play', 's')}</button><button class="mini-x" data-rm="${sl.key}:${i}">${ic('x', 's')}</button></div>`).join('')
        + ups.map(u => `<div class="acard up"><div class="ic">${ic('music')}</div><div class="t"><b>上传中 ${u.pct}%</b></div></div>`).join('')
        + (room > 0 ? `<button class="aadd" data-add="${sl.key}" title="再加一段音频参考">${ic('plus', 's')}再加一段 · 还能放 ${room} 段</button>` : '') + '</div>';
    }
    // 可折叠的素材格（附加参考视频）：默认收起，点标题展开；放了素材的一直展开
    const folded = sl.fold && !items.length && !ups.length && !FOLD_OPEN.has(tab + ':' + sl.key);
    return `<div class="slot ${sl.fold ? 'foldable' : ''} ${folded ? 'folded' : ''}"><div class="slot-head" ${sl.fold ? `data-fold="${sl.key}" title="${folded ? '点击展开' : '点击收起'}"` : ''}>${sl.fold ? `<span class="fold-ic">${ic('chevR', 's')}</span>` : ''}<span class="name">${sl.label}</span>${sl.optional ? '<span class="opt">可选</span>' : ''}
      <span class="grow"></span>${tkLabel && !folded ? `<span class="tokpill">${tkLabel}</span>` : ''}</div>${folded ? '' : body + (sl.tip && !(sl.kind === 'video' && items.length) ? `<div class="tip">${esc(slotMulti(sl) && sl.tipMulti || sl.tip)}</div>` : '')}</div>`;
  }).join('') + (tab === 'ref' ? `<div class="slot"><div class="slot-head"><span class="name">分镜 md</span><span class="opt">可选</span></div>
      ${MDM ? `<div class="acard mdcard" data-mdzone="1"><div class="ic">${ic('doc')}</div><div class="t"><b title="${esc(MDM.name)}">${esc(MDM.name)}</b><span>${MDM.md.blocks.length} 个分镜块${MDM.md.aspect ? ' · 画幅 ' + MDM.md.aspect : ''}</span></div>
          <button class="mini-x" data-mdre="1" title="重新读取：md 文件在外面改过之后点一下">${ic('redo', 's')}</button><button class="mini-x" data-mdpick="1" title="换一个 md 文件">${ic('folder', 's')}</button><button class="mini-x" data-mdout="1" title="退出分镜 md">${ic('x', 's')}</button></div>`
        : `<div class="drop" data-mdzone="1" data-mdpick="1" style="min-height:72px;flex-direction:row;gap:10px"><div class="big">${ic('doc')}</div><div><b>拖入或点击选择分镜 md</b><br><small>Easy H3 节点用的分镜文件</small></div></div>`}
      <div class="tip">可选。按 md 里每个分镜块的时间段和提示词逐块生成，点「生成」才开始。</div></div>` : '')
    + WY_PACK_SLOT;
  // 参考视频在中间上传：这里只负责把上传进度同步过去
  if (tab === 'ref') { const u = (UPLOADING['ref:video'] || [])[0], el = $('#gUp'); if (u && !el) renderStage(); else if (u && el) el.textContent = u.pct + '%'; }
  fitCast();
}
// 素材栏放不下时，一级一级把参考图缩小（一行 2 张 → 3 → 收起说明 → 4 → 5），还放不下才出滚动条
const CAST_FIT = [[2, 0], [3, 0], [3, 1], [4, 1], [5, 1]];
function fitCast() {
  const box = $('#assets'); if (!box) return;
  const top = box.scrollTop;
  for (const [c, tight] of CAST_FIT) {
    box.dataset.tc = c; box.classList.toggle('tight', !!tight);
    if (box.scrollHeight <= box.clientHeight + 1) break;
  }
  box.scrollTop = top;
}
let _fc; const fitCastSoon = () => { cancelAnimationFrame(_fc); _fc = requestAnimationFrame(fitCast); };
addEventListener('resize', fitCastSoon);
addEventListener('DOMContentLoaded', () => { try { new ResizeObserver(fitCastSoon).observe($('#assets')); } catch (e) { } });
// 中间的参考视频：没有就是一个上传区，有了就是播放器 + 下面的截取时间轴
function guidePane(x, sl, note) {
  const up = (UPLOADING['ref:video'] || [])[0];
  if (!x) return `<div class="pane gpane"><div class="pane-label"><i></i>参考视频</div>
    ${up ? `<div class="drop gdrop"><div class="big">${ic('video')}</div><div><b>上传中 <span id="gUp">${up.pct}%</span></b></div></div>`
      : `<div class="drop gdrop" data-drop="${sl.key}" data-add="${sl.key}"><div class="big">${ic('video')}</div>
        <div><b>拖入或点击上传参考视频</b><br><small>动作、镜头和声音都跟着它走，可以只截取其中一段 · <u data-lib="${sl.key}">从素材库选</u></small></div></div>`}</div>`;
  const m = x.meta || {}, { s, e, d } = trimOf(x), len = e - s, fr = framesFor(len, d - s), warn = fr > singleMaxF() && !S().winOn;
  return `<div class="pane gpane" data-drop="${sl.key}"><div class="pane-label"><i></i>参考视频 · ${s.toFixed(1)}–${e.toFixed(1)}s${note ? ` · <em>${note}</em>` : ''}</div>
    <div class="gbox">${playerHtml(fileUrl(x.path), `data-guide ${x.poster ? `poster="${fileUrl(x.poster)}"` : ''} muted`)}</div>
    <div class="gtrim trim">
      <div class="trim-top"><span class="gname" title="${esc(x.name)}">${ic('scissors', 's')}<b>${esc(x.name)}</b><i>${secs(d)}${m.width ? ` · ${m.width}×${m.height}` : ''}${m.fps ? ` · ${Math.round(m.fps)} fps` : ''}</i></span>
        <span class="num">${lenLabel(len, fr)}</span></div>
      <div class="track" id="track" data-d="${d}">
        ${x.strip ? `<div class="strip"><img src="${fileUrl(x.strip)}" style="width:100%;object-fit:fill"></div>` : ''}
        <div class="sel" style="left:${s / d * 100}%;width:${len / d * 100}%"></div>
        <div class="hd" data-h="s" style="left:${s / d * 100}%"></div><div class="hd" data-h="e" style="left:${e / d * 100}%"></div>
        <div class="ph" id="ph" style="left:${s / d * 100}%"></div>
        ${(x.cuts || []).map(c => `<i class="cutm" style="left:${c / d * 100}%"></i>`).join('')}
      </div>
      ${shotsRow(x, s, e, d)}
      <div class="trim-nums num">
        <label>开始<input type="number" step="0.1" min="0" data-tn="s" value="${s.toFixed(1)}"></label>
        <label>结束<input type="number" step="0.1" min="0" data-tn="e" value="${e.toFixed(1)}"></label>
        <button class="sq" data-tn-all="1" title="用整段">${ic('max', 's')}</button>
        <span class="grow"></span>
        <button class="xbtn ib ${x.cuts ? 'on' : ''}" data-cuts="1" title="找出这段视频里的硬切（换镜头）的位置，按镜头截取" ${CUTTING ? 'disabled' : ''}>${ic('scissors', 's')}<span>${CUTTING ? '找切镜中…' : x.cuts ? `切镜 ${x.cuts.length}` : '找切镜'}</span></button>
        <button class="xbtn ib" data-add="${sl.key}" title="换一段参考视频">${ic('redo', 's')}<span>更换</span></button><button class="xbtn ib" data-rm="${sl.key}:0" title="移除参考视频">${ic('trash', 's')}<span>移除</span></button>
      </div>
      ${warn ? `<div class="trim-note warn">${ic('alert', 's')}<span>${len > MAXF / FPS + 0.05 ? `一次最长 ${MAX_SEC} 秒，只会生成选区的前 ${MAX_SEC} 秒。` : ''}${winWarnText()}</span></div>` : ''}
    </div></div>`;
}
// 硬切检测：找到的切点把视频分成一个个镜头，点一个镜头就把截取范围设成它
let CUTTING = false;
function shotsOf(x, d) {
  const c = (x.cuts || []).filter(t => t > 0 && t < d), b = [0, ...c, d], out = [];
  for (let i = 0; i < b.length - 1; i++) if (b[i + 1] - b[i] >= 0.3) out.push([b[i], b[i + 1]]);
  return out;
}
function shotsRow(x, s, e, d) {
  if (!x.cuts) return '';
  if (!x.cuts.length) return `<div class="shots none">没找到硬切，整段是一个镜头</div>`;
  const near = (a, b) => Math.abs(a - b) < 0.06;
  return `<div class="shots">${shotsOf(x, d).map(([a, b], i) => {
    const on = near(a, s) && near(b, e), inside = a < e - 0.05 && b > s + 0.05;
    return `<button class="shot ${on ? 'on' : inside ? 'in' : ''}" data-shot="${a},${b}" title="镜头 ${i + 1}：${a.toFixed(2)}–${b.toFixed(2)} 秒，点一下只截这一镜">${i + 1}<i class="num">${(b - a).toFixed(1)}s</i></button>`;
  }).join('')}</div>${tab === 'ref' && shotSegs(x).length > 1 ? `<button class="shotrun" data-shotrun="1" title="在选区里按换镜头的位置切开，一段一段排队生成（每段只占一段的显存），全部跑完自动按顺序拼成一条。提示词、人物图和设置都用现在页面上的">${ic('scissors', 's')}按镜头分段生成 · ${shotSegs(x).length} 段</button>` : ''}`;
}
// 选区里按切点分段；不到 0.5 秒的碎段并进前一段（开头的并进后一段），免得生成一小截
function shotSegs(v) {
  const { s, e } = trimOf(v), b = [s, ...(v.cuts || []).filter(t => t > s + 0.05 && t < e - 0.05), e], out = [];
  for (let i = 0; i < b.length - 1; i++) {
    if (out.length && b[i + 1] - b[i] < 0.5) out[out.length - 1][1] = b[i + 1];
    else out.push([b[i], b[i + 1]]);
  }
  if (out.length > 1 && out[0][1] - out[0][0] < 0.5) { out[1][0] = out[0][0]; out.shift(); }
  return out;
}
async function runShots() {
  const v = guideOf(); if (!v || !v.cuts) return;
  const segs = shotSegs(v); if (segs.length < 2) return toast('选区里只有一个镜头，直接点「生成」就行', 'info');
  armSound();
  const keep = v.trim, cid = Math.random().toString(16).slice(2, 10) + Date.now().toString(16), jobs = [];
  try {
    segs.forEach(([a, z], k) => {
      v.trim = { s: a, e: z };                               // 每段按自己的范围截参考视频，其余照常
      const [j] = buildJobs();
      j.chain = { id: cid, index: k, total: segs.length, n: k + 1, merge: true, last: k === segs.length - 1, shots: true, keep: +(z - a).toFixed(3) };
      jobs.push(j);
    });
  } catch (e) { v.trim = keep; return jobErr(e, 5000); }
  v.trim = keep;
  const bck = (CFG.checkpoints || []).find(c => c.path === ckptOf());
  if (bck && bck.bad) return toast(`tela 读不了这个主模型：${shortName(bck.name)}。换一个带 pruned 的。`, 'err', 7000);
  const total = segs.reduce((n, [a, z]) => n + z - a, 0);
  if (!(await askBox(`按镜头分成 ${segs.length} 段生成`, { sub: `共 ${total.toFixed(1)} 秒，${segs.map(([a, z]) => (z - a).toFixed(1) + 's').join(' · ')}。每段单独生成，只占一段的显存；全部跑完自动按顺序拼成一条，放进历史。每段用同样的提示词、人物图和设置；镜头之间本来就是硬切，拼起来看不出接缝。`, ok: '开始', cancel: '不了' }))) return;
  if (!(await askWinSplit(jobs, j => `镜头 ${j.chain.n} `))) return;
  if (SETTINGS.notify && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
  let ok = 0; for (const j of jobs) if (await enqueue(j)) ok++;
  if (ok) toast(`按镜头分段：${ok} 段已加入队列，跑完后自动拼成一条`, 'info', 4200);
  poll();
}
async function findCuts(v) {
  if (CUTTING) return;
  CUTTING = true; renderStage();
  try {
    const r = await api('/api/cuts', { path: v.path });
    if (!r.ok) throw new Error(r.error || '没找出来');
    v.cuts = r.cuts; save();
    toast(r.cuts.length ? `找到 ${r.cuts.length} 个硬切，分成 ${r.cuts.length + 1} 个镜头。点下面的镜头只截那一镜` : '没找到硬切，整段是一个镜头', 'ok', 4200);
  } catch (e) { toast('找切镜失败：' + e.message, 'err'); }
  CUTTING = false; renderStage();
}
function dropHtml(sl, small) {
  const k = { image: ['image', '图片'], video: ['video', '视频'], audio: ['music', '音频'] }[sl.kind];
  return `<div class="drop" data-drop="${sl.key}" data-add="${sl.key}" ${small ? 'style="min-height:72px;flex-direction:row;gap:10px"' : ''}>
    <div class="big">${ic(k[0])}</div>
    <div><b>拖入或点击上传${k[1]}</b><br><small>${sl.kind === 'image' ? 'Ctrl+V 粘贴 · ' : ''}<u data-lib="${sl.key}">从素材库选</u></small></div></div>`;
}
function videoCard(x, sl) {
  const m = x.meta || {}, { s, e, d } = trimOf(x);
  const len = e - s, fr = framesFor(len, d - s);
  const warn = framesFor(len) > singleMaxF() && !S().winOn;
  return `<div class="vcard" data-drop="${sl.key}">
    <div class="pv" style="--bg:url('${fileUrl(x.poster)}')"><img src="${fileUrl(x.poster)}" alt=""><span class="tk">Video 1</span><button class="rm" data-rm="${sl.key}:0">${ic('x', 's')}</button></div>
    <div class="nm">${esc(x.name)}</div>
    <div class="meta num"><span><b>${secs(d)}</b></span>${m.width ? `<span>${m.width}×${m.height}</span>` : ''}${m.fps ? `<span>${Math.round(m.fps)} fps</span>` : ''}<span>${m.audio ? '有声' : '无声'}</span></div>
    <div class="trim">
      <div class="trim-top"><span>${ic('scissors', 's')} 截取片段</span><span class="num"><b>${len.toFixed(1)} 秒</b> · 生成 ${fr} 帧</span></div>
      <div class="track" id="track" data-d="${d}">
        ${x.strip ? `<div class="strip"><img src="${fileUrl(x.strip)}" style="width:100%;object-fit:fill"></div>` : ''}
        <div class="sel" style="left:${s / d * 100}%;width:${len / d * 100}%"></div>
        <div class="hd" data-h="s" style="left:${s / d * 100}%"></div><div class="hd" data-h="e" style="left:${e / d * 100}%"></div>
        <div class="ph" id="ph" style="left:${s / d * 100}%"></div>
      </div>
      <div class="trim-nums num">
        <label>开始<input type="number" step="0.1" min="0" data-tn="s" value="${s.toFixed(1)}"></label>
        <label>结束<input type="number" step="0.1" min="0" data-tn="e" value="${e.toFixed(1)}"></label>
        <button class="sq" data-tn-all="1" title="用整段" style="height:28px;width:28px;border-radius:8px">${ic('max', 's')}</button>
      </div>
      <div class="trim-note ${warn ? 'warn' : ''}">${warn ? ic('alert', 's') + `<span>${winWarnText()}</span>`
      : ic('info', 's') + `<span>只把选中的 ${len.toFixed(1)} 秒交给 tela，原视频不动</span>`}</div>
    </div></div>`;
}

function bindTrim() {
  const tr = $('#track'); if (!tr) return;
  const v = guideOf(), d = +tr.dataset.d;
  const setTrim = (s, e, commit) => {
    s = clamp(+(+s).toFixed(2), 0, d); e = clamp(+(+e).toFixed(2), 0, d);
    if (e - s < 0.5) { if (commit === 's') s = Math.max(0, e - 0.5); else e = Math.min(d, s + 0.5); }
    v.trim = { s, e };
    $('.sel', tr).style.left = s / d * 100 + '%'; $('.sel', tr).style.width = (e - s) / d * 100 + '%';
    $('[data-h=s]', tr).style.left = s / d * 100 + '%'; $('[data-h=e]', tr).style.left = e / d * 100 + '%';
    const len = e - s;
    $('.trim-top .num').innerHTML = lenLabel(len, framesFor(len, d - s));
    $$('[data-tn]').forEach(i => { if (document.activeElement !== i) i.value = (i.dataset.tn === 's' ? s : e).toFixed(1); });
    save();
  };
  const tOf = ev => { const r = tr.getBoundingClientRect(); return clamp((ev.clientX - r.left) / r.width, 0, 1) * d; };
  tr.addEventListener('pointerdown', ev => {
    const h = ev.target.closest('.hd'), { s, e } = trimOf(v), t0 = tOf(ev);
    let mode = h ? h.dataset.h : (t0 > s && t0 < e && ev.target.closest('.sel') ? 'move' : 'seek');
    if (mode === 'seek') { seekGuide(t0); return; }
    tr.setPointerCapture(ev.pointerId);
    const mv = e2 => {
      const t = tOf(e2);
      if (mode === 's') setTrim(Math.min(t, e - 0.5), e, 's');
      else if (mode === 'e') setTrim(s, Math.max(t, s + 0.5), 'e');
      else { const dt = t - t0, len = e - s; const ns = clamp(s + dt, 0, d - len); setTrim(ns, ns + len); }
    };
    const up = () => { tr.removeEventListener('pointermove', mv); tr.removeEventListener('pointerup', up); renderAssets(); renderInspector(); renderStage(); };
    tr.addEventListener('pointermove', mv); tr.addEventListener('pointerup', up);
  });
  $$('[data-tn]').forEach(inp => inp.addEventListener('change', () => {
    const { s, e } = trimOf(v);
    if (inp.dataset.tn === 's') setTrim(+inp.value, e, 's'); else setTrim(s, +inp.value, 'e');
    renderAssets(); renderInspector(); renderStage();
  }));
  const all = $('[data-tn-all]'); if (all) all.onclick = () => { setTrim(0, d); renderAssets(); renderInspector(); renderStage(); };
  const cb = $('[data-cuts]'); if (cb) cb.onclick = () => findCuts(v);
  const sr = $('[data-shotrun]'); if (sr) sr.onclick = () => runShots();
  $$('[data-shot]').forEach(b => b.onclick = () => { const [a, z] = b.dataset.shot.split(',').map(Number); setTrim(a, z); renderAssets(); renderInspector(); renderStage(); });
}
function seekGuide(t) {
  const vid = $('#stage video[data-guide]'); if (vid) { vid.currentTime = t; vid.play().catch(() => { }); }
}

const ACCEPT = { image: 'image/*', video: 'video/*', audio: 'audio/*' };
let pickTarget = null;
const FOLD_OPEN = new Set(JSON.parse(localStorage.getItem('h3tela_fold') || '[]'));
document.addEventListener('click', e => {
  const h = e.target.closest('[data-fold]'); if (!h || e.target.closest('.tokpill')) return;
  const k = tab + ':' + h.dataset.fold;
  if (!FOLD_OPEN.delete(k)) FOLD_OPEN.add(k);
  localStorage.setItem('h3tela_fold', JSON.stringify([...FOLD_OPEN])); renderAssets();
});
function pick(slot) {
  const sl = TABS[tab].slots.find(x => x.key === slot); if (!sl) return;
  pickTarget = slot;
  const p = $('#picker'); p.accept = ACCEPT[sl.kind] + (sl.also ? ',' + ACCEPT[sl.also] : ''); p.multiple = slotMulti(sl); p.value = ''; p.click();
}
function upload(file, onpct) {
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open('POST', '/api/upload'); x.setRequestHeader('X-Filename', encodeURIComponent(file.name));
    x.upload.onprogress = e => e.lengthComputable && onpct(Math.round(e.loaded / e.total * 100));
    x.onload = () => { try { const r = JSON.parse(x.responseText); r.ok ? res(r) : rej(new Error(r.error)); } catch (e) { rej(e); } };
    x.onerror = () => rej(new Error('网络错误'));
    x.send(file);
  });
}
async function addFiles(slot, files, t = tab, at = null) {
  const sl = TABS[t].slots.find(x => x.key === slot); if (!sl) return;
  files = files.filter(f => {
    const k = (f.type || '').split('/')[0];
    if (k !== sl.kind && k !== sl.also) { toast(`${sl.label}只能放${{ image: '图片', video: '视频', audio: '音频' }[sl.kind]}：${f.name}`, 'err'); return false; }
    return true;
  });
  const key = t + ':' + slot;
  if (slotMax(sl) < 1) return;
  if (!slotMulti(sl)) files = files.slice(0, 1);
  else if (at === null && slotMax(sl) !== Infinity) {
    const room = Math.max(0, slotMax(sl) - ST[t].assets[slot].length - (UPLOADING[key] || []).length);
    if (files.length > room) { toast(`${sl.label}最多放 ${slotMax(sl)} 个${room ? `，只加前 ${room} 个` : ''}`, 'err'); files = files.slice(0, room); }
  }
  for (const f of files) {
    const u = { name: f.name, pct: 0 };
    (UPLOADING[key] = UPLOADING[key] || []).push(u);
    if (t === tab) renderAssets();
    try {
      const r = await upload(f, p => { u.pct = p; if (t === tab) { const n = $$('.th.add, .drop'); renderAssetsThrottled(); } });
      addItem(t, slot, r, at); at = null;   // 只有第一张是替换，同时拖进来的其余几张接在后面
      if (r.dup) toast(`素材库里已经有一样的「${r.name}」，直接用那一份，没有再存一遍`, 'info', 3600);
    } catch (e) { toast('上传失败：' + e.message, 'err'); }
    UPLOADING[key] = UPLOADING[key].filter(x => x !== u);
    if (t === tab) { renderAssets(); renderComposerBar(); renderStage(); renderInspector(); }
  }
}
let _ra; function renderAssetsThrottled() { if (_ra) return; _ra = setTimeout(() => { _ra = null; renderAssets(); }, 250); }
function addItem(t, slot, r, at = null) {
  const sl = TABS[t].slots.find(x => x.key === slot);
  const item = { path: r.path, name: r.name, kind: r.kind, meta: r.meta || {}, poster: r.poster, strip: r.strip };
  const list = ST[t].assets[slot];
  if (slotMulti(sl) && at !== null && at < list.length) list[at] = item;
  else if (slotMulti(sl)) { if (list.length >= slotMax(sl)) { toast(`${sl.label}最多放 ${slotMax(sl)} 个`, 'err'); return; } list.push(item); }
  else list.splice(0, list.length, item);
  save();
}

const isMdFile = f => f && /\.(md|markdown|txt)$/i.test(f.name || '');
async function dropShotMd(f, hp) {
  let handle = null; try { handle = hp ? await hp : null; } catch (e) {}
  try { loadShotMd(f.name, await f.text(), handle && handle.kind === 'file' ? { handle } : { file: f }); } catch (e) { toast('读取失败：' + e.message, 'err'); }
}
// 拖进来的文件的句柄要在 drop 事件里当场取（之后就取不到了）
const dropHandle = (e, f) => { try { const it = [...e.dataTransfer.items].find(i => i.kind === 'file' && i.getAsFile() && i.getAsFile().name === f.name); return it && it.getAsFileSystemHandle ? it.getAsFileSystemHandle() : null; } catch (x) { return null; } };
let _dragTh = null;
function bindAssets() {
  {
    const box = $('#assets'), zone = e => e.target.closest('[data-mdzone]');
    box.addEventListener('click', e => {
      if (e.target.closest('[data-mdout]')) { e.stopPropagation(); return mdExit(); }
      if (e.target.closest('[data-mdre]')) { e.stopPropagation(); return reloadShotMd(); }
      if (e.target.closest('[data-mdpick]')) { e.stopPropagation(); return pickShotMd(); }
    });
    box.addEventListener('dragover', e => { const z = zone(e); if (!z || _dragTh) return; e.preventDefault(); z.classList.add('over'); });
    box.addEventListener('dragleave', e => { const z = zone(e); if (z && !z.contains(e.relatedTarget)) z.classList.remove('over'); });
    box.addEventListener('drop', e => {
      const z = zone(e); if (!z) return;
      e.preventDefault(); z.classList.remove('over');
      const f = [...e.dataTransfer.files].find(isMdFile);
      if (f) dropShotMd(f, dropHandle(e, f)); else toast('这里只能放分镜 md 文件（.md / .txt）', 'err');
    });
  }
  for (const box of [$('#assets'), $('#stage')]) {
  box.addEventListener('click', e => {
    const ext = e.target.closest('[data-wylink]');
    if (ext) { e.preventDefault(); e.stopPropagation(); const u = ext.dataset.wylink;
      api('/api/open_url', { url: u }).then(x => { if (!x || !x.ok) window.open(u, '_blank', 'noopener,noreferrer'); }).catch(() => window.open(u, '_blank', 'noopener,noreferrer'));
      return; }
    const lib = e.target.closest('[data-lib]'); if (lib) { e.stopPropagation(); return openLib(lib.dataset.lib); }
    const po = e.target.closest('[data-po]');
    if (po) { e.stopPropagation(); const x = S().assets.pics[+po.dataset.po]; x.promptOnly = !x.promptOnly; save(); renderAssets(); return; }
    const rm = e.target.closest('[data-rm]');
    if (rm) { e.stopPropagation(); const [k, i] = rm.dataset.rm.split(':'); S().assets[k].splice(+i, 1); save(); renderAll(); return; }
    const pl = e.target.closest('[data-play]');
    if (pl) { e.stopPropagation(); const a = window._au || (window._au = new Audio()); if (a.src.endsWith(encodeURIComponent(pl.dataset.play)) && !a.paused) a.pause(); else { a.src = fileUrl(pl.dataset.play); a.play(); } return; }
    const add = e.target.closest('[data-add]'); if (add) return pick(add.dataset.add);
    const ins = e.target.closest('[data-ins]'); if (ins && !e.target.closest('select, input') && /^(Picture|Video|Audio)/.test(ins.dataset.ins)) insert(`<${ins.dataset.ins}>`);
  });
  box.addEventListener('change', e => {
    const el = e.target, L = S().assets.vids || [];
    if (el.dataset.vmp !== undefined && L[+el.dataset.vmp]) { L[+el.dataset.vmp].mp = el.value; save(); }
    if (el.dataset.vwin !== undefined && L[+el.dataset.vwin]) { const v = el.value.replace(/\s+/g, '').replace(/，/g, ','); const ok = v === '' || /^\d+(-\d+)?(,\d+(-\d+)?)*$/.test(v); if (!ok) toast('窗口写法：0、0-2、0,2', 'err'); L[+el.dataset.vwin].win = ok ? v : ''; el.value = L[+el.dataset.vwin].win; save(); }
  });
  // 缩略图：拖卡片改顺序；把文件拖到已有的图上是替换那一张，拖到 + 号（或空白处）是新增
  const clearOver = () => $$('.over, .swap', box).forEach(x => x.classList.remove('over', 'swap'));
  box.addEventListener('dragstart', e => {
    const th = e.target.closest('.th[data-th]'); if (!th) return;
    _dragTh = th.dataset.th; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', th.dataset.th);
    setTimeout(() => th.classList.add('dragging'), 0);
  });
  box.addEventListener('dragend', () => { _dragTh = null; clearOver(); $$('.th.dragging', box).forEach(x => x.classList.remove('dragging')); });
  box.addEventListener('dragover', e => {
    const d = e.target.closest('[data-drop]'); if (!d) return;
    e.preventDefault(); clearOver();
    const th = e.target.closest('.th[data-th]'), add = e.target.closest('.th.add');
    if (_dragTh) {
      if (th && th.dataset.th !== _dragTh) th.classList.add('swap');
      e.dataTransfer.dropEffect = 'move';
    } else (th || add || d).classList.add('over');
  });
  box.addEventListener('dragleave', e => { const d = e.target.closest('[data-drop]'); if (d && !d.contains(e.relatedTarget)) clearOver(); });
  box.addEventListener('drop', e => {
    const d = e.target.closest('[data-drop]'); if (!d) return;
    e.preventDefault(); clearOver();
    const th = e.target.closest('.th[data-th]');
    if (_dragTh) {
      const [k, from] = _dragTh.split(':'); _dragTh = null;
      if (!th || th.dataset.th.split(':')[0] !== k) return;
      // 压到另一张卡片的任何位置都算数：拖的这张挪到那张的位置上，其余的顺着让开
      const list = S().assets[k], to = +th.dataset.th.split(':')[1];
      if (to === +from) return;
      list.splice(to, 0, list.splice(+from, 1)[0]); save(); renderAll();
      return toast('顺序已调整，<Picture n> 的编号跟着新顺序走', 'info');
    }
    const files = [...e.dataTransfer.files]; if (!files.length) return;
    addFiles(d.dataset.drop, files, tab, th ? +th.dataset.th.split(':')[1] : null);
  });
  }
  $('#picker').addEventListener('change', e => pickTarget && addFiles(pickTarget, [...e.target.files]));
  document.addEventListener('paste', e => {
    if (e.target.closest('textarea, input')) return;
    const files = [...(e.clipboardData || {}).files || []].filter(f => f.type.startsWith('image/'));
    if (!files.length) return;
    const sl = TABS[tab].slots.find(x => x.kind === 'image' && (x.multi || !S().assets[x.key].length)) || TABS[tab].slots.find(x => x.kind === 'image');
    if (!sl) return toast('这一页不收图片', 'err');
    addFiles(sl.key, files.map((f, i) => new File([f], f.name && f.name !== 'image.png' ? f.name : `粘贴_${Date.now()}_${i}.png`, { type: f.type })));
  });
}

// ================================================================== 提示词
function insert(text) {
  const ta = $('#prompt'), a = ta.selectionStart ?? ta.value.length, b = ta.selectionEnd ?? a;
  const pre = ta.value.slice(0, a), pad = pre && !/\s$/.test(pre) && !/^[<]/.test(text) ? '' : '';
  ta.value = pre + pad + text + ta.value.slice(b);
  ta.focus(); ta.selectionStart = ta.selectionEnd = a + pad.length + text.length;
  S().prompt = ta.value; save(); autoGrow(); renderComposerBar();
}
function autoGrow() { const ta = $('#prompt'); const ph = +localStorage.getItem('h3tela_ph'); if (ph) { ta.style.maxHeight = 'none'; ta.style.height = ph + 'px'; paintPrompt(); return; } ta.style.maxHeight = ''; ta.style.height = 'auto'; ta.style.height = Math.min(220, Math.max(96, ta.scrollHeight)) + 'px'; paintPrompt(); }
// 提示词里的 <Picture n> <Video n> <d> 在底层镜像里着色，文字本身仍在 textarea 里编辑
function paintPrompt() {
  const ta = $('#prompt'), hl = $('#promptHl'); if (!hl) return;
  hl.innerHTML = esc(ta.value).replace(/&lt;(Picture|Video|Audio) ?\d+&gt;/g, m => `<mark>${m}</mark>`).replace(/&lt;\/?d&gt;/g, m => `<mark class="d">${m}</mark>`) + '\n';
  hl.scrollTop = ta.scrollTop;
}
const canFill = (s = S()) => tab === 'ref' && s.assets.pics.length && s.assets.video.length;
const oneLiner = (s = S()) => tab === 'ref' && !s.autoFill && s.assets.pics.length && s.assets.video.length && s.prompt.trim() && !/subject_definitions|detailed_description/.test(s.prompt);
function renderComposerBar() {
  const t = TABS[tab], s = S();
  const tk = Object.values(tokens()).flat().filter(x => /^(Picture|Video)/.test(x));
  const n = t.image ? s.count : 1;
  const ck = (CFG.checkpoints || []).find(c => c.path === ckptOf()), pr = presetOf();
  const g = tab === 'ref' && guideOf();
  const mdP = tab === 'ref' && MDM ? planShotMd(MDM.md)[MDM.cur] : null;          // 读了分镜 md：秒数显示当前这一块的
  const durS = mdP ? mdP.len : g ? cutLen(g) : s.sec;
  const ratio = s.ratio === 'auto' ? '跟随素材' : s.ratio === 'custom' ? customWH(s).join('×') : s.ratio;
  const pic = s.ratio === 'custom' ? `<b>${ratio}</b>${t.image ? (s.count > 1 ? `<i></i>${s.count} 张` : '') : (g && !mdP ? '' : `<i></i>${secs(durS)}`)}` : t.image ? `<b>${ratio}</b><i></i>${(ITIERS.find(x => x[0] === s.tier) || [0, ''])[1]}${s.count > 1 ? `<i></i>${s.count} 张` : ''}` : `<b>${ratio}</b><i></i>${sideOf()}p${g && !mdP ? '' : `<i></i>${secs(durS)}`}`;
  const au = t.audio ? (t.audio.find(x => x[0] === s.audio) || [])[1] : '';
  const extra = (t.window && s.winOn) || s.sampler || s.steps !== '' || s.cfg !== '';
  const pill = (k, icn, html, cls = '') => `<button class="pill ${cls} ${sheetKey === k ? 'on' : ''}" data-sheet="${k}">${ic(icn, 's')}<span>${html}</span></button>`;
  $('#compBar').innerHTML = `<div class="tools">` +
    tk.map(x => { const pi = tab === 'ref' && /^Picture (\d+)$/.exec(x), lk = pi && lookOf(+pi[1] - 1);
      return `<button class="tok ${pi ? (hasLook(lk) ? 'looked' : 'nolook') : ''}" data-ins="&lt;${x}&gt;" ${pi ? `data-look="${+pi[1] - 1}"` : ''} title="${pi ? (hasLook(lk) ? '已填：' + esc(lookLine(lk)) + ' · 点一下修改' : '点一下填写这张图的人物外貌或环境（类型、发型、发色、上衣、下装、配饰），会带进自动补齐的提示词里。不填容易照抄原片') : `在光标处插入 &lt;${x}&gt;`}">${ic(x.startsWith('V') ? 'video' : 'image', 's')}${x}${pi ? '<i class="lk"></i>' : ''}</button>`; }).join('') +
    (t.dialogue ? `<button class="tok plain" data-dlg="1">${ic('mic', 's')}台词</button>` : '') +
    `<button class="tok plain" data-tpl="1">${ic('doc', 's')}模板</button>` +
    `<button class="tok plain ${s.showNeg ? 'on' : ''}" data-neg="1">${ic('minus', 's')}反向</button>` +
    `<button class="tok plain" data-load="1" title="选一个以前生成的视频或图片（也可以直接拖到提示词框里），把当时的提示词、素材和全部参数读回来">${ic('folder', 's')}读取参数</button>` +
    (tab === 'ref' ? `<button class="tok plain fill ${s.autoFill ? 'on' : ''}" data-fill="1" title="打开后，提示词只写一句话就行（例如：把 <Video 1> 里的人物替换成 <Picture 1> 里的人物），生成时在后台按固定规则补齐成 H3 的六段式再发给 tela。已经写成六段式的不会再动。">${ic('spark', 's')}自动补齐提示词</button>` +
      (s.autoFill ? `<button class="tok plain" data-fillv="1" title="看看这句话补齐后实际发给 tela 的提示词">预览</button>` : '') : '') +
    `<span class="grow"></span>${oneLiner() ? `<button class="tok plain warn" data-tpl="1" title="tela 文档：Ref2VA 用一句话提示词时，经常原样照抄参考视频，少步数 LoRA 下更明显；它要的是六段式">${ic('alert', 's')}一句话提示词可能换不掉人，换不掉就用六段式</button>` : ''}<span class="cnt num">${s.prompt.length} 字</span></div>` +
    `<div class="deck">` +
    pill('model', 'cpu', `<b>${esc(ck ? shortName(ck.name).replace(/^minimax_h3_/, '') : '没有主模型')}</b><i></i>${esc(pr.name)}`, 'wide') +
    pill('pic', 'single', pic) +
    pill('gen', 'dice', `<b>${s.seedLock ? '种子 ' + s.seed : '随机种子'}</b>${au ? `<i></i>${au}` : ''}`) +
    pill('more', 'sliders', '更多设置' + (extra || inpMode() || (t.window && s.winOn) || (s.cn && s.cn.on && cap('cn') && !t.image) || upMode() ? '<u></u>' : '')) +
    `<span class="grow"></span><button class="gen" id="gen"><span class="g-ic">${ic('spark')}</span>生成${n > 1 ? ` × ${n}` : ''}<kbd>Ctrl ↵</kbd></button></div>`;
  $('#gen').onclick = submit;
  if (sheetKey) placeSheet();
}
// —— 参数浮层：参数检查器整块放在里面，按胶囊只露出对应的那一段
let sheetKey = null;
const SHEET_T = { model: '模型和采样', pic: '画面', gen: '种子和声音', more: '更多设置' };
function openSheet(key) {
  if (sheetKey === key) return closeSheet();
  const sh = $('#sheet'); sheetKey = key; sh.dataset.show = key; $('#sheetT').textContent = SHEET_T[key];
  sh.classList.remove('hidden'); sh.style.animation = 'none'; sh.offsetWidth; sh.style.animation = '';
  $$('#compBar [data-sheet]').forEach(b => b.classList.toggle('on', b.dataset.sheet === key));
  sheetBtn(); placeSheet();
  document.addEventListener('pointerdown', _sheetOut, true);
}
function placeSheet() {
  const a = $(`#compBar [data-sheet="${sheetKey}"]`), sh = $('#sheet'); if (!a) return;
  const r = a.getBoundingClientRect();
  sh.style.left = clamp(r.left, 12, innerWidth - sh.offsetWidth - 12) + 'px';
  sh.style.bottom = (innerHeight - r.top + 12) + 'px'; sh.style.maxHeight = (r.top - 28) + 'px';
}
function _sheetOut(e) { if (!e.target.closest('#sheet, #pop, #menu, [data-sheet]')) closeSheet(); }
function closeSheet() {
  if (!sheetKey) return; sheetKey = null; $('#sheet').classList.add('hidden');
  $$('#compBar [data-sheet]').forEach(b => b.classList.remove('on'));
  document.removeEventListener('pointerdown', _sheetOut, true);
}
// —— 人物图的外貌：点提示词框下面的 Picture 标签填写，生成时带进自动补齐的模板
const LOOK_F = [['who', '类型', '女人 / 男人 / 女孩 / 男孩 / 动物 / 机器人…'], ['hair', '发型', '例如：齐刘海短发、高马尾'], ['hairColor', '发色', '例如：浅棕色'],
  ['top', '上衣', '例如：米色针织开衫'], ['bottom', '下装', '例如：暗红格子百褶裙'], ['acc', '配饰', '例如：金色蝴蝶结、眼镜'], ['other', '其他', '鞋、袜子、体型、肤色等，可不填']];
// 每一项下面的快捷选项。multi 的项可以点多个，用顿号连起来；其余的点一下就是换成这个
const LOOK_OPT = {
  who: ['女人', '男人', '女孩', '男孩', '猫', '狗', '机器人'],
  hair: ['长直发', '长卷发', '短发', '波波头', '齐刘海', '高马尾', '双马尾', '丸子头', '寸头', '光头'],
  hairColor: ['黑色', '深棕色', '浅棕色', '金色', '银白色', '红色', '粉色', '蓝色'],
  top: ['白色T恤', '衬衫', '针织开衫', '毛衣', '卫衣', '西装外套', '夹克', '吊带', '连衣裙'],
  bottom: ['牛仔裤', '长裤', '短裤', '短裙', '百褶裙', '长裙', '西裤'],
  acc: ['眼镜', '墨镜', '帽子', '耳环', '项链', '发夹', '蝴蝶结', '围巾'],
  other: ['运动鞋', '高跟鞋', '靴子', '过膝袜', '丝袜', '白皙皮肤', '身材高挑'],
};
const LOOK_MULTI = { hair: 1, top: 1, acc: 1, other: 1, light: 1, mood: 1, envOther: 1 };
// —— 同一张卡片的第二页：环境。填了就把背景换成这里描述的样子；打开「背景用这张图」时，这张图当场景图
const ENV_F = [['place', '地点', '例如：医院病房、海边、咖啡馆'], ['time', '时间', '例如：黄昏'], ['weather', '天气', '例如：晴天'],
  ['light', '光线', '例如：柔和的窗光、暖色灯光'], ['mood', '氛围', '例如：温馨、安静'], ['envOther', '其他', '地面、墙面、主要物件、颜色等，可不填']];
Object.assign(LOOK_OPT, {
  place: ['卧室', '客厅', '办公室', '教室', '咖啡馆', '医院病房', '街道', '公园', '海边', '森林', '舞台', '摄影棚'],
  time: ['清晨', '白天', '黄昏', '夜晚'],
  weather: ['晴天', '阴天', '下雨', '下雪', '起雾'],
  light: ['自然光', '柔和的窗光', '暖色灯光', '冷色灯光', '霓虹灯', '逆光', '舞台灯光'],
  mood: ['温馨', '明亮清新', '安静', '热闹', '梦幻', '冷峻', '复古', '赛博朋克'],
  envOther: ['木地板', '白墙', '落地窗', '绿植', '雨后的湿地面'],
});
const lookParts = v => (v || '').split(/[、，,]\s*/).map(x => x.trim()).filter(Boolean);
const lookOf = (i, t = tab) => ((ST[t].assets.pics || [])[i] || {}).look || null;
const filled = (lk, F) => !!lk && F.some(([k]) => (lk[k] || '').trim());
const hasPerson = lk => filled(lk, LOOK_F), hasEnv = lk => filled(lk, ENV_F) || !!(lk && lk.scene);
const hasLook = lk => hasPerson(lk) || hasEnv(lk);
const lookLine = lk => [...LOOK_F, ...ENV_F].map(([k]) => (lk && lk[k] || '').trim()).filter(Boolean).concat(lk && lk.scene ? ['背景用这张图'] : []).join('，');
// 发给后台的只有填过的内容；page 是卡片停在哪一页，不用发
const looksOf = (t = tab) => t === 'ref' ? (ST[t].assets.pics || []).map(x => { if (!hasLook(x.look)) return null; const { page, ...o } = x.look; return o; }) : undefined;
function lookClose() { const el = $('#lookPop'); if (el) { el.remove(); removeEventListener('mousedown', lookOutside, true); removeEventListener('keydown', lookKey, true); renderComposerBar(); } }
function lookOutside(e) { if (!e.target.closest('#lookPop')) lookClose(); }
function lookKey(e) { if (e.key === 'Escape') { e.stopPropagation(); lookClose(); } }
function lookCard(anchor, i) {
  lookClose();
  const item = (S().assets.pics || [])[i]; if (!item) return;
  const lk = item.look = item.look || {}, tag = `<Picture ${i + 1}>`, name = tag.slice(1, -1);
  if (!lk.page) lk.page = !hasPerson(lk) && hasEnv(lk) ? 'env' : 'person';
  const el = document.createElement('div'); el.id = 'lookPop'; el.className = 'lookpop';
  document.body.appendChild(el);
  const r = anchor.getBoundingClientRect();
  const place = () => {
    const w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = clamp(r.left, 8, innerWidth - w - 8) + 'px';
    el.style.top = Math.max(8, r.top - h - 10 > 8 ? r.top - h - 10 : Math.min(r.bottom + 10, innerHeight - h - 8)) + 'px';
  };
  const F = () => lk.page === 'env' ? ENV_F : LOOK_F;
  // 选项高亮跟着输入框里的内容走
  const paint = () => {
    $$('.lk-chips button', el).forEach(b => b.classList.toggle('on', LOOK_MULTI[b.dataset.opt] ? lookParts(lk[b.dataset.opt]).includes(b.dataset.v) : (lk[b.dataset.opt] || '').trim() === b.dataset.v));
    $$('.lk-tabs button', el).forEach(b => b.classList.toggle('has', b.dataset.page === 'env' ? hasEnv(lk) : hasPerson(lk)));
  };
  const draw = (focus = true) => {
    const env = lk.page === 'env';
    el.innerHTML = `<div class="lk-h"><img src="${fileUrl(item.poster || item.path)}" alt=""><div><b>${esc(name)} 的${env ? '环境' : '外貌'}</b><span>${env
        ? '填了会带进自动补齐的提示词，把背景换成这里描述的样子。不填就保留参考视频原来的背景。'
        : '填了会带进自动补齐的提示词，告诉模型要换成什么样的人。想到什么填什么，不用全填。'}</span></div></div>
      <div class="lk-tabs" role="tablist"><button data-page="person" class="${env ? '' : 'on'}" role="tab">${ic('users', 's')}人物<i></i></button><button data-page="env" class="${env ? 'on' : ''}" role="tab">${ic('image', 's')}环境<i></i></button></div>
      ${env ? `<div class="lk-scene ${i ? '' : 'off'}"><div><b>背景用这张图</b><span>${i ? '打开后这张图当场景图：地点、布局和物件按它来，不再当作人物的另一个角度' : '第一张固定是人物图。在这里填的环境，会用文字描述新的背景'}</span></div><button class="toggle ${lk.scene && i ? 'on' : ''}" data-a="scene" ${i ? '' : 'disabled'}></button></div>` : ''}
      ${F().map(([k, lab, ph]) => `<label class="lk-f"><span>${lab}</span><input data-k="${k}" value="${esc(lk[k] || '')}" placeholder="${ph}" maxlength="80"></label><div class="lk-chips" data-for="${k}">${(LOOK_OPT[k] || []).map(w => `<button data-opt="${k}" data-v="${w}">${w}</button>`).join('')}</div>`).join('')}
      <div class="lk-foot"><button class="gbtn" data-a="ins">插入 ${esc(tag)}</button><span class="grow"></span><button class="gbtn" data-a="clear">清空这一页</button><button class="gbtn on" data-a="ok">完成</button></div>`;
    place(); paint();
    if (focus) ($$('input', el).find(x => !x.value) || $('input', el)).focus();
  };
  draw();
  // 第二张起：只填了环境、没填人物的图，自动当场景图（用户自己关掉过开关就不再自动开）
  const autoScene = k => { if (i && lk.scene === undefined && lk[k] && ENV_F.some(([x]) => x === k) && !hasPerson(lk)) { lk.scene = true; const t = $('[data-a="scene"]', el); if (t) t.classList.add('on'); } };
  el.addEventListener('input', e => { const k = e.target.dataset.k; if (k) { lk[k] = e.target.value; autoScene(k); save(); paint(); } });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset.k) { e.preventDefault(); const ins = $$('input', el), n = ins.indexOf(e.target); n < ins.length - 1 ? ins[n + 1].focus() : lookClose(); } });
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.page) { if (lk.page !== b.dataset.page) { lk.page = b.dataset.page; save(); draw(); } return; }
    if (b.dataset.opt) {
      const k = b.dataset.opt, v = b.dataset.v, inp = $(`input[data-k="${k}"]`, el);
      if (LOOK_MULTI[k]) { const ps = lookParts(lk[k]); ps.includes(v) ? ps.splice(ps.indexOf(v), 1) : ps.push(v); lk[k] = ps.join('、'); }
      else lk[k] = (lk[k] || '').trim() === v ? '' : v;
      inp.value = lk[k]; autoScene(k); save(); paint(); return inp.focus();
    }
    if (b.dataset.a === 'scene') { lk.scene = !lk.scene; b.classList.toggle('on', !!lk.scene); save(); return paint(); }
    if (b.dataset.a === 'clear') { F().forEach(([k]) => { delete lk[k]; }); if (lk.page === 'env') delete lk.scene; save(); return draw(); }
    if (b.dataset.a === 'ins') { lookClose(); return insert(tag); }
    if (b.dataset.a === 'ok') lookClose();
  });
  setTimeout(() => { addEventListener('mousedown', lookOutside, true); addEventListener('keydown', lookKey, true); }, 0);
}
// —— 输入 @ 引用已上传的素材：弹一个小列表，选中后把 @ 换成对应的标签
let _at = null;   // { start, kb, items }
function atItems() {
  const tk = tokens(), out = [];
  for (const sl of TABS[tab].slots) (S().assets[sl.key] || []).forEach((x, i) => {
    const t = tk[sl.key][i], tag = /^(Picture|Video|Audio)/.test(t) ? `<${t}>` : t;
    out.push({ tag, label: /^</.test(tag) ? tag.slice(1, -1) : tag, name: x.name || '', kind: x.kind, thumb: x.kind === 'audio' ? '' : (x.poster || (x.kind === 'image' ? x.path : '')), slot: sl.label });
  });
  return out;
}
function atClose() { _at = null; const el = $('#atPop'); if (el) el.remove(); }
// 光标在屏幕上的位置：借下面那层镜像，在光标处临时放一个标记量一下
function caretRect(pos) {
  const ta = $('#prompt'), hl = $('#promptHl');
  hl.innerHTML = esc(ta.value.slice(0, pos)) + '<span id="atMk">\u200b</span>' + esc(ta.value.slice(pos)) + String.fromCharCode(10);
  hl.scrollTop = ta.scrollTop;
  const r = $('#atMk').getBoundingClientRect(); paintPrompt(); return r;
}
function atUpdate() {
  const ta = $('#prompt'), pos = ta.selectionStart;
  if (pos !== ta.selectionEnd) return atClose();
  const m = /@([^\s@<>]{0,20})$/.exec(ta.value.slice(0, pos));
  if (!m) return atClose();
  const q = m[1].toLowerCase(), all = atItems();
  const items = all.filter(i => !q || (i.label + ' ' + i.name + ' ' + i.slot).toLowerCase().includes(q));
  if (all.length && !items.length) return atClose();          // 打的字对不上任何素材，就当普通的 @
  const start = pos - m[0].length;
  _at = { start, items, kb: _at && _at.start === start ? Math.min(_at.kb, Math.max(0, items.length - 1)) : 0 };
  let el = $('#atPop'); if (!el) { el = document.createElement('div'); el.id = 'atPop'; el.className = 'atpop'; document.body.appendChild(el);
    el.addEventListener('mousedown', e => { e.preventDefault(); const b = e.target.closest('[data-i]'); if (b) atPick(+b.dataset.i); }); }
  el.innerHTML = items.length ? `<div class="at-h">引用素材<span>↑↓ 选择 · Enter 确定 · Esc 关闭</span></div>` + items.map((it, i) => `<button class="at-it ${i === _at.kb ? 'kb' : ''}" data-i="${i}">
      ${it.thumb ? `<img src="${fileUrl(it.thumb)}" alt="">` : `<span class="at-ic">${ic(it.kind === 'audio' ? 'music' : it.kind === 'video' ? 'video' : 'image', 's')}</span>`}
      <span class="at-t"><b>${esc(it.label)}</b><em>${esc(it.slot)} · ${esc(it.name)}</em></span></button>`).join('')
    : `<div class="at-none">还没有上传素材。先在左边放图片、视频或音频，再用 @ 引用。</div>`;
  const r = caretRect(start), w = el.offsetWidth, h = el.offsetHeight;
  el.style.left = clamp(r.left, 8, innerWidth - w - 8) + 'px';
  el.style.top = (r.top - h - 8 > 8 ? r.top - h - 8 : r.bottom + 8) + 'px';
  const k = $('.at-it.kb', el); if (k) k.scrollIntoView({ block: 'nearest' });
}
function atPick(i) {
  const it = _at && _at.items[i]; if (!it) return atClose();
  const ta = $('#prompt'), end = ta.selectionStart, start = _at.start;
  ta.value = ta.value.slice(0, start) + it.tag + ta.value.slice(end);
  atClose(); ta.focus(); ta.selectionStart = ta.selectionEnd = start + it.tag.length;
  S().prompt = ta.value; save(); autoGrow(); renderComposerBar();
}
function bindComposer() {
  const ta = $('#prompt');
  ta.addEventListener('input', atUpdate);
  ta.addEventListener('click', () => { if (_at) atUpdate(); });
  ta.addEventListener('blur', () => setTimeout(atClose, 120));
  ta.addEventListener('keydown', e => {
    if (!_at) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); return atClose(); }
    if (!_at.items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = _at.items.length; _at.kb = (_at.kb + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; return atUpdate(); }
    if ((e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.isComposing) || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); return atPick(_at.kb); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') setTimeout(atUpdate, 0);
  }, true);
  ta.addEventListener('scroll', () => { $('#promptHl').scrollTop = ta.scrollTop; });
  ta.addEventListener('input', () => { S().prompt = ta.value; save(); autoGrow(); $('.comp-bar .cnt').textContent = ta.value.length + ' 字'; if (!!oneLiner() !== !!$('#compBar .tok.warn')) renderComposerBar(); });
  $('#neg').addEventListener('input', e => { S().neg = e.target.value; save(); });
  $('#compBar').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.id === 'gen') return;
    if (b.dataset.sheet) return openSheet(b.dataset.sheet);
    if (b.dataset.look !== undefined) return lookCard(b, +b.dataset.look);
    if (b.dataset.ins) return insert(b.dataset.ins);
    if (b.dataset.dlg) { const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd); return insert(`<d>[Chinese] ${sel || '台词'}</d>`); }
    if (b.dataset.neg) { S().showNeg = !S().showNeg; save(); renderComposer(); return; }
    if (b.dataset.tpl) return templateMenu(b);
    if (b.dataset.fill) { S().autoFill = !S().autoFill; save(); return renderComposerBar(); }
    if (b.dataset.fillv) return previewFill();
    if (b.dataset.load) return pickMeta();
  });
  // 把以前生成的文件拖到提示词区，读回当时的参数
  const comp = $('#composer');
  comp.addEventListener('dragover', e => { if ([...(e.dataTransfer.types || [])].includes('Files')) { e.preventDefault(); comp.classList.add('over'); } });
  comp.addEventListener('dragleave', e => { if (!comp.contains(e.relatedTarget)) comp.classList.remove('over'); });
  comp.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; comp.classList.remove('over'); if (f) { e.preventDefault(); if (tab === 'ref' && isMdFile(f)) dropShotMd(f, dropHandle(e, f)); else loadMeta(f); } });
}
function fillRequest() {
  const s = S(), refs = [];
  TABS[tab].slots.forEach(sl => s.assets[sl.key].forEach(x => refs.push(x.path)));
  return { prompt: s.prompt.trim(), refs, audio: s.audio };
}
async function previewFill() {
  const s = S();
  if (!s.prompt.trim()) return toast('先写一句提示词', 'err');
  if (!canFill()) return toast('要先放人物图和参考视频，才会补齐', 'info');
  const r = await api('/api/expand', { tab, request: fillRequest(), looks: looksOf() });
  openText('补齐后发给 tela 的提示词', r.prompt || '这句提示词已经是六段式，会原样发送。');
}
function pickMeta() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.mp4,.png,video/mp4,image/png';
  inp.onchange = () => inp.files[0] && loadMeta(inp.files[0]); inp.click();
}
async function loadMeta(file) {
  let r;
  try {
    const res = await fetch('/api/meta', { method: 'POST', headers: { 'X-Filename': encodeURIComponent(file.name) }, body: file });
    r = await res.json();
  } catch (e) { return toast('读取失败：' + e.message, 'err'); }
  if (!r.ok) return toast(r.error || '读取失败', 'err', 5000);
  applyMeta(r.meta, r.missing || []);
}
function applyMeta(m, missing) {
  if (!m || !TABS[m.tab] || !m.form) return toast('这个文件里的参数不完整', 'err');
  const f = deep(m.form), gone = new Set(missing);
  f.assets = Object.assign(DEF(m.tab).assets, f.assets || {});
  for (const k in f.assets) f.assets[k] = (f.assets[k] || []).filter(x => !gone.has(x.name) && !gone.has(baseName(x.path)));
  const seed = m.result && m.result.seed != null ? m.result.seed : (m.request || {}).seed;
  if (seed != null && seed !== -1) { f.seed = seed; f.seedLock = true; }
  ST[m.tab] = fillState(m.tab, f);
  save(); switchTab(m.tab);
  toast(missing.length ? `参数已读回，但有 ${missing.length} 个素材文件找不到了：${missing.slice(0, 3).join('、')}` : '提示词、素材和参数已读回，种子已固定成当时的', missing.length ? 'info' : 'ok', 5000);
}
function renderComposer() {
  const s = S();
  $('#prompt').value = s.prompt; $('#prompt').placeholder = TABS[tab].ph;
  $('#neg').value = s.neg; $('#negWrap').classList.toggle('hidden', !s.showNeg);
  autoGrow(); renderComposerBar(); renderMdStrip();
}
function userTpls() { try { return JSON.parse(localStorage.getItem('h3tela_tpl') || '{}'); } catch (e) { return {}; } }
function templateMenu(anchor) {
  const t = TABS[tab], mine = (userTpls()[tab] || []);
  const items = [
    ...t.templates.map(([n, txt]) => [n, () => setPrompt(txt), 'doc']),
    ...(mine.length ? ['-'] : []),
    ...mine.map((m, i) => [m.name, () => setPrompt(m.text), 'star', () => { const u = userTpls(); u[tab].splice(i, 1); localStorage.setItem('h3tela_tpl', JSON.stringify(u)); }]),
    '-',
    ['把当前提示词存为模板', async () => {
      const txt = S().prompt.trim(); if (!txt) return toast('提示词是空的', 'err');
      const name = await askBox('存为模板', { sub: '给这个模板起个名字。', input: txt.slice(0, 12), placeholder: '模板名称', ok: '保存' }); if (!name) return;
      const u = userTpls(); (u[tab] = u[tab] || []).push({ name, text: txt }); localStorage.setItem('h3tela_tpl', JSON.stringify(u)); toast('已保存模板');
    }, 'plus'],
  ];
  const r = anchor.getBoundingClientRect();
  menu(r.left, r.top - 8, items, true);
}
// 本页自己的确认 / 输入弹窗，代替浏览器自带的 confirm、prompt。返回 Promise：确认是 true（带输入框时是输入的文字），取消是 false
function askBox(title, { sub = '', html = '', cls = '', extra = '', ok = '确定', cancel = '取消', danger = false, input = null, placeholder = '' } = {}) {
  return new Promise(res => {
    const el = document.createElement('div'); el.className = 'ask';
    el.innerHTML = `<div class="ask-box mini ${cls}" role="dialog" aria-modal="true"><h3>${esc(title)}</h3>${sub ? `<p>${esc(sub)}</p>` : ''}${html}
      ${input !== null ? `<input class="ask-in" value="${esc(input)}" placeholder="${esc(placeholder)}" maxlength="40">` : ''}
      <div class="ask-foot"><button class="gbtn" data-k="x">${esc(cancel)}</button>${extra ? `<span class="grow"></span><button class="gbtn" data-k="ok">${esc(ok)}</button><button class="gbtn ask-ok" data-k="extra">${esc(extra)}</button>` : `<button class="gbtn ask-ok ${danger ? 'danger' : ''}" data-k="ok">${esc(ok)}</button>`}</div></div>`;
    const inp = () => $('.ask-in', el);
    const done = v => { el.remove(); removeEventListener('keydown', key, true); res(v); };
    const yes = () => done(input !== null ? inp().value.trim() || false : true);
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); done(false); } else if (e.key === 'Enter' && !e.isComposing) { e.stopPropagation(); e.preventDefault(); yes(); } };
    el.onclick = e => { const b = e.target.closest('[data-k]'); if (e.target === el || (b && b.dataset.k === 'x')) return done(false); if (b && b.dataset.k === 'extra') return done('extra'); if (b) yes(); };
    addEventListener('keydown', key, true);
    document.body.appendChild(el);
    if (input !== null) { inp().focus(); inp().select(); } else $('.ask-ok', el).focus();
  });
}
async function setPrompt(txt) {
  if (S().prompt.trim() && !(await askBox('用模板替换当前提示词？', { sub: '现在框里写的内容会被模板覆盖。', ok: '替换' }))) return;
  S().prompt = txt; save(); renderComposer();
  const ta = $('#prompt'), i = txt.indexOf('［'); ta.focus(); if (i >= 0) { ta.selectionStart = i; ta.selectionEnd = txt.indexOf('］', i) + 1; }
}

// ================================================================== 参数检查器
function rangeFill(el) { const p = (el.value - el.min) / (el.max - el.min) * 100; el.style.setProperty('--p', p + '%'); }
// —— 设置：显存上限滑杆。最左「自动」（按显卡留余量），最右「不限制」，中间按 0.5 GB 一档
let VR = null;     // {lo, hi, auto, steps}
function vramScale(r) {
  const g = (r.gpus || []).find(x => String(x.index) === String((SETTINGS && SETTINGS.gpu) || '0')) || (r.gpus || [])[0];
  const mb = (g && g.mem_total) || 0, lo = isNew() ? 3 : 4, hi = mb ? Math.max(lo + 1, Math.floor(mb / 1024 * 2) / 2) : 32;
  return { mb, lo, hi, auto: autoVramGb(mb), n: Math.round((hi - lo) * 2) + 1 };        // 滑杆位置：0 自动，1..n 具体值，n+1 不限制
}
function vramPos(v) {
  if (!v || v === 'auto') return 0;
  if (v === 'unlimited') return VR.n + 1;
  const gb = parseFloat(v) / (v.endsWith('mb') ? 1024 : 1);
  return clamp(Math.round((gb - VR.lo) * 2) + 1, 1, VR.n);
}
function vramVal(pos) { return pos <= 0 ? 'auto' : pos > VR.n ? 'unlimited' : (VR.lo + (pos - 1) / 2) + 'gb'; }
function vramText(pos) {
  if (pos <= 0) return VR.auto ? `自动 · ${+VR.auto.toFixed(2)} GB` : '自动';
  if (pos > VR.n) return '不限制';
  return `${VR.lo + (pos - 1) / 2} GB`;
}
function vramRow(r, s) {
  VR = vramScale(r);
  const pos = vramPos(s.vram_budget), max = VR.n + 1, at = p => p / max * 100;
  const marks = [];
  for (let g = Math.ceil(VR.lo / 4) * 4; g < VR.hi; g += VR.hi > 24 ? 8 : 4) { const a = at((g - VR.lo) * 2 + 1); if (a > 9 && a < 88) marks.push(g); }   // 离两端太近的刻度会和「自动」「不限制」叠在一起
  return `<div class="set-row set-sl"><div class="t"><b>显存上限<span class="val num" id="s_vramV">${vramText(pos)}</span></b>
      <span>限制 tela 最多用多少显存。默认「自动」：${VR.mb ? `这块 ${Math.round(VR.mb / 1024)} GB 的卡留出 ${vramReserve(VR.mb)} GB 给桌面和别的程序` : '按显卡大小留出 1~2 GB 给桌面和别的程序'}，免得显存挤满后 Windows 把一部分挪到内存里，生成慢几十倍、看着像卡住</span></div>
    <div class="ctl"><input type="range" min="0" max="${max}" step="1" value="${pos}" id="s_vram" class="rng-win">
      <div class="ticks num at notch"><span style="left:0%">自动</span>${marks.map(g => `<span style="left:${at((g - VR.lo) * 2 + 1)}%">${g}G</span>`).join('')}<span style="left:100%">不限制</span></div></div></div>
    <div class="set-danger" id="s_vramW" ${pos > VR.n ? '' : 'hidden'}>${ic('alert')}<div><b>已关掉显存上限</b>tela 会把显存用到满。桌面、浏览器和这个窗口也要显存，一旦挤满，Windows 会悄悄把显存挪到内存里，生成慢几十倍甚至像卡死。只有显卡专门给 tela 用、不接显示器时才建议这样设，否则拉回「自动」。</div></div>`;
}
function vramPick() { const el = $('#s_vram'); return el && VR ? vramVal(+el.value) : undefined; }
// 设置里的「加速 LoRA」：预设自带的两个 turbo LoRA 找到没有，缺的可以点开看去哪里下
function loraRow() {
  const L = Object.keys(CFG.lora_links || {}); if (!L.length) return '';
  const use = n => n.includes('ref2v') ? '人物替换 / 多图参考的「加速 LoRA」预设' : '首尾帧和文生视频的「Turbo 8 步」预设';
  return `<div class="set-col"><b>加速 LoRA</b><span>默认采样预设要用的两个文件，放进模型目录的 loras 文件夹（子文件夹也行）。缺了也能生成：会先用「tela 默认」预设，慢一些</span>
    <div class="lora-need">${L.map(n => { const ok = !!loraByName(n); return `<div class="ln ${ok ? 'ok' : 'miss'}">${ic(ok ? 'check' : 'alert', 's')}<span><b>${esc(n)}</b><small>${use(n)} · ${ok ? '已找到' : '没找到'}</small></span>${ok ? '' : `<button class="gbtn" data-lora-dl="${esc(n)}">${ic('download', 's')}下载</button>`}</div>`; }).join('')}</div></div>`;
}
function bindLoraRow() {
  document.querySelectorAll('[data-lora-dl]').forEach(b => b.onclick = () => { const n = b.dataset.loraDl;
    modelBox('下载加速 LoRA', `${n}`, `下载后放进模型目录的 loras 文件夹：${CFG.models_dir || 'models'}。放好后直接点「生成」，会自动重新扫描。`, (CFG.lora_links || {})[n] || true); });
}
function bindVramRow(r, saveNow) {
  const el = $('#s_vram'); if (!el) return;
  rangeFill(el);
  el.oninput = () => { rangeFill(el); $('#s_vramV').textContent = vramText(+el.value); $('#s_vramW').hidden = +el.value <= VR.n; el.classList.toggle('danger', +el.value > VR.n); };
  el.onchange = () => saveNow();
  el.classList.toggle('danger', +el.value > VR.n);
}
// —— 设置：界面缩放滑杆。最左「自动」（高分屏、窗口放不下时缩小），其余 50%~200% 每 5% 一档
function zoomPos(v) { const x = parseFloat(v); return !v || v === 'auto' || !(x > 0) ? 0 : clamp(Math.round((x - 0.5) / 0.05) + 1, 1, 31); }
function zoomVal(p) { return p <= 0 ? 'auto' : (Math.round((0.5 + (p - 1) * 0.05) * 100) / 100).toString(); }
function zoomText(p) { return p <= 0 ? `自动${WV ? ' · ' + Math.round(UIZ_NOW * 100) + '%' : ''}` : Math.round(+zoomVal(p) * 100) + '%'; }
function zoomRow(s) {
  const p = zoomPos(s.ui_zoom), at = q => q / 31 * 100;
  return `<div class="set-row set-sl"><div class="t"><b>界面缩放<span class="val num" id="s_zoomV">${zoomText(p)}</span></b>
      <span>${WV ? '默认「自动」：Windows 缩放设成 150% 及以上（4K 屏常见 200%）、窗口又放不下整个界面时，自动把界面缩小，最小 75%；屏幕够大就保持 100%。也可以拉到具体比例固定下来' : '只在 Studio 自己的窗口里起作用。在浏览器里打开时，用 Ctrl + 加号 / 减号缩放'}</span></div>
    <div class="ctl"><input type="range" min="0" max="31" step="1" value="${p}" id="s_zoom" class="rng-win" ${WV ? '' : 'disabled'}>
      <div class="ticks num at notch"><span style="left:0%">自动</span>${[[75, 6], [100, 11], [150, 21]].map(([n, q]) => `<span style="left:${at(q)}%">${n}%</span>`).join('')}<span style="left:100%">200%</span></div></div></div>`;
}
function zoomPick() { const el = $('#s_zoom'); return el && WV ? zoomVal(+el.value) : undefined; }
function bindZoomRow(saveNow) {
  const el = $('#s_zoom'); if (!el) return;
  rangeFill(el);
  el.oninput = () => { rangeFill(el); $('#s_zoomV').textContent = zoomText(+el.value); };
  el.onchange = async () => { await saveNow(); sendUiZoom(); };     // 松手才缩放：拖动中界面跟着变大变小，滑杆会跑开
}
// —— 设置：GPU 占用上限滑杆。10%~95% 每 5% 一档，最右「不限」（tela 的 auto 也是不限，所以只有这一个特殊档）
function gpulPos(v) { return v && v !== 'off' && /^\d+$/.test(v) ? clamp(Math.round(+v / 5) * 5, 10, 100) : 100; }
function gpulText(p) { return p >= 100 ? '不限' : p + '%'; }
function gpulRow(s) {
  const p = gpulPos(s.gpu_limit), at = v => (v - 10) / 90 * 100;
  return `<div class="set-row set-sl"><div class="t"><b>GPU 占用上限<span class="val num" id="s_gpulV">${gpulText(p)}</span></b><span>让 tela 生成时别把显卡吃满，留一点给别的程序。往左拉越省、越慢；默认「不限」最快</span></div>
    <div class="ctl"><input type="range" min="10" max="100" step="5" value="${p}" id="s_gpul" class="rng-win">
      <div class="ticks num at notch">${[10, 25, 50, 75].map(v => `<span style="left:${at(v)}%">${v}%</span>`).join('')}<span style="left:100%">不限</span></div></div></div>`;
}
function gpulPick() { const el = $('#s_gpul'); return el ? (+el.value >= 100 ? 'off' : String(el.value)) : undefined; }
function bindGpulRow(saveNow) {
  const el = $('#s_gpul'); if (!el) return;
  rangeFill(el);
  el.oninput = () => { rangeFill(el); $('#s_gpulV').textContent = gpulText(+el.value); };
  el.onchange = () => saveNow();
}
function ratioIcon(w, h) { const m = 18, k = m / Math.max(w, h); return `<i style="width:${Math.round(w * k)}px;height:${Math.round(h * k)}px"></i>`; }
function currentSize(t = tab) {
  const s = ST[t], T = TABS[t];
  if (s.ratio === 'custom') { const [w, h] = customWH(s); return { size: `${w}x${h}`, label: `${w} × ${h}` }; }
  if (T.image) { const [w, h] = imgSize(s.ratio, s.tier); return { size: `${w}x${h}`, label: `${w} × ${h}` }; }
  const side = sideOf(t);
  let ar;
  if (s.ratio === 'auto') {
    ar = srcAspect(t);
    if (!ar) return T.ratioAuto === 'omit' ? { size: null, label: '跟随首帧比例' }
      : { size: `${(side * side * 16 / 9 / 1e6).toFixed(2)}mp`, label: `短边约 ${side}，跟随素材比例` };
  } else { const [x, y] = s.ratio.split(':').map(Number); ar = x && y ? x / y : 16 / 9; }
  const [w, h] = sideSize(side, ar);
  return { size: `${w}x${h}`, label: `${w} × ${h}` };
}

function renderInspector() {
  const T = TABS[tab], s = S(), box = $('#inspector');
  const ck = CFG.checkpoints.find(c => c.path === ckptOf());
  const pr = presetOf();
  let h = '';
  // —— 模型
  h += `<div class="sec" data-s="model">
    <div class="f"><button class="picker" id="pkCkpt"><div class="t"><b>${esc(ck ? shortName(ck.name) : '没有找到主模型')}</b><span>${ck ? `${ck.gb} GB · ${esc(ck.rel.split('/').slice(0, -1).join('/') || 'diffusion_models')}` : '检查设置里的模型目录'}</span></div>${ic('chevD')}</button></div>
    <div class="f"><div class="lb">采样预设</div><div class="presets">${T.presets.filter(p => !p.needNew || isNew() || p.id === pr.id).map(p => `
      <button class="preset ${p.id === pr.id ? 'on' : ''}" data-preset="${p.id}"><span class="rd"></span><span><b>${p.name}${p.tag ? `<span class="tagx">${p.tag}</span>` : ''}</b><span>${p.desc}</span></span>${p.pika ? `<span class="pika-sw ${s.pika ? 'on' : ''}" data-pika="1" role="switch" aria-checked="${!!s.pika}" title="${s.pika ? 'pika 已开：用 pika flex LoRA，6 步 sigma。点一下关掉，回到 turbo 8 步' : '打开后换成 pika flex LoRA，用它的 6 步 sigma'}"><em>pika</em><i></i></span>` : ''}</button>`).join('')}</div></div>
    <div class="f"><div class="lb">LoRA<span class="val num">${(pr.loras || []).length + s.loras.length || ''}</span></div>
      ${presetLoras().map((l, i) => `<div class="lora"><div class="lora-top"><b data-ppick="${i}" title="${esc(l.file || l.want)} · 点击选择文件">${esc(shortName(l.file || l.want))}</b><span class="fixed">${l.file ? (l.picked ? '已换文件' : '预设自带') : '<em style="color:var(--warn);font-style:normal">没找到，点左边选</em>'}</span>${+l.strength !== +l.def ? `<button class="mini-x" data-pstr-reset="${i}" title="权重恢复成预设的 ${l.def}">${ic('redo', 's')}</button>` : ''}</div>
        <div class="lora-path" data-ppick="${i}">${l.file ? esc('loras/' + l.file) : '模型目录里没有 ' + esc(baseName(l.want))}</div>
        <div class="rng"><input type="range" min="-1" max="2" step="0.05" value="${l.strength}" data-pstr="${i}"><output class="num">${(+l.strength).toFixed(2)}</output></div></div>`).join('')}
      ${s.loras.map((l, i) => `<div class="lora"><div class="lora-top"><b data-lpick="${i}" title="${esc(l.file)}">${l.file ? esc(shortName(l.file)) : '选择 LoRA…'}</b><button class="lmode" data-lmode="${i}" title="LoRA 的挂载方式：自动（4 位量化的主模型用分支，其余由 tela 决定）、融合 fold（并进权重，不占运行时间）、分支 branch（运行时旁路，不重新量化）、仅参考 ref">${LMODE[l.mode || '']}</button><button class="mini-x" data-ldel="${i}">${ic('x', 's')}</button></div>
        <div class="rng"><input type="range" min="-1" max="2" step="0.05" value="${l.strength}" data-lstr="${i}"><output class="num">${(+l.strength).toFixed(2)}</output></div></div>`).join('')}
      <button class="addrow" id="addLora">${ic('plus', 's')}添加 LoRA</button></div>
    ${isNew() && !T.slots.every(x => x.key !== 'pics') ? `<div class="f"><div class="lb">RefMod<span class="val num">${(s.refmods || []).length || ''}</span></div>
      ${(s.refmods || []).map((r, i) => `<div class="lora"><div class="lora-top"><b data-rpick="${i}" title="${esc(r.name)} · 点击换一个">${esc(r.name || '选择 RefMod…')}</b><button class="lmode" data-rcopy="${i}" title="重复几遍：数字越大，这个角色拉得越紧（1–4）">× ${r.copies || 1}</button><button class="mini-x" data-rdel="${i}">${ic('x', 's')}</button></div>
        <div class="rng"><input type="range" min="0" max="1" step="0.05" value="${r.strength}" data-rstr="${i}"><output class="num">${(+r.strength).toFixed(2)}</output></div></div>`).join('')}
      <div class="row"><button class="addrow" id="addRefmod" style="flex:1">${ic('plus', 's')}挂一个 RefMod</button>${s.assets.pics && s.assets.pics.length ? `<button class="addrow" id="mkRefmod" style="flex:1" title="把左边的${T.slots.find(x => x.key === 'pics').label}编码一次存起来。以后直接挂上就能用，不用每次重新读图">${ic('spark', 's')}人物图存成 RefMod</button>` : ''}</div>
      <div class="hint">RefMod 是提前编码好的角色 / 物件参考，放在 models/refmods。挂上后提示词里直接描述这个角色就行，不占 &lt;Picture n&gt; 的编号。</div></div>` : ''}${dialBlock()}</div>`;
  // —— 画面
  h += `<div class="sec" data-s="pic">`;
  const ratios = T.image ? IRATIOS.map(([k, r]) => [k, r >= 1 ? 18 : 18 * r, r >= 1 ? 18 / r : 18])
    : VRATIOS.map(([k, w, hh]) => [k, w, hh]);
  const autoBtn = !T.image && T.ratioAuto ? `<button class="ratio auto ${s.ratio === 'auto' ? 'on' : ''}" data-ratio="auto">${ratioIcon(14, 14)}${T.ratioAutoName}</button>` : '';
  const custom = s.ratio === 'custom', nR = ratios.length + (autoBtn ? 1 : 0) + 1;
  h += `<div class="f"><div class="lb">比例<span class="val num">${currentSize().label}</span></div>
    <div class="ratios" style="grid-template-columns:repeat(${nR > 6 ? Math.ceil(nR / 2) : nR},1fr)">${autoBtn}${ratios.map(([k, w, hh]) => `<button class="ratio ${s.ratio === k ? 'on' : ''}" data-ratio="${k}">${ratioIcon(w, hh)}${k}</button>`).join('')}<button class="ratio cust ${custom ? 'on' : ''}" data-ratio="custom" title="自己填宽和高">${ratioIcon(17, 12)}自定义</button></div>`;
  if (custom) {
    const [cw, ch] = customWH(s), mp = cw * ch / 1e6;
    h += `<div class="wh"><label><span>宽</span><input class="inp num" type="number" min="256" max="4096" step="32" id="cwI" value="${cw}"></label>
      <button class="wh-swap" id="cSwap" title="宽高对调（横竖切换）">⇄</button>
      <label><span>高</span><input class="inp num" type="number" min="256" max="4096" step="32" id="chI" value="${ch}"></label></div>
      <div class="hint">宽高会对齐到 32 的倍数。现在约 ${mp.toFixed(2)} MP${!T.image && mp > 1.3 ? '，比 736p 的 16:9（0.97 MP）大不少，更吃显存，时间也更长' : ''}${T.image && mp > 8.5 ? '，很吃显存和时间' : ''}。</div>`;
  }
  h += `</div>`;
  if (!T.image && !custom) h += `<div class="f"><div class="lb">分辨率<span class="val">短边 ${sideOf()}</span></div><div class="seg sides">${SIDES.map(v => `<button data-side="${v}" class="${sideOf() === v ? 'on' : ''}">${v}</button>`).join('')}</div>
      ${sideOf() > 736 ? `<div class="hint">短边超过 736 更吃显存，时间也明显变长。</div>` : ''}</div>`;
  if (T.image) {
    h += `${custom ? '' : `<div class="f"><div class="lb">分辨率</div><div class="seg">${ITIERS.map(([v, n]) => `<button data-tier="${v}" class="${s.tier === v ? 'on' : ''}">${n}</button>`).join('')}</div>
      ${s.tier >= 8 ? `<div class="hint">8MP 以上很吃显存和时间，tela 文档说 16MP 峰值约 13GB（INT4 主模型）。</div>` : ''}</div>`}
      <div class="f"><div class="lb">张数</div><div class="stepper"><button data-cnt="-1">−</button><span class="num">${s.count}</span><button data-cnt="1">+</button></div>
      ${s.count > 1 ? `<div class="hint">会拆成 ${s.count} 个任务排队，种子${s.seedLock ? '依次 +1' : '各自随机'}。</div>` : ''}</div>`;
  } else if (tab === 'ref' && guideOf()) {
    /* 时长跟参考视频里选中的片段走，在时间轴上看 */
  } else {
    h += `<div class="f"><div class="lb">时长<span class="dur-in"><input class="inp num dur-n" id="durN" type="number" min="1" max="${MAX_SEC}" step="1" value="${s.sec}" title="可以直接输入秒数，最长 ${MAX_SEC} 秒（${MAX_SEC / 60} 分钟）；滑块只到 60 秒"><span>秒</span><span class="val num" id="durVal">${durLabel(s.sec)}</span></span></div>
      <input type="range" min="1" max="60" step="1" value="${Math.min(s.sec, 60)}" id="durR" class="rng-win"><div class="ticks num at notch">${[5, 10, 15, 20, 30, 45, 60].map(t => `<span style="left:${(t - 1) / 59 * 100}%">${t}s</span>`).join('')}</div>
      ${s.frames > singleMaxF() ? (!T.window ? `<div class="hint warn">超过当前显存一次能生成的长度（约 ${Math.floor(singleMaxF() / FPS)} 秒），可能会失败。</div>` : s.winOn ? `<div class="hint">已打开「长视频分窗口」，分段生成。</div>` : `<div class="hint warn">${winWarnText()}。</div>`) : ''}</div>`;
  }
  if (cap('refsz') && T.slots.some(x => x.key === 'pics')) h += `<div class="f"><div class="lb">参考图读入大小<span class="val">${s.refSize === 'max' ? '最大' : '匹配成片'}</span></div>
    <div class="seg">${[['', '匹配成片'], ['max', '最大（短边 2048）']].map(([v, n]) => `<button data-refsz="${v}" class="${(s.refSize || '') === v ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="hint">和 ComfyUI 的 ref_image_size 一样。匹配成片：参考图缩到和成片一样大的面积（默认）；最大：保留参考图原来的清晰度，短边最多 2048，细节多一些、慢一些也更吃显存。小图都不会放大。点人物图左下角的「仅提示」可以让某张图只给文本编码器看、不当画面参考。</div></div>`;
  h += `</div>`;
  // —— 生成
  h += `<div class="sec" data-s="gen">
    <div class="f"><div class="lb">种子<span class="val">${s.seedLock ? '固定' : '每次随机'}</span></div><div class="row">
      <input class="inp num" type="number" id="seed" value="${s.seedLock ? s.seed : ''}" placeholder="随机" ${s.seedLock ? '' : 'disabled'}>
      <button class="sq" id="dice" title="换一个种子">${ic('dice')}</button>
      <button class="sq ${s.seedLock ? 'on' : ''}" id="lock" title="${s.seedLock ? '已固定，点一下改成每次随机' : '每次随机，点一下固定'}">${ic(s.seedLock ? 'lock' : 'unlock')}</button></div></div>`;
  if (T.audio) h += `<div class="f"><div class="lb">声音</div><div class="seg">${T.audio.map(([v, n]) => `<button data-audio="${v}" class="${s.audio === v ? 'on' : ''}">${n}</button>`).join('')}</div>
    ${tab === 'ref' && s.audio === 'forced' && isNew() && (s.assets.vids || []).length && !s.assets.audio.length ? `<div class="hint">放了多段参考视频：原片声音不知道该照搬哪一段，生成时会自动按“生成”来。要指定声音就放一段音频参考。</div>` : ''}${tab === 'ref' && s.audio === 'forced' && s.assets.audio.length > 1 && STATUS.tela && STATUS.tela.multi_audio ? `<div class="hint">放了多段音频参考：它们是给不同的人配音色用的，不能照搬原片声音，生成时会自动按“生成”来。</div>` : ''}${tab === 'ref' && s.audio === 'forced' && guideOf() && !(guideOf().meta || {}).audio && !s.assets.audio.length ? `<div class="hint warn">参考视频没有声音，建议选“生成”或“无声”。</div>` : ''}${tab === 'ref' && s.audio === 'forced' && !guideOf() && !s.assets.audio.length ? `<div class="hint">现在没有参考视频，没有原片声音可用，生成时会自动按“生成”来。</div>` : ''}</div>`;
  if (tab === 'ref' && cap('audio_win') && s.audio === 'forced') { const W = s.audioWin; h += `<div class="f"><div class="sec-h" style="margin:0">原片声音只锁一段<span class="grow"></span><button class="toggle ${W.on ? 'on' : ''}" id="awT"></button></div>
    ${W.on ? `<div class="row"><label class="f" style="flex:1"><div class="lb">从（秒）</div><input class="inp num" type="number" min="0" step="0.1" id="awS" value="${W.s}"></label><label class="f" style="flex:1"><div class="lb">到（秒）</div><input class="inp num" type="number" min="0" step="0.1" id="awE" value="${W.e}" placeholder="结尾"></label></div>` : ''}
    <div class="hint">只把这段时间里的原片声音照搬过来（比如一句台词），其余时间由模型生成声音。时间从截取片段的开头算。不能和 latent 二采一起用。</div></div>`; }
  if (tab === 'ref' && isNew()) h += `<div class="f"><div class="sec-h" style="margin:0">出片后自动修脸<span class="grow"></span><button class="toggle ${s.autoFix ? 'on' : ''}" id="autoFix" ${inpMode() ? 'disabled' : ''}></button></div>
    <div class="hint">${inpMode() ? '这次是局部重绘，自己就能开 FaceFix，用不上这个。' : '每条出片后自动再跑一遍 FaceFix：逐帧找脸，只把脸放大高清重画再贴回去，用同样的人物图当参考，声音不动。修好的作为新的一条进历史，原片保留；每条多花一次（较快的）生成时间。'}</div></div>`;
  if (tab === 'ref') { const F = faceCfg(s.faceBlur), D = DEPTH || {};
    const sel = (k, opts) => `<select class="inp" data-fset="${k}">${opts.map(([v, n]) => `<option value="${v}" ${F[k] === v ? 'selected' : ''}>${n}</option>`).join('')}${opts.some(([v]) => v === F[k]) ? '' : `<option value="${F[k]}" selected>${F[k]}</option>`}</select>`;
    h += `<div class="f"><div class="lb">原片人脸<button class="link" id="blurPv" style="margin-left:auto" title="看看参考视频选中的这一段做成白模的样子，以及哪些时间段没找到脸">预览</button></div>
    <div class="seg"><button data-fmode="off" class="${F ? '' : 'on'}">不处理</button><button data-fmode="white" class="${F ? 'on' : ''}">白模</button></div>
    ${F ? `<div class="row"><label class="f" style="flex:1"><div class="lb">白模强度</div>${sel('depth', [6, 5, 4, 3, 2, 1].map(n => [n, n === 6 ? '6 · 纯深度' : String(n)]))}</label>
      <label class="f" style="flex:1"><div class="lb">遮罩尺寸</div>${sel('mask', [100, 130, 160, 200, 250].map(n => [n, n + '%']))}</label>
      <label class="f" style="flex:1"><div class="lb">上下偏移</div>${sel('up', [[20, '往上 20%'], [10, '往上 10%'], [0, '不动'], [-10, '往下 10%'], [-20, '往下 20%']])}</label></div>` : ''}
    <div class="hint">人物替换时脸不像人物图、总带着原片的长相，就选白模：生成前把参考视频里原人物的头画成灰色深度图，看不出是谁，但表情、嘴型、头的朝向还在，新脸跟着原片的表情走。强度 6 是纯深度，调低会混进一些模糊的脸；遮罩放大、往上挪能盖住头发。用显卡算，10 秒的视频大约 20 秒（要空出约 2.5 GB 显存，不够时会先让 tela 腾出来）；显卡用不上时自动改用 CPU，要慢 5–10 倍。</div>
    ${F && D.error ? `<div class="hint warn">${esc(D.error)}<button class="link" data-depthget style="margin-left:6px">打开下载页</button></div>` : ''}</div>`; }
  h += `</div>`;
  h += inpaintSec();
  h += cnSec();
  h += upSec();
  // —— 长视频
  if (T.window) h += `<div class="sec" data-s="win"><div class="sec-h">长视频分窗口<span class="grow"></span><button class="toggle ${s.winOn ? 'on' : ''}" id="winT"></button></div>
    <div class="hint" style="margin:-6px 0 10px">${tab === 'ref' ? '人物替换开启长视频分窗口，动作更加精准。分段生成后融合，显存不涨。' : `超过当前显存一次能生成的长度（约 ${Math.floor(singleMaxF() / FPS)} 秒）再开，分段生成，显存不涨。打开后要用 || 把提示词按窗口分段。`}</div><div class="sec-body ${s.winOn ? '' : 'dim'}"><div class="f" style="margin:0 0 8px"><div class="lb">窗口大小<span class="val num" id="winVal">${winLabel(s)}</span></div>
      <input type="range" min="${WIN_N0}" max="${WIN_N1}" step="1" value="${clamp(Math.round((+s.winFrames - 5) / 17), WIN_N0, WIN_N1)}" id="winR" class="rng-win"><div class="ticks num at notch">${[3, 6, 10, 15, 20, 25, 30].map(x => `<span style="left:${(Math.round((x * FPS - 5) / 17) - WIN_N0) / (WIN_N1 - WIN_N0) * 100}%">${x}s</span>`).join('')}</div>
      <div id="winWarn">${winWarn(s)}</div>
      <div class="hint">窗口越大，接缝越少、前后越连贯，但更吃显存。默认是 tela 文档里的 141 帧。</div>
      <div class="wtpl"><b>${ic('spark', 's')}让 AI 帮你改提示词</b><span>分窗口要用 || 把提示词按窗口分段。复制改写模板（已经带上这条视频的窗口时间），贴到 ChatGPT、Claude、DeepSeek 这类 AI 聊天窗口，把改好的结果贴回提示词框。</span>
        <button class="gbtn ws-cp big" data-copytpl="cur">${ic('doc', 's')}复制分窗改写模板</button>
        <em>照着参考视频简单换人不用改；镜头、动作、台词前后有变化的多图参考、首尾帧和文生视频才需要。</em></div></div></div></div>`;
  // —— 高级
  h += `<div class="adv sec" data-s="adv"><div class="hint" style="margin:0 0 10px">这里的都留空就跟随采样预设。</div>
    <div class="f"><div class="lb">采样器</div>${isNew()
      ? `<select class="inp" id="samplerSel">${[['', '跟随预设' + (pr.sampler ? '（' + pr.sampler + '）' : '')], ...SAMPLERS_NEW.filter(([v]) => v !== 'res_2s' || cap('res2s') || s.sampler === v)].map(([v, n]) => `<option value="${v}" ${s.sampler === v ? 'selected' : ''}>${n}</option>`).join('')}</select>
         ${MULTISTEP.includes(s.sampler || pr.sampler) ? `<div class="hint">这个采样器要记前几步的结果：开长视频分窗口时，窗口衔接只能用「接续」，生成时会自动改用。</div>` : ''}`
      : `<div class="seg">${[['', '预设'], ['euler', 'euler'], ['lcm', 'lcm'], ['piflow', 'piflow']].map(([v, n]) => `<button data-sampler="${v}" class="${s.sampler === v ? 'on' : ''}">${n}</button>`).join('')}</div>`}</div>
    ${pr.id === 'remake' && ck && !/remake/i.test(ck.name) && !s.loras.some(l => /remake/i.test(l.file || '')) ? `<div class="hint warn">现在的主模型和 LoRA 里都没有 Viggle Remake。要么在「模型」里换成 viggle_remake 的主模型，要么在 LoRA 里加一个 viggle_remake 的 LoRA，不然出来的不是 Remake 的效果。</div>` : ''}
    <div class="row"><label class="f" style="flex:1"><div class="lb">步数</div><input class="inp num" type="number" id="steps" value="${s.steps}" placeholder="自动 ${autoSteps()}"></label>
    <label class="f" style="flex:1"><div class="lb">CFG</div><input class="inp num" type="number" step="0.1" id="cfg" value="${s.cfg}" placeholder="${pr.cfg ?? '预设'}"></label></div>
    ${pr.knots ? `<div class="hint">这个预设是 ${autoSteps()} 步${pr.shift ? `，shift ${pr.shift}` : ''}。不填就跟着预设；填了按你填的步数生成对应的 sigma 表。</div>` : ''}
    ${isNew() ? (() => { const [dv, da] = (pr.shift || '12/3').split('/'); return `<div class="row"><label class="f" style="flex:1"><div class="lb">视频 sigma 偏移</div><input class="inp num" type="number" step="0.1" min="0.1" id="shiftV" value="${s.shiftV}" placeholder="${dv}"></label>
    <label class="f" style="flex:1"><div class="lb">音频 sigma 偏移</div><input class="inp num" type="number" step="0.1" min="0.1" id="shiftA" value="${s.shiftA}" placeholder="${da}"></label></div>
    <div class="hint">就是 ComfyUI 里 MiniMax H3 SigmaShift 节点的两个数（shift_video / shift_audio）。音频的 sigma 由视频的 sigma 按这两个数换算：音频偏移越大，声音越晚定型、越跟着画面走；越小越早定型。${knotsOf() ? '这个预设自带 sigma 表，视频偏移只影响换算出来的音频 sigma 和 ControlNet 的生效区间。' : '没有自带 sigma 表时，视频偏移也决定视频的 sigma 表。'}留空跟随预设（${dv}/${da}）。</div>`; })() : ''}
    ${cap('guide') ? (() => { const cv = s.cfg !== '' ? +s.cfg : +(pr.cfg ?? 1), on = cv > 1;
      const sel = (id, cur, L) => `<select class="inp" id="${id}">${L.map(([v, n]) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${n}</option>`).join('')}${cur && !L.some(([v]) => v === cur) ? `<option value="${esc(cur)}" selected>${esc(cur)}</option>` : ''}</select>`;
      return `<div class="row"><label class="f" style="flex:1"><div class="lb">引导方式</div>${sel('guideSel', s.guide || '', [['', '默认（普通 CFG）'], ['zero-star', 'zero-star'], ['tcfg', 'tcfg'], ['zero-star,tcfg', 'zero-star + tcfg'], ['zero-star,tcfg,norm=1.0', 'zero-star + tcfg + norm'], ['apg', 'APG']])}</label>
      <label class="f" style="flex:1"><div class="lb">SLG 跳层引导</div>${sel('slgSel', s.slg || '', [['', '关'], ['7,8,9', '第 7–9 层'], ['7,8,9:scale=2.5:range=0.1..0.5', '第 7–9 层 · 强度 2.5 · 前半程']])}</label></div>
      <div class="hint ${(s.guide || s.slg) && !on ? 'warn' : ''}">给 CFG 换一种算法，减少高 CFG 下的过饱和、画面发脏；SLG 跳过几层再对比一次，加强结构和细节。都要 CFG 大于 1 才起作用${on ? '' : '：现在 CFG 是 1，生成时会自动去掉这两项'}。长视频分窗口时 CFG 固定为 1，也用不上。</div>`; })() : ''}
  </div>`;
  h = moreTabs(h) + h;
  const flip = segSnap(box);
  box.innerHTML = h;
  segFlip(box, flip);
  $$('input[type=range]', box).forEach(rangeFill);
}

function bindInspector() {
  const box = $('#inspector');
  box.addEventListener('click', e => {
    const mt = e.target.closest('[data-mtab]');
    if (mt) { switchMoreTab(mt); return; }
    const pk = e.target.closest('[data-pika]');
    if (pk) { setPika(!S().pika); save(); renderInspector(); renderComposerBar(); return; }
    const s = S(), b = e.target.closest('button, [data-lpick], [data-ppick], [data-dpick]'); if (!b) return;
    const d = b.dataset;
    if (b.id === 'pkCkpt') return pickCkpt(b);
    if (b.id === 'blurPv') return previewBlur();
    if (b.id === 'addLora') return pickLora(b, null);
    if (b.id === 'addRefmod') return pickRefmod(b, null);
    if (b.id === 'mkRefmod') return makeRefmod();
    if (d.rpick !== undefined) return pickRefmod(b, +d.rpick);
    if (b.id === 'addDial') return pickDial(b, null);
    if (d.dpick !== undefined) return pickDial(b, +d.dpick);
    if (b.id === 'cnPick') return pickCn(b);
    if (b.id === 'lupPick') return pickLup(b);
    if (d.lpick !== undefined) return pickLora(b, +d.lpick);
    if (d.ppick !== undefined) return pickLora(b, null, +d.ppick);
    if (d.preset) { if (d.preset !== s.preset) s.steps = ''; s.preset = d.preset; s.presetUser = true; s.presetAuto = false; }   // 换预设：步数回到这个预设自己的
    else if (d.lmode !== undefined) { const L = s.loras[+d.lmode], o = Object.keys(LMODE); L.mode = o[(o.indexOf(L.mode || '') + 1) % o.length]; }
    else if (d.ldel !== undefined) s.loras.splice(+d.ldel, 1);
    else if (d.pstrReset !== undefined) delete (s.plstr || {})[presetOf().id + ':' + d.pstrReset];
    else if (d.rdel !== undefined) s.refmods.splice(+d.rdel, 1);
    else if (d.rcopy !== undefined) { const R = s.refmods[+d.rcopy]; R.copies = (R.copies || 1) % 4 + 1; }
    else if (d.inp !== undefined) inpOf(s).mode = d.inp;
    else if (b.id === 'inpInv') inpOf(s).invert = !inpOf(s).invert;
    else if (b.id === 'inpFF') inpOf(s).facefix = !inpOf(s).facefix;
    else if (b.id === 'autoFix') s.autoFix = !s.autoFix;
    else if (d.ratio) {
      if (d.ratio === 'custom' && !(s.cw > 0 && s.ch > 0)) { const m = /^(\d+)x(\d+)$/.exec(currentSize().size || ''); [s.cw, s.ch] = m ? [+m[1], +m[2]] : TABS[tab].image ? [2304, 1728] : [1312, 736]; }
      s.ratio = d.ratio;
    }
    else if (b.id === 'cSwap') [s.cw, s.ch] = customWH(s).reverse();
    else if (d.tier) s.tier = +d.tier;
    else if (d.side) s.side = +d.side;
    else if (d.cnt) s.count = clamp(s.count + +d.cnt, 1, 12);
    else if (d.audio) s.audio = d.audio;
    else if (d.fmode) { s.faceBlur = d.fmode === 'white' ? faceStr(faceCfg(s.faceBlur) || FACE_DEF) : ''; if (d.fmode === 'white') loadDepth(); }
    else if (d.sampler !== undefined) s.sampler = d.sampler;
    else if (d.wpre !== undefined) { s.winFrames = +d.wpre; s.winOverlap = WIN_OV; }
    else if (b.id === 'dice') { s.seed = Math.floor(Math.random() * 2 ** 31); s.seedLock = true; }
    else if (b.id === 'lock') { s.seedLock = !s.seedLock; }
    else if (b.id === 'winT') s.winOn = !s.winOn;
    else if (d.dhold !== undefined) s.dials[+d.dhold].hold = !s.dials[+d.dhold].hold;
    else if (d.ddel !== undefined) s.dials.splice(+d.ddel, 1);
    else if (d.refsz !== undefined) s.refSize = d.refsz;
    else if (b.id === 'awT') s.audioWin.on = !s.audioWin.on;
    else if (b.id === 'cnT') s.cn.on = !s.cn.on;
    else if (d.cnsrc) s.cn.src = d.cnsrc;
    else if (d.upm !== undefined) s.up.mode = d.upm;
    else if (d.lsc) s.up.scale = +d.lsc;
    else if (d.lmd) s.up.lmode = d.lmd;
    else if (d.upp) s.up.pixel = d.upp;
    else if (b.id === 'upChainT') s.up.chain = !s.up.chain;
    else if (d.uint !== undefined) s.up.interval = d.uint === '' ? '' : +d.uint;
    else if (d.ucf) s.up.cfix = d.ucf;
    else if (d.utile !== undefined) s.up.tile = +d.utile;
    else return;
    save(); renderInspector(); renderComposerBar(); if (d.ratio || d.side || b.id === 'winT' || b.id === 'cnT' || d.cnsrc || d.inp !== undefined) renderAssets();
  });
  // 时长滑块松手后刷新提示：超过显存一次能生成的长度、又没开分窗口时提醒一下（拖动中不重画，免得滑块被打断）
  box.addEventListener('change', e => {
    if (e.target.id === 'durN') { const s = S(); s.sec = clamp(Math.round(+e.target.value || s.sec || 3), 1, MAX_SEC); s.frames = framesFor(s.sec); save(); }
    else if (e.target.id !== 'durR' && e.target.id !== 'winR') return;
    renderInspector(); renderComposerBar(); tipWin();
  });
  box.addEventListener('keydown', e => { if (e.target.id === 'durN' && e.key === 'Enter') e.target.blur(); });
  box.addEventListener('change', e => { if (e.target.dataset.pstr !== undefined) { renderInspector(); renderComposerBar(); } });   // 松手后出现/去掉「恢复默认」
  box.addEventListener('input', e => {
    const el = e.target, s = S();
    if (el.type === 'range') rangeFill(el);
    if (el.id === 'winR') { s.winFrames = 17 * +el.value + 5; if (!(+s.winOverlap >= 5 && +s.winOverlap < s.winFrames)) s.winOverlap = WIN_OV; $('#winVal').innerHTML = winLabel(s); $('#winWarn').innerHTML = winWarn(s); save(); }
    if (el.id === 'durR') { s.sec = +el.value; s.frames = framesFor(s.sec); $('#durVal').innerHTML = durLabel(s.sec); $('#durN').value = s.sec; save(); }
    if (el.id === 'durN') { const v = Math.round(+el.value); if (v >= 1 && v <= MAX_SEC) { s.sec = v; s.frames = framesFor(v); $('#durVal').innerHTML = durLabel(v); const r = $('#durR'); r.value = Math.min(v, 60); rangeFill(r); save(); } }
    if (el.dataset.pstr !== undefined) { (s.plstr = s.plstr || {})[presetOf().id + ':' + el.dataset.pstr] = +el.value; el.nextElementSibling.textContent = (+el.value).toFixed(2); save(); }
    if (el.dataset.lstr !== undefined) { s.loras[+el.dataset.lstr].strength = +el.value; el.nextElementSibling.textContent = (+el.value).toFixed(2); save(); }
    if (el.dataset.rstr !== undefined) { s.refmods[+el.dataset.rstr].strength = +el.value; el.nextElementSibling.textContent = (+el.value).toFixed(2); save(); }
    if (el.id === 'inpD') { inpOf(s).denoise = +el.value; $('#inpDV').textContent = (+el.value).toFixed(2); save(); }
    if (el.dataset.dstr !== undefined) { s.dials[+el.dataset.dstr].strength = +el.value; el.nextElementSibling.textContent = (+el.value).toFixed(2); save(); }
    const live = { cnS: ['cn', 'strength', 'cnSV'], cnA: ['cn', 'start', 'cnAV'], cnB: ['cn', 'end', 'cnBV'], lupD: ['up', 'denoise', 'lupDV'], upD: ['up', 'detail', 'upDV'] }[el.id];
    if (live) { s[live[0]][live[1]] = +el.value; $('#' + live[2]).textContent = (+el.value).toFixed(2); save(); }
  });
  box.addEventListener('change', e => {
    const el = e.target, s = S();
    if (el.id === 'durR') renderInspector();
    if (el.id === 'seed') s.seed = parseInt(el.value) || 0;
    if (el.id === 'inpG') inpOf(s).grow = clamp(parseInt(el.value) || 0, 0, 256);
    if (el.id === 'inpF') inpOf(s).feather = clamp(parseInt(el.value) || 0, 0, 256);
    if (el.id === 'steps') s.steps = el.value === '' ? '' : parseInt(el.value);
    if (el.id === 'samplerSel') { s.sampler = el.value; save(); renderInspector(); }
    if (el.id === 'cfg') s.cfg = el.value === '' ? '' : +el.value;
    if (el.id === 'shiftV') s.shiftV = el.value === '' || !(+el.value > 0) ? '' : +el.value;
    if (el.id === 'shiftA') s.shiftA = el.value === '' || !(+el.value > 0) ? '' : +el.value;
    if (el.id === 'guideSel') { s.guide = el.value; save(); renderInspector(); }
    if (el.id === 'slgSel') { s.slg = el.value; save(); renderInspector(); }
    if (el.dataset.fset) { const F = faceCfg(s.faceBlur) || { ...FACE_DEF }; F[el.dataset.fset] = +el.value; s.faceBlur = faceStr(F); }
    if (el.id === 'awS') s.audioWin.s = Math.max(0, +el.value || 0);
    if (el.id === 'awE') s.audioWin.e = el.value === '' ? '' : Math.max(0, +el.value);
    if (el.id === 'lupSc') { s.up.scale = clamp(+el.value || 1.5, 1, 4); save(); renderInspector(); }
    if (el.id === 'lupS1') { s.up.s1 = el.value === '' ? '' : Math.max(1, parseInt(el.value) || 1); save(); renderInspector(); }
    if (el.id === 'lupS2') { s.up.s2 = el.value === '' ? '' : Math.max(1, parseInt(el.value) || 1); save(); renderInspector(); }
    if (el.id === 'cwI' || el.id === 'chI') { s[el.id === 'cwI' ? 'cw' : 'ch'] = snapWH(el.value); save(); renderInspector(); renderComposerBar(); renderAssets(); }
    if (el.id === 'upI') { s.up.interval = el.value === '' ? '' : clamp(parseInt(el.value) || 15, 1, 120); save(); renderInspector(); }
    save(); renderComposerBar();
  });
  box.addEventListener('toggle', e => { if (e.target.matches('details.adv')) localStorage.setItem('h3tela_adv', e.target.open ? '1' : '0'); }, true);
}

// —— 可搜索下拉
// more：{ label, hint, items }，列表末尾的「更多」入口。点开后接在后面；搜索时也一起搜，命中的排在后面
function popover(anchor, { items, value, onPick, placeholder, note, more }) {
  closePop();
  const el = document.createElement('div'); el.className = 'pop'; el.id = 'pop';
  el.innerHTML = `<div class="search">${ic('search')}<input placeholder="${placeholder || '搜索'}"></div>${note ? `<div class="pop-note">${ic('info', 's')}<span>${note}</span></div>` : ''}<div class="list"></div>`;
  document.body.appendChild(el);
  const r = anchor.getBoundingClientRect();
  // 宽度跟着最长的名字走，放得下就不截断，也不出横向滚动条
  const place = () => {
    const need = Math.max(0, ...$$('.t b', el).map(x => x.scrollWidth)) + 76;
    const w = clamp(Math.max(r.width, 380, need), 380, innerWidth - 16);
    el.style.width = w + 'px';
    el.style.left = clamp(r.left, 8, innerWidth - w - 8) + 'px';
  };
  const below = innerHeight - r.bottom > r.top || innerHeight - r.bottom > 420;
  if (below) { el.style.top = r.bottom + 6 + 'px'; el.style.maxHeight = Math.min(500, innerHeight - r.bottom - 18) + 'px'; } else { el.style.bottom = innerHeight - r.top + 6 + 'px'; el.style.maxHeight = Math.min(500, r.top - 18) + 'px'; }
  const list = $('.list', el), inp = $('input', el);
  let kb = 0, shown = [], open = !!(more && more.items.some(i => i.value === value));
  const draw = () => {
    const q = inp.value.trim().toLowerCase();
    const hit = i => !q || (i.title + ' ' + (i.sub || '') + ' ' + (i.search || '')).toLowerCase().includes(q);
    const main = items.filter(hit), extra = more && (open || q) ? more.items.filter(hit) : [];
    shown = [...main, ...extra];
    let g = null, html = '';
    shown.forEach((it, i) => {
      if (i === main.length) { g = null; html += `<div class="pop-more-h">${ic('layers', 's')}<span>${esc(more.label)}</span>${more.hint ? `<em>${esc(more.hint)}</em>` : ''}</div>`; }
      if (it.group && it.group !== g) { g = it.group; html += `<div class="grp">${esc(g)}</div>`; }
      html += `<button class="it ${i === kb ? 'kb' : ''} ${it.bad ? 'bad' : ''}" data-i="${i}"><div class="t"><b>${esc(it.title)}${it.bad ? '<i class="badtag">未剪枝</i>' : ''}</b>${it.sub ? `<span>${esc(it.sub)}</span>` : ''}</div>${it.value === value ? `<span class="ck">${ic('check')}</span>` : ''}</button>`;
    });
    if (more && !open && !q && more.items.length) html += `<button class="pop-more" data-more="1">${ic('plus', 's')}<span><b>${esc(more.label)}</b><em>还有 ${more.items.length} 个${more.hint ? ' · ' + esc(more.hint) : ''}</em></span></button>`;
    list.innerHTML = html || `<div class="none">没有匹配项</div>`;
  };
  draw(); place(); inp.focus();
  inp.addEventListener('input', () => { kb = 0; draw(); });
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { kb = Math.min(kb + 1, shown.length - 1); draw(); e.preventDefault(); }
    if (e.key === 'ArrowUp') { kb = Math.max(kb - 1, 0); draw(); e.preventDefault(); }
    if (e.key === 'Enter' && shown[kb]) { onPick(shown[kb].value); closePop(); }
    $('.it.kb', list)?.scrollIntoView({ block: 'nearest' });
  });
  list.addEventListener('click', e => {
    if (e.target.closest('.pop-more')) { const y = list.scrollTop; open = true; draw(); list.scrollTop = y; return; }
    const b = e.target.closest('.it'); if (b) { onPick(shown[+b.dataset.i].value); closePop(); }
  });
  setTimeout(() => document.addEventListener('pointerdown', _popOut, true));
}
function _popOut(e) { if (!e.target.closest('#pop')) closePop(); }
function closePop() { $('#pop')?.remove(); document.removeEventListener('pointerdown', _popOut, true); }
async function refreshModels(quiet) {
  try { const c = await api('/api/config'); if (c && c.checkpoints) { CFG = c; presetFallback(); } } catch (e) { if (!quiet) toast('读取模型列表失败', 'err'); return false; }
  if (!quiet) { renderInspector(); renderComposerBar(); toast(`模型列表已刷新 · ${CFG.checkpoints.length} 个主模型，${CFG.loras.length} 个 LoRA`); }
  return true;
}
function sheetBtn() { $('#bReset').innerHTML = sheetKey === 'model' ? ic('redo', 's') + '刷新模型' : ic('redo', 's') + '重置'; $('#bReset').title = sheetKey === 'model' ? '重新扫描模型目录，新放进去的主模型和 LoRA 会出现' : '本页参数恢复默认'; }
async function pickCkpt(anchor) {
  await refreshModels(true);
  const re = TABS[tab].rec || TABS[tab].ckpt;
  const items = CFG.checkpoints.map(c => ({ value: c.path, title: shortName(c.name), sub: `${c.gb} GB · ${c.rel}`, bad: !!c.bad }))
    .sort((a, b) => (a.bad - b.bad) || a.title.localeCompare(b.title, 'en', { sensitivity: 'base', numeric: true }));
  const nb = items.filter(i => i.bad).length;
  items.forEach(i => i.group = i.bad ? `不支持 · ${nb} 个（未剪枝，tela 加载不了）` : `支持 · ${items.length - nb} 个`);
  popover(anchor, { items, value: ckptOf(), placeholder: '搜索主模型', note: isNew() ? '<b>支持剪枝版（pruned）</b>以及 tela 自家的 INT4 / NVFP4、Viggle Remake 主模型。未剪枝的排在下面一组，tela 加载不了' : '<b>仅支持剪枝版（pruned）模型</b>未剪枝的排在下面一组，tela 加载不了',
    onPick: v => { const s = S(); s.ckpt = v;
      if (isNew() && tab === 'ref' && /remake/i.test(baseName(v)) && s.preset !== 'remake') { s.preset = 'remake'; s.steps = ''; toast('这是 Viggle Remake 主模型，采样预设已换成「Viggle Remake」', 'info', 4200); }
      save(); renderInspector(); renderComposerBar(); } });
}
async function pickRefmod(anchor, idx) {
  const r = await api('/api/refmods'); const L = (r && r.refmods) || [];
  if (!L.length) return toast('models/refmods 里还没有 RefMod。先放几张人物图，点「人物图存成 RefMod」做一个', 'info', 5200);
  const s = S(); s.refmods = s.refmods || [];
  popover(anchor, { items: L.map(x => ({ value: x.name, title: x.name, sub: `${x.kb} KB · refmods` })), value: idx === null ? null : s.refmods[idx].name, placeholder: `搜索 ${L.length} 个 RefMod`,
    onPick: v => { if (idx === null) s.refmods.push({ name: v, strength: 1, copies: 1 }); else s.refmods[idx].name = v; save(); renderInspector(); } });
}
async function makeRefmod() {
  const s = S(), pics = (s.assets.pics || []).map(x => x.path); if (!pics.length) return;
  const name = await askBox('人物图存成 RefMod', { sub: `把左边的 ${pics.length} 张图编码一次，存到 models/refmods。名字只能用英文字母、数字、下划线和短横线。要用一下显卡，几秒到几十秒。`, input: '', placeholder: '例如 girl_a', ok: '开始制作' });
  if (!name) return;
  if (!/^[A-Za-z0-9_-]{1,48}$/.test(name.trim())) return toast('名字只能用英文字母、数字、下划线和短横线', 'err');
  toast('正在制作 RefMod…', 'info', 4000);
  const r = await api('/api/refmods/build', { name: name.trim(), refs: pics, size: '1.0mp', concept: 'character' });
  if (!r.ok) return toast(r.error || 'RefMod 没做成', 'err', 8000);
  s.refmods = s.refmods || []; if (!s.refmods.some(x => x.name === r.refmod.name)) s.refmods.push({ name: r.refmod.name, strength: 1, copies: 1 });
  save(); renderInspector(); toast(`RefMod 已保存并挂上：${r.refmod.name}`, 'ok', 4200);
}
async function pickLora(anchor, idx, pi) {
  await refreshModels(true);
  const cur = pi !== undefined ? presetLoras()[pi].file : idx === null ? null : S().loras[idx].file;
  const row = l => ({ value: l.file, title: l.name, sub: `${l.mb} MB · ${l.file.split('/').slice(0, -1).join('/') || 'loras'}`, group: l.file.includes('/') ? l.file.split('/')[0] : 'loras' });
  const items = CFG.loras.map(row), extra = (CFG.loras_more || []).map(row);
  popover(anchor, {
    items, value: cur, placeholder: `搜索 ${items.length + extra.length} 个 LoRA`,
    more: extra.length ? { label: '更多 LoRA', hint: '名字里看不出是 H3 的，不一定能用', items: extra } : null,
    onPick: v => { if (pi !== undefined) { const s = S(); (s.plora = s.plora || {})[presetOf().id + ':' + pi] = v; if (presetOf().pika && pi === 0) { s.pika = /pika_h3_flex/i.test(v); s.steps = ''; } } else if (idx === null) S().loras.push({ file: v, strength: 1 }); else S().loras[idx].file = v; save(); renderInspector(); },
  });
}

// ================================================================== 菜单
function menu(x, y, items, above) {
  $('#menu')?.remove();
  const m = document.createElement('div'); m.className = 'menu'; m.id = 'menu';
  m.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : `<button data-i="${i}" class="${it[3] === 'danger' ? 'danger' : ''}">${it[2] ? ic(it[2], 's') : ''}<span style="flex:1">${esc(it[0])}</span>${typeof it[3] === 'function' ? `<span class="mini-x" data-del="${i}" style="width:20px;height:20px">${ic('x', 's')}</span>` : ''}</button>`).join('');
  document.body.appendChild(m);
  const h = m.offsetHeight, w = m.offsetWidth;
  m.style.left = clamp(x, 8, innerWidth - w - 8) + 'px';
  m.style.top = clamp(above ? y - h : y, 8, innerHeight - h - 8) + 'px';
  m.onclick = e => {
    const del = e.target.closest('[data-del]');
    if (del) { items[+del.dataset.del][3](); m.remove(); return; }
    const b = e.target.closest('button'); if (!b) return; m.remove(); items[+b.dataset.i][1]();
  };
  setTimeout(() => document.addEventListener('pointerdown', function out(e) { if (!e.target.closest('#menu')) { m.remove(); document.removeEventListener('pointerdown', out, true); } }, true));
}

// ================================================================== 预览舞台
const hItem = id => HIST.find(h => h.id === id);
const selItem = () => { const h = hItem(sel[tab]); return h && h.tab === tab ? h : null; };
const isImg = p => /\.(png|jpe?g|webp)$/i.test(p || '');
const ART = `<svg class="art" viewBox="0 0 120 84" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="8" y="10" width="72" height="56" rx="8"/><rect x="40" y="22" width="72" height="56" rx="8" fill="var(--stage)"/><path d="M58 64l14-16 10 10 8-6 14 12" stroke-linejoin="round"/><circle cx="62" cy="40" r="5"/></svg>`;

function renderStage() {
  const st = $('#stage'), tools = $('#stageTools'), h = selItem(), s = S();
  const res = h && h.status === 'done' ? h.out : null;
  let html = '', tl = '';
  let vmode = view[tab] || 'side';
  const cur = guideOf(), hg = h && h.form && h.form.assets && h.form.assets.video ? h.form.assets.video[0] : null;
  // 并排时左边是当前素材；滑块对比时用这条成片自己的来源
  const guide = tab === 'ref' && res && vmode === 'wipe' ? (hg || cur) : cur;
  const vsl = TABS[tab].slots.find(x => x.kind === 'video');
  if (tab === 'ref' && vmode === 'result' && !cur) vmode = 'side';
  if (tab === 'ref') {
    const g = guide ? playerHtml(fileUrl(guide.path), `data-guide ${guide.poster ? `poster="${fileUrl(guide.poster)}"` : ''} muted`) : '';
    const gtr = guide ? trimOf(guide) : null;
    if (res && guide && vmode === 'wipe') {
      html = `<div class="pane"><div class="wipe" id="wipe"><video id="wBase" src="${fileUrl(res)}" loop playsinline muted></video>
        <video id="wTop" data-guide src="${fileUrl(guide.path)}" loop playsinline muted style="position:absolute;inset:0;width:100%;height:100%;object-fit:fill;clip-path:inset(0 50% 0 0)"></video>
        <div class="bar" id="wBar" style="left:50%"></div><span class="wl" style="left:10px">参考</span><span class="wl" style="right:10px">结果</span></div></div>`;
    } else if (res && vmode === 'result') {
      html = mediaPane(res, '结果', true);
    } else {
      html = guidePane(cur, vsl, res && hg && cur && hg.path !== cur.path ? '和右边成片的来源不是同一段' : '')
        + (res ? mediaPane(res, '结果', true, !!cur) : resultPlaceholder(h, guide));
    }
    if (res && guide) tl += `<div class="seg-mini">${[['side', 'cols', '并排'], ['wipe', 'wipe', '对比'], ['result', 'single', '结果']].map(([k, i, n]) => `<button data-view="${k}" class="${vmode === k ? 'on' : ''}">${ic(i, 's')}${n}</button>`).join('')}</div>`;
    if (guide || res) tl += `<button class="gbtn" id="syncPlay">${ic('play', 's')}${res && guide && vmode !== 'result' ? '同步播放' : '从头播放'}</button>`;
  } else if (tab === 'fl' && (!res || vmode === 'frames')) {
    const f = (h && h.form ? h.form.assets.first[0] : s.assets.first[0]), l = (h && h.form ? h.form.assets.last[0] : s.assets.last[0]);
    html = `<div class="pane"><div class="pane-label"><i></i>首帧</div>${f ? `<img class="media" src="${fileUrl(f.path)}">` : emptyHtml('首帧', '左侧放入（可选）')}</div>
      <div class="pane"><div class="pane-label"><i></i>尾帧</div>${l ? `<img class="media" src="${fileUrl(l.path)}">` : emptyHtml('尾帧', '左侧放入（可选）')}</div>`;
    if (res) tl += `<div class="seg-mini"><button data-view="result">${ic('single', 's')}结果</button><button data-view="frames" class="on">${ic('frames', 's')}首尾帧</button></div>`;
  } else {
    html = res ? mediaPane(res, tab === 'img' ? '图片' : '结果', true) : `<div class="pane">${h && h.status !== 'done' ? errHtml(h) : introHtml()}</div>`;
    if (res && tab === 'fl') tl += `<div class="seg-mini"><button data-view="result" class="on">${ic('single', 's')}结果</button><button data-view="frames">${ic('frames', 's')}首尾帧</button></div>`;
  }
  if (res) tl += `<button class="gbtn" id="fullBtn" title="全屏查看">${ic('max', 's')}</button>`;
  if (h) tl += `<button class="gbtn" id="clrPrev" title="清空预览，回到空白。成片还在历史里">${ic('x', 's')}清除预览</button>`;
  const amb = (h && h.status === 'done' && (h.poster || (isImg(h.out) && h.out))) || (guide && guide.poster) || null;
  st.innerHTML = html; tools.innerHTML = tl;
  st.classList.toggle('duo', $$('.pane', st).length === 2); st.classList.toggle('has-res', !!res); st.dataset.tab = tab;
  const ambEl = $('#amb'); if (amb) ambEl.style.backgroundImage = `url('${fileUrl(amb)}')`; ambEl.classList.toggle('on', !!amb);
  bindStage(guide);
  renderResbar(h);
  const cp = $('#clrPrev'); if (cp) cp.onclick = () => { sel[tab] = '-'; save(); renderStage(); renderDock(true); };   // '-' = 特意清空，切换页面回来也不自动选最新的
}
// 把一条历史放到中间预览（不在当前页的先切过去）
function previewHist(h) { if (!h) return; if (h.tab !== tab) switchTab(h.tab); sel[h.tab] = h.id; save(); renderStage(); renderDock(true); }
function mediaPane(p, label, res, twin) {
  if (twin && !isImg(p)) return `<div class="pane rpane"><div class="pane-label res"><i></i>${label}</div><div class="gbox">${playerHtml(fileUrl(p), '')}</div><div class="gspace"></div></div>`;
  return `<div class="pane"><div class="pane-label ${res ? 'res' : ''}"><i></i>${label}</div>${isImg(p) ? `<img class="media" src="${fileUrl(p)}" data-full="${esc(p)}" style="cursor:zoom-in">` : playerHtml(fileUrl(p), '')}</div>`;
}
// 自绘播放条：视频本身不带浏览器控件，底部一条细进度、播放、时间、声音
function playerHtml(src, attrs) {
  const muted = /\bmuted\b/.test(attrs);
  return `<div class="vf"><div class="player"><video src="${src}" ${attrs} loop playsinline preload="metadata"></video>
    <div class="pbar"><button class="pp" title="播放 / 暂停">${ic('play', 's')}</button><span class="pt">00:00:00</span>
    <div class="pscrub"><i></i></div><button class="pm" title="声音">${ic(muted ? 'mute' : 'vol', 's')}</button></div></div></div>`;
}
function bindPlayers(root, guide) {
  $$('.player', root).forEach(pl => {
    const v = $('video', pl), pp = $('.pp', pl), pt = $('.pt', pl), sc = $('.pscrub', pl), fill = $('.pscrub i', pl), pm = $('.pm', pl);
    const tr = v.hasAttribute('data-guide') && guide && guide.meta && guide.meta.duration ? trimOf(guide) : null;
    const span = () => tr ? { s: tr.s, d: tr.e - tr.s } : { s: 0, d: v.duration || 0 };
    const p2 = n => String(n).padStart(2, '0'), fmt = t => { const f = Math.floor(t * 24 + 1e-6); return `${p2(Math.floor(f / 1440))}:${p2(Math.floor(f / 24) % 60)}:${p2(f % 24)}`; };
    const upd = () => { const r = span(), t = Math.max(0, v.currentTime - r.s); fill.style.width = (r.d ? clamp(t / r.d, 0, 1) * 100 : 0) + '%'; pt.textContent = fmt(t); };
    const toggle = () => v.paused ? v.play().catch(() => { }) : v.pause();
    pp.onclick = toggle; v.addEventListener('click', toggle);
    v.addEventListener('play', () => { pp.innerHTML = ic('pause', 's'); pl.classList.add('on'); });
    v.addEventListener('pause', () => { pp.innerHTML = ic('play', 's'); pl.classList.remove('on'); });
    v.addEventListener('timeupdate', upd); v.addEventListener('loadedmetadata', upd);
    pm.onclick = () => { v.muted = !v.muted; pm.innerHTML = ic(v.muted ? 'mute' : 'vol', 's'); };
    const seek = e => { const r = sc.getBoundingClientRect(), sp = span(); v.currentTime = sp.s + clamp((e.clientX - r.left) / r.width, 0, 1) * sp.d; upd(); };
    sc.addEventListener('pointerdown', e => { sc.setPointerCapture(e.pointerId); seek(e); sc.onpointermove = seek; });
    sc.addEventListener('pointerup', () => { sc.onpointermove = null; });
    // 中间舞台上的视频：一直静音循环播放，鼠标移上去才出声，移开又静音
    if (pl.closest('#stage')) {
      const setMute = m => { v.muted = m; pm.innerHTML = ic(m ? 'mute' : 'vol', 's'); };
      const start = () => { if (tr && (v.currentTime < tr.s || v.currentTime >= tr.e)) v.currentTime = tr.s; v.play().catch(() => { }); };
      v.loop = true; setMute(true);
      if (tr) v.addEventListener('timeupdate', () => { if (v.currentTime >= tr.e - 0.03) v.currentTime = tr.s; });   // 参考视频只循环截取的那一段
      v.readyState >= 1 ? start() : v.addEventListener('loadedmetadata', start, { once: true });
      pl.addEventListener('mouseenter', () => {
        setMute(false);
        // 浏览器在页面还没被点过时不让自动出声，会把视频停掉：那就退回静音继续放
        setTimeout(() => { if (v.paused) { setMute(true); v.play().catch(() => { }); } }, 80);
      });
      pl.addEventListener('mouseleave', () => setMute(true));
    }
  });
}
const INTRO = {
  ref: ['把<em>谁</em>换进这段视频？', '放一张人物图、一段参考视频。动作、镜头和声音都跟着原片走。', ['放人物图和参考视频', '写要做什么，或点「模板」', '点「生成」']],
  fl: ['从<em>这一帧</em>，到那一帧', '给出开头和结尾的画面，中间怎么动交给模型。只给一张也可以。', ['放首帧、尾帧，至少一张', '写两帧之间发生什么', '点「生成」']],
  t2v: ['写下来，就能<em>看见</em>', '只用文字生成带声音的视频。想让人物开口，就把台词包起来。', ['写画面、动作和声音', '要说话就点「台词」', '点「生成」']],
  img: ['今天想看<em>什么画面</em>？', '文字生图，也可以放参考图来改图，最高 16MP，一次能出多张。', ['参考图可放可不放', '写画面，选比例和分辨率', '点「生成」']],
};
function resultPlaceholder(h, guide) {
  if (h && h.status !== 'done') return `<div class="pane"><div class="pane-label res"><i></i>结果</div>${errHtml(h)}</div>`;
  const m = (guide && guide.meta) || {}, ar = m.width && m.height ? `${m.width}/${m.height}` : '9/16';
  const inner = `<div class="g-in">${ic('spark', 'l')}<b>成片会出现在这里</b><span>写好提示词，点「生成」</span></div>`;
  // 有参考视频时和成片用同一套结构：上面一个量得出大小的盒子，下面留出和裁剪条一样高的空位，占位框就不会出框
  if (guide) return `<div class="pane rpane"><div class="pane-label res"><i></i>结果</div><div class="gbox"><div class="ghost" style="aspect-ratio:${ar};--arn:${m.width && m.height ? m.width / m.height : 9 / 16}">${inner}</div></div><div class="gspace"></div></div>`;
  return `<div class="pane rpane"><div class="pane-label res"><i></i>结果</div><div class="ghost gfill">${inner}</div></div>`;
}
const emptyHtml = (t, p) => `<div class="empty">${ART}<h3>${t}</h3><p>${p}</p></div>`;
const errHtml = h => `<div class="empty err">${ART}<h3>${h.status === 'cancelled' ? '这条任务已取消' : '这条任务失败了'}</h3><p>${esc(h.error || '')}</p>${h.error_raw ? `<p class="raw" title="tela 的原始报错，反馈问题时把这一行发给作者">原文：${esc(h.error_raw.slice(0, 400))}</p>` : ''}</div>`;
function introHtml() {
  const [t, p, steps] = INTRO[tab];
  return `<div class="intro"><h3>${t}</h3><p>${p}</p><ol>${steps.map((x, i) => `<li><span>${i + 1}</span>${x}</li>`).join('')}</ol></div>`;
}
// 并排时成片那一格下面留出和时间轴一样高的位置，两边的画面就一样大、上下对齐
function syncPanes() {
  const gp = $('#stage .gpane'), gt = gp && $('.gtrim', gp), rp = $('#stage .pane:not(.gpane)');
  if (rp) rp.style.removeProperty('padding-bottom');
  if (!gt || !rp) return;
  const sp = $('.gspace', rp);
  if (sp) { sp.style.height = gt.offsetHeight + 'px'; $('.stage-wrap').style.setProperty('--gsh', gt.offsetHeight + 'px'); return; }
  rp.style.setProperty('padding-bottom', (gt.offsetHeight + 12 + parseFloat(getComputedStyle(gp).paddingBottom)) + 'px', 'important');
}
addEventListener('resize', () => syncPanes());
function bindStage(guide) {
  const st = $('#stage');
  bindTrim();
  syncPanes();
  $$('[data-view]').forEach(b => b.onclick = () => { view[tab] = b.dataset.view; renderStage(); });
  bindPlayers(st, guide);
  const gv = $('video[data-guide]', st);
  if (gv && guide && guide.meta && guide.meta.duration) {
    const tr = trimOf(guide);
    gv.addEventListener('loadedmetadata', () => { gv.currentTime = tr.s; });
    gv.addEventListener('timeupdate', () => {
      if (gv.currentTime < tr.s - 0.05 || gv.currentTime > tr.e) gv.currentTime = tr.s;
      const ph = $('#ph'); if (ph) ph.style.left = gv.currentTime / tr.d * 100 + '%';
    });
  }
  const sp = $('#syncPlay');
  if (sp) sp.onclick = () => {
    const vs = $$('video', st), tr = guide ? trimOf(guide) : { s: 0 };
    // 视频本来就一直在循环播放，所以点一下就是：两边都回到开头，一起重新播
    vs.forEach(v => { v.currentTime = v.hasAttribute('data-guide') ? tr.s : 0; });
    vs.forEach(v => v.play().catch(() => { }));
  };
  const wipe = $('#wipe');
  if (wipe) {
    const base = $('#wBase'), top = $('#wTop'), bar = $('#wBar'), pane = wipe.parentNode;
    base.style.maxHeight = (pane.clientHeight - 70) + 'px'; base.style.maxWidth = (pane.clientWidth - 36) + 'px';
    const set = x => { const p = clamp(x, 0, 1) * 100; bar.style.left = p + '%'; top.style.clipPath = `inset(0 ${100 - p}% 0 0)`; };
    wipe.addEventListener('pointermove', e => { const r = wipe.getBoundingClientRect(); set((e.clientX - r.left) / r.width); });
    const tr = trimOf(guide);
    base.addEventListener('timeupdate', () => { const want = tr.s + base.currentTime; if (Math.abs(top.currentTime - want) > 0.12) top.currentTime = want; });
    base.addEventListener('play', () => top.play().catch(() => { })); base.addEventListener('pause', () => top.pause());
    base.addEventListener('click', () => base.paused ? base.play() : base.pause());
    base.play().catch(() => { });
  }
  $$('[data-full]', st).forEach(el => el.onclick = () => lightbox(el.dataset.full));
  const fb = $('#fullBtn'); if (fb) fb.onclick = () => lightbox(selItem().out);
}
function lightbox(p) {
  const el = document.createElement('div'); el.className = 'lightbox';
  el.innerHTML = (isImg(p) ? `<img src="${fileUrl(p)}">` : `<video src="${fileUrl(p)}" controls autoplay loop></video>`) + `<button class="ibtn close">${ic('x')}</button>`;
  el.onclick = e => { if (e.target === el || e.target.closest('.close')) el.remove(); };
  document.body.appendChild(el);
}

// —— 结果信息条
function renderResbar(h) {
  const bar = $('#resbar');
  if (!h || h.status !== 'done') { bar.classList.add('hidden'); $('#resMeta').classList.add('hidden'); return; }
  const r = h.result || {}, m = h.out_meta || {}, req = h.request || {}, sent = h.request_sent || {};
  const took = h.finished_at && h.started_at ? h.finished_at - h.started_at : (r.wall_ms || 0) / 1000;
  const chips = [
    !isImg(h.out) && m.duration ? ['clock', '时长', secs(m.duration)] : null,
    [isImg(h.out) ? 'image' : 'video', '尺寸', `${r.width || m.width}×${r.height || m.height}`],
    ['zap', '用时', mmss(took)],
    ['dice', '种子', req.seed === -1 ? '随机' : req.seed],
  ].filter(Boolean);
  const ckN = shortName(h.profile && h.profile.checkpoint).replace(/^minimax_h3_/, '');
  // LoRA：一个一格，带强度；超过两个时只列前两个，其余收成 +N，鼠标指上去看全部
  const los = ((h.profile && h.profile.loras) || []).filter(l => l && l.file).map(l => [shortName(l.file).replace(/^minimax_h3_/, ''), l.strength ?? 1]);
  const loAll = los.map(([n, st], i) => `${i + 1}. ${n} · ${st}`).join(String.fromCharCode(10));
  const loH = los.slice(0, 2).map(([n, st], i) => `<u class="lo" title="${esc(loAll)}"><b>${esc(n)}</b><em>LoRA${los.length > 1 ? ' ' + (i + 1) : ''} · ${st}</em></u>`).join('')
    + (los.length > 2 ? `<u class="lo more" title="${esc(loAll)}"><b>+${los.length - 2}</b><em>共 ${los.length} 个</em></u>` : '');
  const A = (ra, icn, label, title, on) => `<button class="act ${on ? 'on' : ''}" data-ra="${ra}" title="${title}">${ic(icn)}<span>${label}</span></button>`;
  $('#resMeta').innerHTML = chips.map(([i, k, v]) => `<span class="${k ? '' : 'wide'}"><b>${esc(String(v).replace(/ 秒$/, 's'))}</b><em>${k}</em></span>`).join('')
    + `<span class="wide"><u title="${esc(ckN)}"><b>${esc(ckN)}</b><em>模型</em></u>${loH}</span>`;
  $('#resMeta').classList.remove('hidden');
  bar.innerHTML = A('star', 'star', h.star ? '已收藏' : '收藏', '收藏', h.star) + A('again', 'redo', '再来', '同样参数换个种子再来一次') + A('reuse', 'copy', '复用', '把这条的参数和素材填回去')
    + (isNew() && h.status === 'done' ? A('fix', 'users', '修脸', 'FaceFix：逐帧找脸，只把脸那一块放大高清重画再贴回去，其余画面和声音不动。会排一个新任务，原片保留') : '')
    + (!isImg(h.out) ? A('frame', 'frame', '接续', '截结果的最后一帧，放进首尾帧页继续生成') : A('toref', 'send', '当人物图', '把这张图放进人物替换页的人物图'))
    + (CLOUD ? '' : A('open', 'folder', '文件夹', '打开所在文件夹')) + `<a class="act" href="${fileUrl(h.out, 1)}" title="下载">${ic('download')}<span>下载</span></a>`;
  bar.classList.remove('hidden');
  bar.onclick = e => { const b = e.target.closest('[data-ra]'); if (b) resultAction(b.dataset.ra, h); };
}
// 历史里的一条单独超分：选一个超分模型，排一个新任务
function upsMenu(x, y, h) {
  const have = CFG.upscalers || {};
  menu(x, y, UPS.map(([v, n, k]) => [n + (have[k] ? '' : '（没找到模型）'), async () => {
    const r = await api('/api/upscale', { id: h.id, name: v, params: upsParams({ ...((ST[h.tab] || S()).up), pixel: v }) });
    toast(r.ok ? `${n} 超分已排进队列，放大的会作为新的一条出现在历史里` : (r.error || '没排上'), r.ok ? 'ok' : 'err', 4200); if (r.ok) poll();
  }, 'max']));
}
// 表单弹窗：确定时返回 { 名字: 值 }（带 name 的输入框、下拉、勾选；seg 按钮组用 data-seg + data-v），取消返回 false
function formBox(title, { sub = '', html = '', ok = '确定' } = {}) {
  return new Promise(res => {
    const el = document.createElement('div'); el.className = 'ask';
    el.innerHTML = `<div class="ask-box mini form-box" role="dialog" aria-modal="true" style="width:min(560px,92vw)"><h3>${esc(title)}</h3>${sub ? `<p>${esc(sub)}</p>` : ''}${html}
      <div class="ask-foot"><button class="gbtn" data-k="x">取消</button><button class="gbtn ask-ok" data-k="ok">${esc(ok)}</button></div></div>`;
    const vals = () => { const o = {};
      $$('[name]', el).forEach(i => { o[i.name] = i.type === 'checkbox' ? i.checked : i.value; });
      $$('[data-seg]', el).forEach(g => { const b = $('button.on', g); o[g.dataset.seg] = b ? b.dataset.v : ''; }); return o; };
    const done = v => { el.remove(); removeEventListener('keydown', key, true); res(v); };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); done(false); }
      else if (e.key === 'Enter' && !e.isComposing && e.target.tagName !== 'TEXTAREA') { e.stopPropagation(); e.preventDefault(); done(vals()); } };
    el.onclick = e => {
      const sb = e.target.closest('[data-seg] button'); if (sb) { $$('button', sb.parentNode).forEach(x => x.classList.toggle('on', x === sb)); return; }
      const b = e.target.closest('[data-k]'); if (e.target === el || (b && b.dataset.k === 'x')) return done(false); if (b) done(vals()); };
    addEventListener('keydown', key, true);
    document.body.appendChild(el);
    const f = $('textarea, input', el); if (f) f.focus();
  });
}
const segHtml = (name, opts, cur) => `<div class="seg" data-seg="${name}">${opts.map(([v, n]) => `<button type="button" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
async function extendBox(h) {
  const r0 = h.request || {}, hasAudio = !!(h.out_meta && h.out_meta.audio), pics = (r0.refs || []).filter(x => /\.(png|jpe?g|webp|bmp)(:|$)/i.test(x)).length;
  const v = await formBox('续写这条视频', { ok: '开始续写',
    sub: '把这条成片的结尾交给 tela 当开头，接着往后生成，衔接处画面和声音都是连着的。做完把原片接在前面，存成一整条新的放进历史，原片保留。',
    html: `<div class="f"><div class="lb">接下来发生什么</div><textarea class="inp" name="prompt" rows="5" style="width:100%;resize:vertical">${esc(r0.prompt || '')}</textarea>
      <div class="hint">默认是原来的提示词，改成接下来的动作、台词和镜头。</div></div>
      <div class="row"><label class="f" style="flex:1"><div class="lb">往后续多长（秒）</div><input class="inp num" type="number" name="sec" min="1" max="20" step="0.5" value="5"></label>
      <div class="f" style="flex:1.4"><div class="lb">接续长度（从原片结尾拿多少当开头）</div>${segHtml('tail', [[39, '1.6 秒'], [90, '3.8 秒']], 39)}</div></div>
      <div class="row"><div class="f" style="flex:1"><div class="lb">声音</div>${segHtml('sound', [['generate', '生成'], ['none', '无声']], 'generate')}</div>
      <div class="f" style="flex:1.4"><div class="lb">&nbsp;</div><label class="chk"><input type="checkbox" name="audio" ${hasAudio ? 'checked' : 'disabled'}> 接上原片结尾的声音${hasAudio ? '' : '（原片没有声音）'}</label>
      ${pics ? `<label class="chk"><input type="checkbox" name="pics" checked> 沿用原来的 ${pics} 张人物图</label>` : ''}</div></div>
      <div class="hint">接续越长衔接越稳，但新内容占的比例小一些。画面大小跟原片一样；主模型、LoRA、采样设置都沿用这一条的。</div>` });
  if (!v) return;
  const r = await api('/api/extend', { id: h.id, params: { prompt: v.prompt, sec: +v.sec || 5, tail: +v.tail || 39, sound: v.sound || 'generate', audio: !!v.audio, pics: v.pics !== false } });
  toast(r.ok ? '续写已排进队列，接好的整条会作为新的一条出现在历史里' : (r.error || '没排上'), r.ok ? 'ok' : 'err', 4800); if (r.ok) poll();
}
async function dubBox(h) {
  const v = await formBox('重新配音', { ok: '开始配音',
    sub: '画面一帧不动（原视频直接复制，不重新编码），只按下面的描述生成新的声音。做好的作为新的一条放进历史，原片保留。',
    html: `<div class="f"><div class="lb">要什么声音</div><textarea class="inp" name="prompt" rows="5" style="width:100%;resize:vertical" placeholder="例如：雨打在石板路上，远处车流声，皮鞋脚步声由近及远。人物说话就把台词写出来。"></textarea></div>
      <div class="hint">不能和超分、二采、局部重绘、修脸、ControlNet 一起用；长视频比较占显存。</div>` });
  if (!v) return;
  if (!String(v.prompt || '').trim()) return toast('写一下要什么声音', 'err');
  const r = await api('/api/dub', { id: h.id, params: { prompt: v.prompt } });
  toast(r.ok ? '配音已排进队列，配好的会作为新的一条出现在历史里' : (r.error || '没排上'), r.ok ? 'ok' : 'err', 4800); if (r.ok) poll();
}
async function resultAction(a, h) {
  if (a === 'star') { h.star = !h.star; await api('/api/history/star', { id: h.id, star: h.star }); renderResbar(selItem()); renderDock(true); }
  if (a === 'again') {
    // 续写 / 配音出来的那条：再来 = 对原片重新做一次（弹窗里改提示词）
    const base = HIST.find(x => x.id === (h.extend_of || h.dub_of));
    if (base) return h.extend_of ? extendBox(base) : dubBox(base);
    // 修脸出来的那条：再来 = 对原片再修一次
    if (h.fix_of && HIST.some(x => x.id === h.fix_of)) { const r = await api('/api/facefix', { id: h.fix_of }); toast(r.ok ? '对原片再修一次，已排进队列' : (r.error || '没排上'), r.ok ? 'ok' : 'err', 4200); if (r.ok) poll(); return; }
    await enqueue({ tab: h.tab, request: { ...h.request, seed: -1 }, profile: h.profile, form: h.form, trim: h.trim, cut: h.cut, expand: h.expand,
      inpaint: h.inpaint || undefined, refmods: h.refmods || undefined, autofix: h.autofix || undefined, blur: typeof h.blur === 'string' ? h.blur : undefined, extras: h.extras || undefined });
  }
  if (a === 'reuse') reuse(h);
  if (a === 'fix') { const r = await api('/api/facefix', { id: h.id }); toast(r.ok ? '修脸任务已排进队列，修好的会作为新的一条出现在历史里' : (r.error || '没排上'), r.ok ? 'ok' : 'err', 4200); if (r.ok) poll(); }
  if (a === 'open') api('/api/open', { path: h.out });
  if (a === 'frame') {
    const r = await api('/api/frame', { path: h.out, at: 'last' });
    if (!r.ok) return toast(r.error, 'err');
    addItem('fl', 'first', r); switchTab('fl'); toast('末帧已放进首尾帧页的“首帧”');
  }
  if (a === 'toref') {
    const r = { path: h.out, name: shortName(h.out) + '.png', kind: 'image', meta: h.out_meta, poster: h.poster };
    addItem('ref', 'pics', r); switchTab('ref'); toast('已加入人物图');
  }
}
function reuse(h) {
  if (!h || !h.form) return;
  ST[h.tab] = fillState(h.tab, deep(h.form));
  save(); switchTab(h.tab); toast('参数和素材已填回');
}

// ================================================================== 提交
// 局部重绘
const inpOf = s => s.inp || (s.inp = { mode: '', grow: 8, feather: 12, invert: false, denoise: 1, facefix: false });
// 这次生成用不用局部重绘：'' 不用，'face' 自动找脸，'mask' 用上传的遮罩
function inpMode(o = null, t = tab) {
  const s = ST[t]; if (!isNew()) return '';
  if (t === 'img') return (s.assets.canvas || []).length ? (inpOf(s).mode === 'face' ? 'face' : 'mask') : '';
  if (t !== 'ref' || !guideOf(t) || presetOf(t).id === 'remake' || (o && (!o.video || o.pass))) return '';
  return inpOf(s).mode || '';
}
// 「更多设置」里的东西太多：按功能分标签，一次只看一类。标签只列这一页有的功能，开着的功能标签上带个小点
let moreTab = localStorage.getItem('h3tela_moretab') || 'adv';
function moreTabs(h) {
  const s = S(), has = k => h.includes(`data-s="${k}"`);
  const L = [['adv', '采样', !!(s.sampler || s.steps !== '' || s.cfg !== '' || s.shiftV !== '' || s.shiftA !== '')], ['up', '放大', !!upMode()], ['cn', 'ControlNet', !!(s.cn && s.cn.on)],
    ['win', '长视频', !!s.winOn], ['inp', '局部重绘', !!inpMode()]].filter(([k]) => has(k));
  if (!L.length) return '';
  const cur = L.some(([k]) => k === moreTab) ? moreTab : L[0][0];
  $('#sheet').dataset.mt = cur;
  return `<div class="sec mtabs" data-s="mtabs" style="--n:${L.length};--i:${L.findIndex(([k]) => k === cur)}"><span class="mt-ind"></span>${L.map(([k, n, on]) => `<button data-mtab="${k}" class="${k === cur ? 'on' : ''}">${n}${on ? '<i></i>' : ''}</button>`).join('')}</div>`;
}
const segKey = g => g.id || (([...(g.querySelector('button') || { attributes: [] }).attributes].find(a => a.name.startsWith('data-')) || {}).name);
function segSnap(box) {
  const sh = $('#sheet'), open = sheetKey && !sh.classList.contains('hidden'), m = new Map();
  if (!open) return null;
  box.querySelectorAll('.seg').forEach(g => { const k = segKey(g), on = g.querySelector('button.on'); if (k && on && !m.has(k)) m.set(k, { l: on.offsetLeft, t: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight, v: on.outerHTML }); });
  return { m, h: sh.offsetHeight };
}
function segFlip(box, f) {
  if (!f || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const sh = $('#sheet'); let moved = null;
  box.querySelectorAll('.seg').forEach(g => {
    const k = segKey(g), on = g.querySelector('button.on'), o = k && f.m.get(k);
    if (!on || !o || o.v === on.outerHTML || (o.l === on.offsetLeft && o.t === on.offsetTop)) return;
    const gh = document.createElement('i'); gh.className = 'seg-ghost'; g.appendChild(gh);
    Object.assign(gh.style, { left: on.offsetLeft + 'px', top: on.offsetTop + 'px', width: on.offsetWidth + 'px', height: on.offsetHeight + 'px' });
    on.classList.add('gh');
    const a = gh.animate([{ transform: `translate(${o.l - on.offsetLeft}px, ${o.t - on.offsetTop}px)`, width: o.w + 'px', height: o.h + 'px' }, { transform: 'none', width: on.offsetWidth + 'px', height: on.offsetHeight + 'px' }],
      { duration: 300, easing: 'cubic-bezier(.3,1.2,.4,1)' });
    a.onfinish = a.oncancel = () => { gh.remove(); on.classList.remove('gh'); };
    moved = moved || g;
  });
  if (!moved) return;
  // 这组选项后面的内容淡入
  const f0 = moved.closest('.f') || moved;
  let n = f0.nextElementSibling; const fade = [...f0.children].filter(x => x !== moved && x.compareDocumentPosition(moved) & Node.DOCUMENT_POSITION_PRECEDING);
  while (n) { fade.push(n); n = n.nextElementSibling; }
  fade.forEach(x => x.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'ease-out' }));
  const h1 = sh.offsetHeight;
  if (h1 !== f.h) sh.animate([{ height: f.h + 'px' }, { height: h1 + 'px' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
// 切标签不重画整个面板：滑块移过去，弹层高度平滑变化，新内容淡入
function switchMoreTab(btn) {
  const k = btn.dataset.mtab, sh = $('#sheet'), bar = btn.parentNode;
  if (k === sh.dataset.mt) return;
  moreTab = k; localStorage.setItem('h3tela_moretab', k);
  const btns = [...bar.querySelectorAll('[data-mtab]')], h0 = sh.offsetHeight;
  bar.style.setProperty('--i', btns.indexOf(btn));
  btns.forEach(b => b.classList.toggle('on', b === btn));
  sh.dataset.mt = k;
  const h1 = sh.offsetHeight, sec = sh.querySelector(`.sec[data-s="${k}"]`);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (h0 !== h1) sh.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
  if (sec) sec.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
}
function inpaintSec() {
  const s = S(), I = inpOf(s), on = inpMode(), img = tab === 'img';
  if (!isNew() || (img ? !(s.assets.canvas || []).length : !(tab === 'ref' && guideOf()))) return '';
  if (tab === 'ref' && presetOf().id === 'remake') return '';
  const modes = img ? [['mask', '上传遮罩'], ['face', '自动找脸']] : [['', '关'], ['face', '自动找脸'], ['mask', '上传遮罩']];
  return `<div class="sec" data-s="inp"><div class="sec-h">局部重绘</div>
    <div class="f"><div class="seg">${modes.map(([v, n]) => `<button data-inp="${v}" class="${on === v ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="hint">${on ? (img ? '底图' : '参考视频') + '当底片：只重画' + (on === 'face' ? '脸的位置（生成前自动逐帧找脸做遮罩）' : '遮罩里白色的地方') + '，其余画面原样保留。提示词只写重画的那一块要变成什么样。' + (img ? '' : '声音选“原片声音”就沿用底片的声音。') : '打开后参考视频变成底片：只改圈出来的那一块（比如只重画脸、只换一件衣服），其余画面一帧不动。'}</div></div>
    ${on ? `<div class="f"><div class="lb">重画强度<span class="val num" id="inpDV">${(+I.denoise).toFixed(2)}</span></div><input type="range" min="0.3" max="1" step="0.05" value="${I.denoise}" id="inpD">
      <div class="hint">1 = 完全重画。0.55–0.75 会留住底片原来的结构和神态，适合修脸。</div></div>
    <div class="row"><label class="f" style="flex:1"><div class="lb">遮罩外扩 px</div><input class="inp num" type="number" min="0" max="256" id="inpG" value="${I.grow}"></label>
      <label class="f" style="flex:1"><div class="lb">边缘羽化 px</div><input class="inp num" type="number" min="0" max="256" id="inpF" value="${I.feather}"></label></div>
    ${on === 'mask' ? `<div class="sec-h" style="margin-top:10px">反转遮罩<span class="grow"></span><button class="toggle ${I.invert ? 'on' : ''}" id="inpInv"></button></div><div class="hint" style="margin:-6px 0 10px">遮罩画的是要保留的地方时打开。</div>` : ''}
    <div class="sec-h" style="margin-top:10px">脸部修复 FaceFix<span class="grow"></span><button class="toggle ${I.facefix ? 'on' : ''}" id="inpFF"></button></div>
    <div class="hint" style="margin:-6px 0 0">只把遮罩那一块裁出来放大、高清重画，再无缝贴回去。脸小、脸糊的成片用它修，比整幅重画快好几倍。</div>` : ''}</div>`;
}
// —— 0.5.20 的新功能：dial、ControlNet、放大（latent 二采 / 像素超分）
function dialBlock() {
  if (!cap('dial')) return '';
  const s = S();
  return `<div class="f"><div class="lb">Dial 风格引导<span class="val num">${s.dials.length || ''}</span></div>
    ${s.dials.map((d, i) => `<div class="lora"><div class="lora-top"><b data-dpick="${i}" title="${esc(d.file || '')} · 点击换一个">${d.file ? esc(shortName(d.file)) : '选择 dial…'}</b><button class="lmode" data-dhold="${i}" title="锁定：别的 dial 会避开这个方向，几个 dial 一起用时互不抵消">${d.hold ? '锁定' : '不锁定'}</button><button class="mini-x" data-ddel="${i}">${ic('x', 's')}</button></div>
      <div class="rng"><input type="range" min="-2" max="2" step="0.05" value="${d.strength}" data-dstr="${i}"><output class="num">${(+d.strength).toFixed(2)}</output></div></div>`).join('')}
    <button class="addrow" id="addDial">${ic('plus', 's')}添加 dial</button>
    <div class="hint">dial 是社区做的小方向文件（一个向量，不是 LoRA），把提示词的理解往某个风格推一点，不用训练、几乎不占时间。放在 models/dials（或 loras/dials）。强度可以是负数，往反方向推。</div></div>`;
}
async function pickDial(anchor, idx) {
  await refreshModels(true);
  const L = CFG.dials || [];
  if (!L.length) return toast('模型目录里还没有 dial 文件。放进 models/dials（或 models/loras/dials）后再点', 'info', 5200);
  const s = S();
  popover(anchor, { items: L.map(x => ({ value: x.file, title: x.name, sub: `${x.mb} MB · ${x.file.split('/').slice(0, -1).join('/')}` })), value: idx === null ? null : s.dials[idx].file, placeholder: `搜索 ${L.length} 个 dial`,
    onPick: v => { if (idx === null) s.dials.push({ file: v, strength: 1, hold: false }); else s.dials[idx].file = v; save(); renderInspector(); } });
}
const cnBlocked = (s = S()) => s.winOn && refFrames() > +s.winFrames ? '开了长视频分窗口，tela 的 ControlNet 不支持分窗口。关掉分窗口，或把时长缩到一个窗口以内' : inpMode() ? '开了局部重绘，tela 的 ControlNet 不能和它一起用' : '';
function cnSec() {
  if (!cap('cn') || TABS[tab].image) return '';
  const s = S(), C = s.cn, L = CFG.controlnets || [], f = L.find(x => x.file === C.file) || L[0];
  let h = `<div class="sec" data-s="cn"><div class="sec-h">ControlNet 结构控制<span class="grow"></span><button class="toggle ${C.on ? 'on' : ''}" id="cnT"></button></div>`;
  h += `<div class="hint" style="margin:-6px 0 10px">用深度图、骨骼图或边缘线稿控制画面结构和动作（Fun ControlNet-Union v2）。多占约 4 GB 显存。</div>`;
  const bl = C.on ? cnBlocked() : '';
  h += `${bl ? `<div class="hint warn">${bl}。</div>` : ''}<div class="sec-body ${C.on ? '' : 'dim'}">
    <div class="f"><button class="picker" id="cnPick"><div class="t"><b>${f ? esc(f.name) : '没有 ControlNet 模型'}</b><span>${f ? `${f.mb} MB · ${esc(f.file.split('/').slice(0, -1).join('/'))}` : '放进 models/model_patches：minimax_h3_fun_controlnet_union_2.0_pruned（int8 或 bf16）'}</span></div>${ic('chevD')}</button></div>
    ${tab === 'ref' ? `<div class="f"><div class="lb">控制素材</div><div class="seg">${[['edges', '参考视频的边缘'], ['file', '自己放']].map(([v, n]) => `<button data-cnsrc="${v}" class="${C.src === v ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="hint">${C.src === 'edges' ? '生成前自动把截好的参考片段转成边缘线稿（近似 Canny），人物轮廓和镜头构图会跟原片走。' : '在左边「ControlNet 控制素材」里放深度、骨骼或边缘的图片 / 视频。'}</div></div>` : `<div class="hint">在左边「ControlNet 控制素材」里放深度、骨骼或边缘的图片 / 视频。</div>`}
    <div class="f"><div class="lb">强度<span class="val num" id="cnSV">${(+C.strength).toFixed(2)}</span></div><input type="range" min="0" max="2" step="0.05" value="${C.strength}" id="cnS"></div>
    <div class="row"><label class="f" style="flex:1"><div class="lb">从<span class="val num" id="cnAV">${(+C.start).toFixed(2)}</span></div><input type="range" min="0" max="1" step="0.05" value="${C.start}" id="cnA"></label>
      <label class="f" style="flex:1"><div class="lb">到<span class="val num" id="cnBV">${(+C.end).toFixed(2)}</span></div><input type="range" min="0" max="1" step="0.05" value="${C.end}" id="cnB"></label></div>
    <div class="hint">从 / 到是采样进度：0–0.75 表示只在前 3/4 的步数里起作用，后面放开让细节自由一点。官方示例用强度 1.5、0–0.75。</div></div></div>`;
  return h;
}
async function pickCn(anchor) {
  await refreshModels(true);
  const L = CFG.controlnets || [];
  if (!L.length) return toast('models/model_patches 里没有 H3 的 ControlNet。要放 minimax_h3_fun_controlnet_union_2.0_pruned（int8 或 bf16）', 'info', 6000);
  popover(anchor, { items: L.map(x => ({ value: x.file, title: x.name, sub: `${x.mb} MB · ${x.file.split('/').slice(0, -1).join('/')}` })), value: S().cn.file, placeholder: '搜索 ControlNet', onPick: v => { S().cn.file = v; save(); renderInspector(); } });
}
const UPS = [['relayvsr', 'RelayVSR ×2', 'relayvsr-x2', 'relayvsr_x2_lightx2v_int8_convrot.safetensors + vae/relayvsr_flash_vae_x2_fp32.safetensors'], ['relayvsr-x4', 'RelayVSR ×4', 'relayvsr-x4', 'relayvsr_x4_int8_convrot.safetensors + vae/relayvsr_flash_vae_x4_fp32.safetensors'],
  ['seedvr2', 'SeedVR2 3B', 'seedvr2', 'Comfy-Org 版 seedvr2_3b_fp16.safetensors + vae/seedvr2_ema_vae_fp16（numz 插件版和 gguf 不行）'], ['seedvr2-7b', 'SeedVR2 7B', 'seedvr2-7b', 'Comfy-Org 版 seedvr2_7b_fp16.safetensors + vae/seedvr2_ema_vae_fp16（numz 插件版和 gguf 不行）'],
  ['seedvr2-7b-sharp', 'SeedVR2 7B sharp', 'seedvr2-7b-sharp', 'Comfy-Org 版 seedvr2_7b_sharp_fp16.safetensors + vae/seedvr2_ema_vae_fp16（numz 插件版和 gguf 不行）']];
function upMode(s = S(), t = tab) { const m = s.up.mode; return m === 'latent' && cap('lup') && !TABS[t].image ? 'latent' : m === 'pixel' && cap('ups') ? 'pixel' : ''; }
function upBlocked(s = S()) {
  if (upMode(s) !== 'latent') return '';
  if (presetOf().id === 'remake') return 'Viggle Remake 不能用 latent 二采（tela 不支持）';
  if (tab === 'ref' && s.audio === 'forced' && s.audioWin.on) return '开了「原片声音只锁一段」，不能同时用 latent 二采';
  return '';
}
// 超分的倍数和名字
const upsMul = v => v.includes('x4') ? 4 : 2;
// 超分模型和细调参数（「超分」和「二采后接着超分」共用）
function upsBody(U, base) {
  const have = CFG.upscalers || {}, mul = upsMul(U.pixel), relay = U.pixel.startsWith('relayvsr');
  let h = `<div class="f"><div class="seg grid-ups">${UPS.map(([v, n, k]) => `<button data-upp="${v}" class="${U.pixel === v ? 'on' : ''}" title="${n}${have[k] ? '' : '：模型目录里没有这个模型'}">${v === 'seedvr2-7b-sharp' ? '7B sharp' : n}${have[k] ? '' : '<em>缺模型</em>'}</button>`).join('')}</div>
    ${(() => { const it = UPS.find(x => x[0] === U.pixel) || UPS[0]; return have[it[2]] ? '' : `<div class="hint warn">模型目录里没找到 ${it[1]} 的模型：${esc(it[3])}，放在 diffusion_models 或 upscale_models（可以放子文件夹）。</div>`; })()}</div>`;
  if (relay) h += `<div class="f"><div class="lb">细节强度<span class="val num" id="upDV">${U.detail === '' ? '1.00' : (+U.detail).toFixed(2)}</span></div><input type="range" min="0" max="1" step="0.05" value="${U.detail === '' ? 1 : U.detail}" id="upD"></div>`;
  if (relay && !TABS[tab].image) h += `<div class="f"><div class="lb">关键帧间隔<span class="val num">${U.interval === '' ? '15（默认）' : U.interval + ' 帧'}</span></div><div class="row"><div class="seg" style="flex:1">${[['', '默认'], [8, '8'], [15, '15'], [30, '30']].map(([v, n]) => `<button data-uint="${v}" class="${String(U.interval) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div><input class="inp num" type="number" min="1" max="120" id="upI" value="${U.interval}" placeholder="15" style="width:74px;flex:none"></div>
      <div class="hint">视频超分每隔这么多帧取一帧做参照。小一些画面前后更稳，但更慢。</div></div>`;
  if (!relay) h += `<div class="f"><div class="lb">颜色校正</div><div class="seg">${[['lab', 'Lab（默认）'], ['wavelet', '小波'], ['adain', 'AdaIN'], ['off', '关']].map(([v, n]) => `<button data-ucf="${v}" class="${(U.cfix || 'lab') === v ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="hint">把放大后的颜色拉回原片，防止偏色。小波保细节更多，AdaIN 只对整体色调；关掉就完全按模型输出。</div></div>
    <div class="f"><div class="lb">分块解码</div><div class="seg">${[[0, '自动'], [512, '512'], [768, '768'], [1024, '1024']].map(([v, n]) => `<button data-utile="${v}" class="${+U.tile === v ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="hint">放大后的画面按这么大的块分开解码。显存不够、放大到 4K 爆显存时选小一点；自动一般就行。</div></div>`;
  h += `<div class="hint">${base ? `放大 ${mul} 倍：${base[0]} × ${base[1]} → <b class="num">${base[0] * mul} × ${base[1] * mul}</b>。` : `放大 ${mul} 倍。`}声音不动。RelayVSR 快；SeedVR2 慢一些、修得更多，7B sharp 比 7B 更锐利。</div>`;
  return h;
}
// 交给后台的超分设置（只带和所选模型有关的）
function upsParams(U) {
  const o = { name: U.pixel || 'relayvsr' };
  if (o.name.startsWith('relayvsr')) { o.detail = U.detail; o.interval = U.interval; }
  else { o.cfix = U.cfix || 'lab'; o.tile = +U.tile || 0; }
  return o;
}
function upSec() {
  const T = TABS[tab], s = S(), U = s.up, canL = cap('lup') && !T.image, canP = cap('ups');
  if (!canL && !canP) return '';
  const mode = upMode(), modes = [['', '关'], ...(canL ? [['latent', 'latent 二采']] : []), ...(canP ? [['pixel', '超分']] : [])];
  let h = `<div class="sec" data-s="up"><div class="sec-h">放大</div><div class="f"><div class="seg">${modes.map(([v, n]) => `<button data-upm="${v}" class="${mode === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  if (!mode) return h + `<div class="hint">latent 二采：先按上面的分辨率出片，把 latent 直接放大，再在大尺寸上接着采样，补细节（和 ComfyUI 的二采一样）。超分：出片后用 RelayVSR / SeedVR2 把画面放大，不再采样。二采里还可以打开「二采后接着超分」，两样都要。</div></div></div>`;
  h += '</div>';
  const sz = currentSize(), m = /^(\d+)x(\d+)$/.exec(sz.size || '');
  if (mode === 'latent') {
    const L = CFG.latent_upscalers || [], f = L.find(x => x.file === U.file) || L[0], bl = upBlocked();
    const sc = +U.scale || 1.5, fin = m ? `${Math.round(m[1] * sc / 32) * 32} × ${Math.round(m[2] * sc / 32) * 32}` : `约 ×${sc}`;
    h += `${bl ? `<div class="hint warn">${bl}。</div>` : ''}
      <div class="f"><button class="picker" id="lupPick"><div class="t"><b>${f ? esc(f.name) : '没有 latent 放大模型'}</b><span>${f ? `${f.mb} MB · latent_upscale_models` : '把 minimax_h3_latent_upscaler_3d_bf16.safetensors 放进 models\\latent_upscale_models（没有这个文件夹就新建），重开软件。网盘「附加模型包 / models」里有'}</span></div>${ic('chevD')}</button></div>
      <div class="f"><div class="lb">放大倍数<span class="val num">${m ? `${m[1]} × ${m[2]} → ` : ''}${fin}</span></div><div class="row"><div class="seg" style="flex:1">${[1.25, 1.5, 1.75, 2].map(v => `<button data-lsc="${v}" class="${sc === v ? 'on' : ''}">×${v}</button>`).join('')}</div><input class="inp num" type="number" min="1" max="4" step="0.05" id="lupSc" value="${sc}" style="width:74px"></div></div>
      <div class="f"><div class="lb">二采方式</div><div class="seg">${[['split', '分段续采'], ['refine', '整片重采'], ['up', '只放大']].map(([v, n]) => `<button data-lmd="${v}" class="${U.lmode === v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    if (U.lmode === 'split') {
      const s1 = +U.s1 > 0 ? +U.s1 : Math.max(1, stepsOf() - 1), s2 = +U.s2 > 0 ? +U.s2 : 1;
      h += `<div class="row" style="margin-top:8px"><label class="f" style="flex:1"><div class="lb">一采步数（小图）</div><input class="inp num" type="number" min="1" id="lupS1" value="${U.s1}" placeholder="${Math.max(1, stepsOf() - 1)}"></label>
        <label class="f" style="flex:1"><div class="lb">二采步数（大图）</div><input class="inp num" type="number" min="1" id="lupS2" value="${U.s2}" placeholder="1"></label></div>
        <div class="hint">同一张 ${s1 + s2} 步的 sigma 表切成两段：前 ${s1} 步在小尺寸跑，放大 latent 后在大尺寸跑剩下的 ${s2} 步。总时间比直接出大图短很多。tela 示例是 2+1、3+1。</div>`;
    } else if (U.lmode === 'refine') {
      h += `<div class="f" style="margin-top:8px"><div class="lb">重采强度 denoise<span class="val num" id="lupDV">${(+U.denoise).toFixed(2)}</span></div><input type="range" min="0.2" max="0.9" step="0.05" value="${U.denoise}" id="lupD">
        <div class="hint">小图完整跑完，放大后加回这么多噪声，在大尺寸上从头精修一遍。越大细节改得越多，也越容易改掉动作和脸；tela 示例用 0.55。时间约是分段续采的两倍。</div></div>`;
    } else h += `<div class="hint" style="margin-top:8px">只用放大模型把 latent 放大，不再采样。最快，但细节靠放大模型猜。</div>`;
    h += `</div>${s.winOn ? `<div class="hint warn">长视频分窗口配 latent 二采还没验证过。</div>` : ''}`;
    // 二采后接着超分：tela 不让两样在同一次里跑，分两段——先出二采的片子，完成后自动排一条超分
    if (canP) {
      const lw = m ? [Math.round(m[1] * sc / 32) * 32, Math.round(m[2] * sc / 32) * 32] : null;
      h += `<div class="f up-chain"><div class="sec-h" style="margin:0">二采后接着超分<span class="grow"></span><button class="toggle ${U.chain ? 'on' : ''}" id="upChainT"></button></div>
        ${U.chain ? `<div class="hint">分两段跑：先出二采的片子（${lw ? `${lw[0]} × ${lw[1]}` : '二采尺寸'}），跑完自动排一条超分，显存先放掉再放大。两条都会留在历史里。</div>${upsBody(U, lw)}`
          : `<div class="hint">打开后二采跑完自动再超分一次，最后是 ${m ? `<b class="num">${m[1]} × ${m[2]} → ${lw[0]} × ${lw[1]} → ${lw[0] * upsMul(U.pixel)} × ${lw[1] * upsMul(U.pixel)}</b>` : '三段尺寸'}。</div>`}</div>`;
    }
    h += `</div>`;
  } else {
    h += upsBody(U, m ? [+m[1], +m[2]] : null) + `<div class="hint">历史记录里的成片也能单独超分（右键菜单），用这里的设置。</div></div>`;
  }
  return h;
}
async function pickLup(anchor) {
  await refreshModels(true);
  const L = CFG.latent_upscalers || [];
  if (!L.length) return toast('models/latent_upscale_models 里没有 H3 的 latent 放大模型', 'info', 5200);
  popover(anchor, { items: L.map(x => ({ value: x.file, title: x.name, sub: `${x.mb} MB` })), value: S().up.file, placeholder: '搜索放大模型', onPick: v => { S().up.file = v; save(); renderInspector(); } });
}
// 生成时带给后台的新功能参数（后台换成完整路径再交给 tela）
function extrasOf(s = S(), pr = presetOf()) {
  const ex = {};
  const um = upMode(s);
  if (um === 'latent') {
    if (upBlocked(s)) throw new Error(upBlocked(s));
    const L = CFG.latent_upscalers || [], f = (L.find(x => x.file === s.up.file) || L[0] || {}).file;
    if (!f) throw new Error('latent 二采：模型目录的 latent_upscale_models 里没有 H3 的 latent 放大模型');
    const U = s.up, o = { file: f, scale: +U.scale || 1.5, mode: U.lmode };
    if (U.lmode === 'split') {
      o.s1 = +U.s1 > 0 ? Math.round(+U.s1) : Math.max(1, stepsOf() - 1); o.s2 = +U.s2 > 0 ? Math.round(+U.s2) : 1;
      if (U.split) o.split = +U.split;
      if (pr.knots || s.steps !== '') o.knots = knotsForN(o.s1 + o.s2);
    } else if (U.lmode === 'refine') o.denoise = +U.denoise || 0.55;
    ex.lup = o;
    if (s.up.chain && cap('ups')) ex.ups = { ...upsParams(s.up), after: true };
  } else if (um === 'pixel') ex.ups = upsParams(s.up);
  if (cap('cn') && !TABS[tab].image && s.cn.on) {
    const bl = cnBlocked(s); if (bl) throw new Error('ControlNet：' + bl);
    const L = CFG.controlnets || [], f = (L.find(x => x.file === s.cn.file) || L[0] || {}).file;
    if (!f) throw new Error('ControlNet：models/model_patches 里没有 H3 的 ControlNet 模型');
    const edges = tab === 'ref' && s.cn.src === 'edges', media = edges ? 'edges' : ((s.assets.control || [])[0] || {}).path;
    if (edges && !guideOf()) throw new Error('ControlNet 选了「参考视频的边缘」，先放一段参考视频');
    if (!media) throw new Error('ControlNet：先在左边放一张控制图或一段控制视频');
    ex.cn = { file: f, strength: +s.cn.strength, start: +s.cn.start, end: +s.cn.end, media };
  }
  if (cap('dial')) { const d = s.dials.filter(x => x.file).map(x => ({ file: x.file, strength: +x.strength, hold: !!x.hold })); if (d.length) ex.dials = d; }
  return Object.keys(ex).length ? ex : null;
}
function buildJobs(o = null) {          // o = 分镜 md 的一块：提示词、用哪几张图、取视频的哪一段都由它定，其余用页面设置
  const T = TABS[tab], s = S(), pr = presetOf();
  if (!o) {
    const miss = T.need(s); if (miss) throw new Error(miss);
    if (!s.prompt.trim()) throw new Error('先写提示词');
  }
  const prof = profileOf();
  if (!prof.checkpoint) throw new Error('没有找到主模型，检查设置里的模型目录');
  for (const l of presetLoras()) if (!l.file) throw loraMissErr(pr, l.want);
  const req = { prompt: o ? o.prompt : s.prompt.trim() };
  const nVids = tab === 'ref' ? Math.min((s.assets.vids || []).length, slotMax(T.slots.find(x => x.key === 'vids') || {})) : 0;
  if (nVids && !guideOf() && !o) throw new Error('附加参考视频要和中间的参考视频一起用：先放一段参考视频');
  if (s.neg.trim()) req.prompt_neg = s.neg.trim();
  let trim = null, cut = null;
  const inpOn = inpMode(o), I = inpOf(s);
  if (inpOn === 'mask' && !(s.assets.mask || [])[0]) throw new Error('局部重绘：先在左边放一张遮罩（白色 = 要重画的地方），或改成“自动找脸”');
  if (tab === 'fl') {
    if (s.assets.first[0]) req.first_frame = s.assets.first[0].path;
    if (s.assets.last[0]) req.last_frame = s.assets.last[0].path;
  } else {
    const refs = [];
    T.slots.forEach(sl => s.assets[sl.key].forEach((x, i) => {
      if (i >= slotMax(sl) || sl.plain) return;             // 换回旧引擎后，多出来的音频不发；遮罩、底图不算参考素材
      if (inpOn && sl.kind === 'video') return;             // 局部重绘：参考视频当底片用，不再当参考
      if (o && sl.key === 'pics' && o.pics && !o.pics.includes(i + 1)) return;
      if (o && sl.kind === 'video' && (!o.video || o.pass)) return;
      if (sl.key === 'vids') return refs.push(x.path + (x.mp ? ':' + x.mp : '') + (T.window && s.winOn && x.win ? ':w' + x.win : ''));
      // 参考图：读入大小（match 是 tela 默认，不用写）、只给文本编码器看（:prompt，Remake 不支持）
      if (sl.key === 'pics' && cap('refsz')) return refs.push(x.path + (s.refSize === 'max' ? ':max' : '') + (x.promptOnly && pr.id !== 'remake' ? ':prompt' : ''));
      refs.push(x.path);
    }));
    if (pr.id === 'remake' && isNew()) {                    // Viggle Remake：参考视频在前当画布，人物图 / RefMod 在后当角色表
      if (!guideOf() || !(s.assets.pics.length || (s.refmods || []).some(x => x.name))) throw new Error('Viggle Remake 要一段参考视频，加至少一张人物图（或一个 RefMod）');
      const isV = p => /\.(mp4|mov|mkv|webm|avi|m4v)(:|$)/i.test(p); refs.sort((a, b) => isV(b) - isV(a));
    }
    if (refs.length) req.refs = refs;
    if (o && o.first && s.assets.pics[o.first - 1]) req.first_frame = s.assets.pics[o.first - 1].path;
  }
  const g = tab === 'ref' && (o ? (o.video && guideOf() ? { ...guideOf(), trim: { s: o.video.s, e: o.video.e } } : null) : guideOf());
  if (g && o && o.pass) trim = { path: g.path, start: o.video.s, end: o.video.e };
  else if (g) {
    // 参考片段按「要生成的帧数」截（比选区多出不到一秒），成片按实际长度输出，不裁切
    const tr = trimOf(g), need = trimFrames(g) / FPS;
    trim = { path: g.path, start: tr.s, end: Math.min(tr.d, tr.s + need + 0.05), need };
  }
  const sz = currentSize(); if (sz.size) req.size = sz.size;
  if (!T.image) req.frames = o ? (g ? trimFrames(g) : framesFor(o.len)) : refFrames();
  // 选的整秒数和 H3 实际帧数对不上时，按实际生成的长度出片，不裁切（界面上仍显示选的整秒）
  if (T.audio) req.audio = (o && o.audio) || s.audio;
  if (req.audio === 'forced' && Math.min((s.assets.audio || []).length, 3) > 1 && slotMulti(T.slots.find(x => x.key === 'audio') || {})) req.audio = 'generate';   // 多段音频参考时 tela 不接受原片声音
  if (g && nVids && req.audio === 'forced' && !(s.assets.audio || []).length) req.audio = 'generate';   // 多段参考视频：tela 不知道该照搬哪一段的声音
  if (!g && req.audio === 'forced' && (o || !(s.assets.audio || []).length)) req.audio = 'generate';   // 没有参考视频（也没放音频参考）就没有原声可用，tela 会直接报错；改成生成声音
  if (tab === 'ref' && req.audio === 'forced' && s.audioWin.on && cap('audio_win')) {        // 原片声音只锁一段
    const a = Math.max(0, +s.audioWin.s || 0), b = s.audioWin.e === '' ? req.frames / FPS : +s.audioWin.e;
    if (!(b > a)) throw new Error('原片声音只锁一段：结束时间要比开始晚');
    req.audio = `forced:${a.toFixed(2)}s-${Math.min(b, req.frames / FPS).toFixed(2)}s`;
  }
  // 分镜 md 的块：写了 @continue / 不分段就照写的来；没写的跟页面上的开关
  if (T.window && (o && o.win != null ? o.win : s.winOn)) { req.window_frames = +((o && o.winFrames) || s.winFrames); req.window_overlap = +((o && o.winOverlap) || s.winOverlap); }
  const sampler = s.sampler || pr.sampler; if (sampler) req.sampler = sampler;
  const cfg = s.cfg !== '' ? s.cfg : pr.cfg; if (cfg !== undefined && cfg !== '') req.cfg = +cfg;
  // tela 分窗口时不支持 CFG 大于 1：片段比一个窗口长就固定用 1
  if (req.window_frames && req.frames > req.window_frames) req.cfg = 1;
  const opts = [];
  if (req.window_frames && isNew()) { const wb = MULTISTEP.includes(sampler) ? 'pin' : '';  /* 衔接方式用 tela 默认（自动）；多步采样器只能用接续 */ if (wb) req.window_blend = wb; }
  if (sampler === 'piflow') { if (s.steps !== '') req.steps = +s.steps; }
  else if (pr.steps && !pr.knots) req.steps = s.steps !== '' && +s.steps > 0 ? Math.round(+s.steps) : pr.steps;   // 这类预设只给步数，sigma 表由 tela 按 shift 生成
  else { const kn = stepKnots(); if (kn) opts.push('knots=' + kn); }
  if (pr.shift || (isNew() && (s.shiftV !== '' || s.shiftA !== ''))) {       // sigma 偏移：视频 / 音频，留空的那个跟预设（tela 默认 12/3）
    const [dv, da] = (pr.shift || '12/3').split('/'), v = +s.shiftV > 0 ? +s.shiftV : +dv, a = +s.shiftA > 0 ? +s.shiftA : +da;
    opts.push(`shift=${v}/${a}`);
  }
  if (pr.opts) opts.push(...pr.opts);
  if (cap('guide') && +(req.cfg ?? cfg ?? 1) > 1) { if (s.guide) opts.push('guidance=' + s.guide); if (s.slg) opts.push('slg=' + s.slg); }
  if (opts.length) req.options = opts;
  const extras = extrasOf(s, pr);
  const n = T.image ? s.count : 1, seed0 = s.seedLock ? +s.seed : -1;
  return Array.from({ length: n }, (_, i) => ({ tab, request: { ...req, seed: seed0 === -1 ? -1 : seed0 + i }, profile: prof, form: o ? { ...deep(s), prompt: o.prompt, autoFill: false } : deep(s), trim, cut, expand: !o && !!(s.autoFill && canFill()), looks: looksOf(tab),
    autofix: !o && tab === 'ref' && isNew() && !inpOn && !!s.autoFix,
    inpaint: inpOn ? { mode: inpOn, mask: inpOn === 'mask' ? s.assets.mask[0].path : '', canvas: tab === 'img' ? s.assets.canvas[0].path : '', grow: +I.grow || 0, feather: +I.feather || 0, invert: !!I.invert, denoise: +I.denoise || 1, facefix: !!I.facefix } : null,
    refmods: isNew() ? (s.refmods || []).filter(x => x.name).map(x => ({ name: x.name, strength: +x.strength, copies: +x.copies || 1 })) : [],
    blur: (!inpOn && tab === 'ref' && g && !(o && o.pass) && (o && o.blur != null ? o.blur : s.faceBlur)) || null, extras }));
}
async function enqueue(job) {
  const r = await api('/api/jobs', job);
  if (!r.ok) { toast(r.error, 'err'); return false; }
  return true;
}
async function submit() {
  if (MDM && tab === 'ref') return runShotMd();
  armSound();
  let jobs;
  try { jobs = buildJobs(); } catch (e) {
    if (!e.box || !(await refreshModels(true))) return jobErr(e);          // 缺 LoRA：先重新扫一遍模型目录，刚放进去的也认得到
    renderInspector();
    try { jobs = buildJobs(); } catch (e2) { return jobErr(e2); }
  }
  if (!(await askWinSplit(jobs, () => ''))) return;
  const bck = (CFG.checkpoints || []).find(c => c.path === ckptOf());
  if (bck && bck.bad) return toast(`tela 读不了这个主模型：${shortName(bck.name)}。tela 只能加载剪枝版，点下面的模型按钮换一个带 pruned 的。`, 'err', 7000);
  if (SETTINGS.notify && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
  let ok = 0; for (const j of jobs) if (await enqueue(j)) ok++;
  if (ok) toast(ok > 1 ? `${ok} 个任务已加入队列` : (STATUS.current ? '已加入队列，前面还有任务' : '开始生成'), 'info');
  poll();
}

// ================================================================== 状态与进度
const STEPS = ['加载模型', '编码', '采样', '解码'];
// 预估这次生成要多久：按「帧数 × 像素 × 步数」的工作量，拿最近跑完的同类任务的速度来算（同尺寸的优先）
const reqSteps = r => { const k = (r.options || []).find(o => String(o).startsWith('knots=')); return k ? Math.max(1, k.slice(6).split(',').length - 1) : (+r.steps || 8); };
const pxOf = sz => { const m = /^(\d+)x(\d+)$/.exec(sz || ''); return m ? m[1] * m[2] / 1e6 : null; };
function estimate(job) {
  const done = HIST.filter(h => h.status === 'done' && h.tab === job.tab && h.result && h.result.wall_ms && h.render_started && pxOf(h.request.size));
  if (!done.length) return null;
  const work = (frames, size, steps) => frames * pxOf(size) * steps * Math.pow(frames * pxOf(size), 0.3);   // 画面越大、帧越多，注意力越贵，略高于线性（按本机历史回测定的 0.3）
  const jp = pxOf(job.size), jsteps = job.steps || 8;
  if (!jp || !job.frames) return null;
  const kind = h => !!h.request.window_frames === !!job.windowed;
  const pool = [...new Set([...done.filter(h => kind(h) && h.request.size === job.size), ...done.filter(kind), ...done])].slice(0, 4);
  // 采样（dit）跟工作量成正比；其余（读素材、编码、解码、写文件）按同类任务的平均值算
  const dit = h => (h.result.dit_ms || h.result.sample_ms || 0) / 1000 || (h.finished_at - h.render_started) * 0.8;
  const rate = pool.reduce((a, h) => a + dit(h) / work(h.request.frames, h.request.size, reqSteps(h.request)), 0) / pool.length;
  const rest = pool.reduce((a, h) => a + Math.max(0, (h.finished_at - h.render_started) - dit(h)) / h.request.frames, 0) / pool.length;
  const total = rate * work(job.frames, job.size, jsteps) + rest * job.frames;
  const r = pool[0].result, w = r.wall_ms || 1;
  return { total, enc: (r.encode_ms || 0) / w, smp: (r.dit_ms || r.sample_ms || 0) / w };
}
function renderStatus() {
  const st = STATUS, t = st.tela || {}, cur = st.current, g = st.gpu || {};
  if (g.mem_total && g.mem_total !== GPU_MB) { GPU_MB = g.mem_total; if ($('#durR') || $('#track')) { renderInspector(); renderAssets(); } }
  let cls = t.state, txt;
  const chOf = j => j && j.chain ? `分镜 ${j.chain.n} · 第 ${j.chain.index + 1}/${j.chain.total} 块` : '';
  if (cur) { cls = 'busy'; txt = `生成中 · ${chOf(cur) || TABS[cur.tab].short}` + (st.queue.length ? ` · 排队 ${st.queue.length}` : ''); }
  else if (t.state === 'ready') { cls = 'ready'; txt = '就绪 · ' + shortName(t.checkpoint).replace(/^minimax_h3_/, ''); }
  else if (t.state === 'starting') { cls = 'busy'; txt = '正在加载模型…'; }
  else if (t.state === 'error') txt = 'tela 出错 · 点开查看';
  else txt = 'tela 未启动 · 生成时自动启动';
  $('#sDot').className = 'dot ' + cls; $('#sTxt').textContent = txt;
  $('#status').title = t.error || txt;
  {
    const sy = st.sys || {}, parts = [], tips = [];
    const stat = (k, v, p, c) => `<span class="st ${c}"><span>${k}<b>${v}</b></span><i><u style="width:${clamp(p, 0, 100)}%"></u></i></span>`;
    const gb = (a, b, dp) => `${(a / 1024).toFixed(dp)}/${Math.round(b / 1024)}G`;
    if (sy.cpu != null) { parts.push(stat('CPU', Math.round(sy.cpu) + '%', sy.cpu, 'c1')); tips.push(`CPU 占用 ${Math.round(sy.cpu)}%`); }
    if (g.util != null) { parts.push(stat('GPU', g.util + '%', g.util, 'c2')); tips.push(`GPU 占用 ${g.util}%` + (g.name ? `（${g.name}）` : '')); }
    if (sy.ram_total) { parts.push(stat('内存', gb(sy.ram_used, sy.ram_total, 0), sy.ram_used / sy.ram_total * 100, 'c3')); tips.push(`内存 ${(sy.ram_used / 1024).toFixed(1)} / ${(sy.ram_total / 1024).toFixed(0)} GB`); }
    if (g.mem_total) { parts.push(stat('显存', gb(g.mem_used, g.mem_total, 1), g.mem_used / g.mem_total * 100, 'c4')); tips.push(`显存 ${(g.mem_used / 1024).toFixed(1)} / ${(g.mem_total / 1024).toFixed(0)} GB`); }
    if (g.temp != null) { parts.push(stat('', g.temp + '°', g.temp, 'c5 tmp')); tips.push(`显卡温度 ${g.temp}°C`); }
    if (parts.length) { $('#sVram').innerHTML = `<span class="sys">${parts.join('')}</span>`; $('#sVram').title = tips.join(' · '); }
  }
  // 进度浮层
  const run = $('#run');
  document.body.classList.toggle('busy', !!cur);
  if (cur) {
    run.classList.remove('hidden');
    const est = cur.stage === '加载模型' || cur.stage === '截取视频' || cur.stage === '人脸白模' ? null : estimate(cur);
    let stage = cur.stage, pct = null, eta = '';
    // 分窗口：tela 日志里的 window_step 告诉我们在跑第几个窗口、第几步；这时阶段只听日志，不按预估时间猜
    const WN = cur.win && cur.win.n > 1 ? cur.win : null;
    if (est && cur.render_elapsed) {
      const f = cur.render_elapsed / est.total;
      // 历史里没记采样耗时（smp≈0）时不按时间猜阶段，不然刚编码完就会跳到「解码」
      if (!WN && est.smp > 0.15 && cur.tela_pct == null) {
        if (stage === '编码' && f > est.enc + 0.02) stage = '采样';
        if (stage === '采样' && f > est.enc + est.smp + 0.02) stage = '解码';
      }
      // 超过预估还没完：不要停在 97% 说「快好了」，改成按已用时间慢慢往前挪
      pct = (f < 0.9 ? f : 0.9 + 0.08 * (1 - Math.exp(-(f - 0.9) * 3))) * 100;
      pct = clamp(pct, 2, 98);
      const left = est.total - cur.render_elapsed;
      eta = left > 5 ? `约剩 ${mmss(left)}` : stage === '解码' || stage === '收尾' ? '快好了' : '比预计的慢，还在跑';
    } else if (cur.stage === '加载模型') eta = '第一次加载约 25 秒';
    else if (cur.stage === '截取视频') eta = '用 ffmpeg 截取片段';
    else if (cur.stage === '人脸白模') eta = '逐帧找脸、算深度';
    else if (cur.tela_pct != null) {           // 第一次跑这种设置：没有预估时间，用 tela 自己报的进度
      pct = clamp(cur.tela_pct, 2, 98);
      eta = stage === '采样' ? `采样 ${Math.round(clamp((cur.tela_pct - 18) / 67, 0, 1) * 100)}%` : '第一次跑这种设置，暂无预估';
    }
    else eta = '第一次跑这种设置，暂无预估';
    if (WN && (cur.stage === '采样' || cur.stage === '编码')) stage = '采样';      // context_window 一出来就是在采样了
    const idx = STEPS.indexOf(stage);
    // 分窗口时进度条按 tela 日志里真实跑完的步数走（两行日志之间按上一步的耗时平滑地走，不会超过下一步）
    //   seq：一个窗口跑完再跑下一个；joint：所有窗口一起算。都是一条线，跑法写在「采样」后面
    let fills = null;
    if (WN) {
      const n = WN.n, S = Math.max(1, WN.steps || 1), joint = WN.phase === 'joint';
      const per = (joint ? WN.unit_ms * n : WN.unit_ms) / 1000, inc = joint ? 1 / S : 1 / (n * S);
      const live = WN.phase && per > 0 && idx === 2 ? Math.min(0.9, (WN.age || 0) / per) * inc : 0;
      const f = idx > 2 ? 1 : clamp((WN.frac || 0) + live, 0, 1);
      fills = f;
      if (idx === 2 && !WN.phase) eta = '采样第 1 步…'; if (per > 0 && idx === 2) { const left = (1 - f) * n * S * WN.unit_ms / 1000; eta = (WN.frac || 0) >= 1 ? '采样完成，准备解码' : `采样约剩 ${mmss(Math.max(1, left))}`; }
      if (idx > 2 || stage === '收尾') eta = idx === 3 ? '正在解码，一般几秒到几十秒' : '快好了';
    }
    // 进度信息画在 #runBody 里：每次轮询只重画它，上面的采样预览不会被冲掉、不闪
    let body = $('#runBody');
    if (!body) { run.innerHTML = '<div id="runBody"></div>'; body = $('#runBody'); }
    body.innerHTML = `<div class="run-top"><span class="tt">${esc(TABS[cur.tab].short)}${cur.chain ? `<b class="run-ch">${chOf(cur)}</b>` : ''}<span>${cur.frames ? cur.frames + ' 帧' : ''}${cur.size ? ' · ' + cur.size : ''}</span></span><span class="grow"></span>
      <span class="eta">${eta}</span><span class="time num">${mmss(cur.elapsed)}</span><button class="xbtn" id="runX" title="只取消正在跑的这一条，排队的继续">取消</button>${(STATUS.queue || []).length ? `<button class="xbtn all" id="runXA" title="正在跑的取消，排队的全部撤掉">全部停止 · ${(STATUS.queue || []).length + 1}</button>` : ''}</div>
      <div class="run-bar ${fills != null ? '' : pct == null ? 'indet' : ''}"><i style="width:${fills != null ? Math.max(2, fills * 100) : pct || 30}%"></i></div>
      <div class="run-steps">${stage === '截取视频' || stage === '人脸白模' ? `<span class="on">${stage}</span><em></em>` : ''}${STEPS.map((x, i) => `<span class="${i === idx ? 'on' : i < idx ? 'done' : ''}">${i < idx ? ic('check', 's') : ''}${x}${x === '编码' && i === idx && cur.enc_sub ? `<small class="run-win">${esc(cur.enc_sub)}</small>` : ''}${x === '采样' && WN && WN.phase ? `<small class="run-win">${WN.phase === 'joint' ? `${WN.n} 个窗口一起算 · 第 ${WN.s}/${WN.steps} 步` : `窗口 ${WN.w}/${WN.n} · 第 ${WN.s}/${WN.steps} 步`}</small>` : ''}</span>`).join('<em></em>')}</div>`;
    const notes = [cur.calib ? `<p class="run-note calib">${ic('clock', 's')}<span><b>首次校准中</b>第一次用这个模型或量化方式，tela 要先校准一遍，可能要几分钟到十几分钟。做完会存进缓存，以后不用再等；别清缓存，也别中途取消</span></p>` : '',
      cur.slow ? `<p class="run-note">${ic('alert', 's')}<span>${esc(cur.slow)}。把缓存位置（设置里）放到固态硬盘、关掉别的占内存的程序会好些</span></p>` : ''].join('');
    if (notes) body.insertAdjacentHTML('beforeend', notes);
    pvMount(run, cur, stage);
    $('#runX').onclick = () => cancelJob(cur.id);
    if ($('#runXA')) $('#runXA').onclick = () => cancelAll();
  } else { run.classList.add('hidden'); pvReset(); }

  const curId = cur ? cur.id : null;
  if (curId !== lastCur) {
    const fin = lastCur; lastCur = curId;
    loadHist().then(() => {
      const h = fin && hItem(fin);
      if (!h) return;
      if (h.status === 'done') {
        sel[h.tab] = h.id; save();
        if (h.tab === tab) renderStage();
        toast(`${TABS[h.tab].short}完成 · 用时 ${mmss(h.finished_at - h.started_at)}`);
        notifyDone(true, `${TABS[h.tab].name}完成`, `用时 ${mmss(h.finished_at - h.started_at)} · ${(h.request.prompt || '').slice(0, 40)}`, h.poster);
      } else if (h.status === 'failed') { sel[h.tab] = h.id; if (h.tab === tab) renderStage(); toast('任务失败：' + (h.error || ''), 'err', 6000);
        if ((h.error || '').includes('自选文本编码器')) modelBox('自选的文本编码器加载不了', h.error, '到 设置 → 文本编码器 换回默认，或者换一个标着 ✓ 的。'); notifyDone(false, `${TABS[h.tab].name}失败`, (h.error || '').slice(0, 80)); }
    });
  }
  renderDock();
  // 分镜条上的「生成中 / 排队 / 完成」跟着队列变
  const sig = MDM ? [curId, cur && cur.stage ? 1 : 0, st.queue.map(q => q.id).join(','), HIST.length].join('|') : '';
  if (MDM && sig !== MDM.sig) { MDM.sig = sig; renderMdStrip(); }
}
// 采样预览：tela 每采样完一步就有一段新的预览视频。进度框每次轮询都重画，预览放在一个一直留着的元素里，换片段时才换 src
const PV = { id: null, step: '', url: null, el: null, t: 0, busy: false, dead: false };
function pvReset() {
  if (PV.url) URL.revokeObjectURL(PV.url);
  pvDrop();
  Object.assign(PV, { id: null, step: '', url: null, el: null, t: 0, dead: false });
}
// 采样预览放在进度框最上面（进度框贴底，内容多了往上长）；右边的结果框不动。
// 一开始就留出预览的位置（按这条的宽高比），没出预览前放等待动画。右上角的手柄拖动缩放，大小记住
const PV_MIN_W = 300;
function pvDrop() {
  if (PV.el) PV.el.remove();
  PV.el = null;
  $$('#run > .pvcorner').forEach(x => x.remove());
  const run = $('#run'); if (run) run.style.width = '';
}
// 宽、高各自拖，不锁比例；只限最小宽度（高度也留个下限，免得拖成一条线）。视频在框里按原比例完整显示
const PV_MIN_H = 120;
function pvSize() {
  const run = $('#run'), box = PV.el && PV.el.querySelector('.pvbox');
  if (!run || !box) return;
  const w = +localStorage.getItem('h3tela_pvw') || 0, h = +localStorage.getItem('h3tela_pvh') || 0;
  if (!w || !h) { box.style.width = box.style.height = ''; run.style.width = ''; return; }
  const wrap = run.parentNode, body = $('#runBody'), bh = body ? body.offsetHeight : 90;
  const W = clamp(w, PV_MIN_W, Math.max(PV_MIN_W, wrap.clientWidth - 56)), H = clamp(h, PV_MIN_H, Math.max(PV_MIN_H, wrap.clientHeight - bh - 50));
  box.style.width = W + 'px'; box.style.height = H + 'px';
  run.style.width = (W + 20) + 'px';
}
function pvEnsure(cur) {
  if (PV.el) return;
  const m = /^(\d+)x(\d+)$/.exec(cur.size || '');
  PV.ar = m ? +m[1] / +m[2] : 16 / 9;
  PV.el = document.createElement('div'); PV.el.className = 'run-pv';
  PV.el.innerHTML = `<div class="pvbox wait" style="aspect-ratio:${PV.ar}"><video muted loop autoplay playsinline disablepictureinpicture></video>
    <div class="pvwait"><b><i></i><i></i><i></i><i></i><i></i></b><em></em></div><span></span></div>`;
}
// 进度框四个角：按住往外拖变大、往里拖变小（进度框贴底居中，横向按两倍算）；双击角恢复默认大小
function pvCorners(run) {
  if ($('#run > .pvcorner')) return;
  for (const [cls, sx, sy] of [['tl', -1, -1], ['tr', 1, -1], ['bl', -1, 1], ['br', 1, 1]]) {
    const c = document.createElement('div'); c.className = 'pvcorner ' + cls; c.title = '拖动缩放预览，双击恢复默认大小';
    c.addEventListener('pointerdown', e => {
      if (e.button || !PV.el) return;
      e.preventDefault(); e.stopPropagation(); c.setPointerCapture(e.pointerId);
      // 对角固定不动，框往拖的那个角的方向长：拖下面两个角时上沿不动、下沿跟着鼠标走
      const bx = PV.el.querySelector('.pvbox'), w0 = bx.offsetWidth, h0 = bx.offsetHeight, x0 = e.clientX, y0 = e.clientY;
      const wr = run.parentNode.getBoundingClientRect(), r0 = run.getBoundingClientRect();
      const left0 = r0.left - wr.left, right0 = r0.right - wr.left, top0 = r0.top - wr.top, bottom0 = wr.bottom - r0.bottom;
      const mv = ev => {
        localStorage.setItem('h3tela_pvw', Math.round(w0 + sx * (ev.clientX - x0)));
        localStorage.setItem('h3tela_pvh', Math.round(h0 + sy * (ev.clientY - y0))); pvSize();
        const r = run.getBoundingClientRect();
        const left = sx < 0 ? right0 - r.width : left0, bottom = sy < 0 ? bottom0 : wr.height - top0 - r.height;
        if (window.runSetPos) window.runSetPos({ x: left / wr.width, b: bottom / wr.height });
      };
      const up = () => { c.removeEventListener('pointermove', mv); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up); };
      c.addEventListener('pointermove', mv); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    });
    c.addEventListener('dblclick', e => { e.stopPropagation(); localStorage.removeItem('h3tela_pvh'); localStorage.removeItem('h3tela_pvw'); pvSize(); });
    run.appendChild(c);
  }
}
function pvPlace(stage) {
  const run = $('#run');
  if (!PV.el || !run || run.classList.contains('hidden')) return;
  if (PV.el.parentNode !== run) { run.prepend(PV.el); pvSize(); }
  pvCorners(run);
  const box = PV.el.querySelector('.pvbox');
  if (box.classList.contains('wait')) {
    const em = PV.el.querySelector('.pvwait em');
    const t = stage === '采样' ? '第 1 步采样完成后出预览…' : stage === '解码' ? '正在解码成片…' : '采样开始后出预览…';
    if (em.textContent !== t) em.textContent = t;
  } else {
    const v = PV.el.querySelector('video'); if (v.paused) v.play().catch(() => {});
  }
}
function pvMount(run, cur, stage) {
  if (PV.id !== cur.id) { pvReset(); PV.id = cur.id; }
  const t = STATUS.tela || {};
  if (!cap('preview') || t.preview_on === false || PV.dead || cur.tab === 'img') { if (PV.el) pvDrop(); return; }
  pvEnsure(cur);
  pvPlace(stage);
  const sampling = stage === '采样' || (cur.tela_pct != null && cur.tela_pct >= 18 && cur.tela_pct < 86);
  if (!sampling || PV.busy || Date.now() - PV.t < 2500) return;
  PV.busy = true; PV.t = Date.now();
  const id = cur.id;
  fetch(`/api/preview?id=${encodeURIComponent(id)}&have=${PV.step}`).then(async r => {
    if (PV.id !== id) return;
    if (r.status === 404) { PV.dead = true; pvDrop(); return; }
    if (r.status !== 200 || !PV.el) return;
    const b = await r.blob();
    if (PV.id !== id || !PV.el) return;
    PV.step = r.headers.get('X-Step') || '';
    const steps = r.headers.get('X-Steps') || '?', neural = r.headers.get('X-Kind') === 'neural';
    if (PV.url) URL.revokeObjectURL(PV.url);
    PV.url = URL.createObjectURL(b);
    const v = PV.el.querySelector('video');
    v.onloadeddata = () => { const box = PV.el && PV.el.querySelector('.pvbox'); if (box) { box.classList.remove('wait'); if (v.videoWidth) { PV.ar = v.videoWidth / v.videoHeight; box.style.aspectRatio = PV.ar; pvSize(); } } };
    v.src = PV.url; v.play().catch(() => {});
    PV.el.querySelector('span').innerHTML = `<b>采样预览 · 第 ${esc(PV.step)}/${esc(steps)} 步</b>${neural ? '越往后越清楚，最终成片会更细' : '粗略预览：只看得出构图、动作和颜色。装上 taeh3 小模型后能看清楚（见 设置 → 显卡与速度）'}<br>看着不对可以直接点「取消」`;
  }).catch(() => {}).finally(() => { PV.busy = false; });
}
const capsKey = () => { const t = STATUS.tela || {}; return (t.new ? 'n' : '') + (t.multi_audio ? 'a' : ''); };
async function poll() {
  try {
    const was = capsKey(); STATUS = await api('/api/status'); renderStatus();
    if (capsKey() !== was) { renderAssets(); renderInspector(); renderComposerBar(); }   // 引擎能力（新旧版）第一次拿到或换了引擎：素材栏、预设、采样器要跟着变
  }
  catch (e) { $('#sDot').className = 'dot error'; $('#sTxt').textContent = '连不上后台，确认 H3-tela Studio 还开着'; }
}
async function cancelAll() {
  const q = (STATUS.queue || []).length;
  if (q && !(await askBox('停止全部任务？', { sub: `正在跑的 1 条会取消，排队的 ${q} 条会撤掉。已经出好的成片不受影响。`, ok: '全部停止', cancel: '不停', danger: true }))) return;
  const r = await api('/api/jobs/cancel_all', {}); toast(r.ok ? `已全部停止${r.queued ? '，撤掉了排队的 ' + r.queued + ' 条' : ''}` : (r.error || '停止失败'), r.ok ? 'info' : 'err'); poll();
}
async function cancelJob(id) { const r = await api('/api/jobs/cancel', { id }); toast(r.ok ? '已取消' : r.error, r.ok ? 'info' : 'err'); poll(); }

// 一键释放：显存 + 内存（停掉 tela，顺带让各程序交还闲置内存），或者只腾显存
async function releaseMem(mode) {
  const x = await api('/api/release', { mode });
  toast(x.ok ? x.message : x.error, x.ok ? 'ok' : 'err', 5200); poll();
}
function freeMenu() {
  const r = $('#bFree').getBoundingClientRect();
  menu(r.left - 150, r.bottom + 6, [
    ['一键释放显存和内存', () => releaseMem('all'), 'zap'],
    ['只释放显存（模型留在内存，下次更快）', () => releaseMem('vram'), 'cpu'],
    '-',
    ['「一键释放」会停掉 tela，下次生成要重新加载模型', () => { }, null],
  ]);
  const b = $$('#menu button').pop(); if (b) { b.style.cursor = 'default'; b.style.color = 'var(--muted)'; b.style.fontSize = '12px'; }
}
function statusMenu() {
  const t = STATUS.tela || {}, g = STATUS.gpu || {};
  const r = $('#status').getBoundingClientRect();
  const info = [
    `${{ ready: '就绪', starting: '加载中', error: '出错', stopped: '未启动' }[t.state] || t.state}${t.checkpoint ? ' · ' + shortName(t.checkpoint) : ''}`,
    ...(t.loras || []).map(x => 'LoRA ' + x),
    g.name ? `${g.name} · 显存 ${(g.mem_used / 1024).toFixed(1)}/${(g.mem_total / 1024).toFixed(0)} GB · 占用 ${g.util}%` : '',
    t.error || '',
  ].filter(Boolean);
  menu(r.left, r.bottom + 6, [
    ...info.map(x => [x, () => { }, null]),
    '-',
    [`用「${TABS[tab].short}」的模型启动`, async () => { const x = await api('/api/serve/start', profileOf()); toast(x.ok ? '正在启动 tela…' : x.error, x.ok ? 'info' : 'err'); poll(); }, 'power'],
    ['释放显存（模型留在内存）', async () => { const x = await api('/api/free', {}); toast(x.ok ? '显存已释放' : x.error, x.ok ? 'ok' : 'err'); }, 'zap'],
    ['停止 tela', async () => { await api('/api/serve/stop', {}); toast('tela 已停止', 'info'); poll(); }, 'stop', 'danger'],
    '-',
    ['查看日志', openLog, 'terminal'],
  ]);
  $$('#menu button').slice(0, info.length).forEach(b => { b.style.cursor = 'default'; b.style.color = 'var(--muted)'; b.style.fontSize = '12px'; });
}

// ================================================================== 底部历史
async function loadHist() { const r = await api('/api/history'); HIST = r.items || []; renderDock(true); }
let _dockSig = '';
let pickMode = false;                  // 历史栏多选
const picked = new Set();
function dockHist() {
  let hist = HIST.filter(h => h.tab === tab);
  if (filter === 'star') hist = hist.filter(h => h.star);
  if (filter === 'fail') hist = hist.filter(h => h.status !== 'done');
  return hist;
}
function setPick(on) { pickMode = on; picked.clear(); renderDock(true); }
// 删除前先问：只删记录，还是连文件一起删
function askDelete(list) {
  list = (list || []).filter(Boolean); if (!list.length) return toast('先选中要删的记录', 'info');
  const n = list.length, files = list.filter(h => h.status === 'done' && h.out).length;
  const noun = list.every(h => isImg(h.out || '')) && files ? '图片' : list.some(h => h.out && isImg(h.out)) ? '视频/图片' : '视频';
  const el = document.createElement('div'); el.className = 'ask';
  el.innerHTML = `<div class="ask-box" role="dialog" aria-modal="true"><h3>${ic('trash')}删除${n > 1 ? ` ${n} 条历史` : '这条历史'}</h3>
    <p>选一种删法：</p>
    <button class="ask-opt" data-k="rec"><b>只删历史记录</b><span>${files ? `${noun}文件留在输出文件夹里，只是不在这里显示` : '这些记录没有生成出文件'}</span></button>
    <button class="ask-opt danger" data-k="file" ${files ? '' : 'disabled'}><b>连${noun}一起删</b><span>${files ? `记录删掉，${files} 个${noun}文件移到回收站，需要时能从回收站恢复` : '没有可删的文件'}</span></button>
    <div class="ask-foot"><button class="gbtn" data-k="x">取消</button></div></div>`;
  const close = () => { el.remove(); removeEventListener('keydown', key, true); };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  el.onclick = e => {
    const b = e.target.closest('[data-k]');
    if (e.target === el || (b && b.dataset.k === 'x')) return close();
    if (!b || b.disabled) return;
    close(); doDelete(list, b.dataset.k === 'file');
  };
  addEventListener('keydown', key, true);
  document.body.appendChild(el); histTip(null);
}
async function doDelete(list, file) {
  let ok = 0, bad = 0;
  for (const h of list) {
    try { const r = await api('/api/history/delete', { id: h.id, file }); if (r && r.ok === false) bad++; else { ok++; if (sel[h.tab] === h.id) delete sel[h.tab]; picked.delete(h.id); } }
    catch (e) { bad++; }
  }
  if (!picked.size) pickMode = false;
  await loadHist(); renderStage();
  toast(bad ? `删了 ${ok} 条，${bad} 条没删成` : (file ? `已删除 ${ok} 条，文件在回收站` : `已删除 ${ok} 条记录`), bad ? 'err' : 'info');
}
function renderDock(force) {
  const film = $('#film'), st = STATUS;
  const live = [...(st.current ? [st.current] : []), ...(st.queue || [])].filter(j => j.tab === tab);
  const total = HIST.filter(h => h.tab === tab).length;
  const hist = dockHist();
  for (const id of [...picked]) if (!hist.some(h => h.id === id)) picked.delete(id);   // 换页、换筛选后看不见的不算选中
  $('#dockTitle').textContent = pickMode ? `已选 ${picked.size}` : '历史';
  $('#dockSub').textContent = pickMode ? '' : (total || '');
  $('#pickbar').classList.toggle('hidden', !pickMode);
  $('#pkBtn').classList.toggle('on', pickMode); $('#pkBtn').title = pickMode ? '退出多选' : '多选，批量删除';
  $('#pkBtn').classList.toggle('hidden', !total);
  const pd = $('#pickbar [data-pk="del"]'); if (pd) pd.disabled = !picked.size;
  $('#film').classList.toggle('picking', pickMode);
  const sig = JSON.stringify([tab, filter, sel[tab], pickMode, [...picked], live.map(j => [j.id, j.status, j.stage, Math.floor(j.elapsed / 3)]), hist.map(h => [h.id, h.star])]);
  if (!force && sig === _dockSig) return;
  _dockSig = sig;
  if (!live.length && !hist.length) { film.innerHTML = `<div class="film-empty">${ic('clock', 's')}${filter === 'all' ? '还没有记录' : '没有符合条件的记录'}</div>`; return; }
  const C = 2 * Math.PI * 10;
  film.innerHTML = live.map((j, i) => {
    const est = j.status === 'running' ? estimate(j) : null;
    const f = est && j.render_elapsed ? clamp(j.render_elapsed / est.total, 0, .97) : (j.status === 'running' ? .1 : 0);
    return `<div class="fc txt live" data-live="${j.id}"><svg class="ring" viewBox="0 0 24 24"><circle class="bg" cx="12" cy="12" r="10"/><circle class="fg" cx="12" cy="12" r="10" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - f)}"/></svg>
      <b style="color:var(--text-2);font-weight:600;font-size:11.5px">${j.status === 'running' ? esc(j.stage || '生成中') : `排队第 ${i}`}</b><p>${esc(j.prompt)}</p></div>`;
  }).join('') + hist.map(h => {
    const d = new Date((h.finished_at || h.created_at) * 1000), m = h.out_meta || {};
    const time = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const isSel = (h.id === sel[tab] ? 'sel' : '') + (picked.has(h.id) ? ' pk' : '');
    const tool = pickMode ? `<span class="ck">${ic('check', 's')}</span>` : `<button class="fdel" data-del="${h.id}" title="删除">${ic('trash', 's')}</button><button class="fdel fpv" title="放到预览里看">${ic('play', 's')}</button>`;
    if (h.status !== 'done') return `<div class="fc txt ${isSel}" data-h="${h.id}">${tool}<span class="bd fail">${h.status === 'cancelled' ? '已取消' : '失败'}</span><p style="margin-top:14px">${esc(h.error || '')}</p></div>`;
    const ar = m.width && m.height ? `${m.width}/${m.height}` : '16/10';
    return `<div class="fc ${isSel}" data-h="${h.id}" style="--ar:${ar}">
      ${h.poster || isImg(h.out) ? `<img src="${fileUrl(h.poster || h.out)}" loading="lazy" alt="">` : `<video src="${fileUrl(h.out)}#t=0.5" muted preload="metadata"></video>`}<div class="shade"></div>
      ${h.star ? `<span class="st">${ic('star', 's')}</span>` : ''}${tool}
      <div class="ft mono"><span>${time}</span><span>${!isImg(h.out) && m.duration ? m.duration.toFixed(1) + 's' : m.width ? m.width + '×' + m.height : ''}</span></div></div>`;
  }).join('');
}
function bindDock() {
  const film = $('#film');
  film.addEventListener('click', e => {
    const c = e.target.closest('[data-h]'); if (!c) return;
    if (e.target.closest('[data-del]')) return askDelete([hItem(c.dataset.h)]);
    if (e.target.closest('.fpv')) { histTip(null); return previewHist(hItem(c.dataset.h)); }   // 只放到中间预览，不弹出放大
    if (pickMode) { picked.has(c.dataset.h) ? picked.delete(c.dataset.h) : picked.add(c.dataset.h); return renderDock(true); }
    sel[tab] = c.dataset.h; save(); renderStage(); renderDock(true); histTip(null);
    const h = hItem(c.dataset.h); if (h && h.status === 'done' && h.out) lightbox(h.out);   // 点一下：放大弹出播放
  });
  film.addEventListener('mousemove', e => { const c = e.target.closest('.fc[data-h]'); histTip(c ? hItem(c.dataset.h) : null, c); });
  film.addEventListener('mouseleave', () => histTip(null));
  film.addEventListener('scroll', () => histTip(null));
  film.addEventListener('mouseover', e => {
    const c = e.target.closest('.fc[data-h]'); if (!c || c._v) return;
    const h = hItem(c.dataset.h); if (!h || h.status !== 'done' || isImg(h.out)) return;
    const v = document.createElement('video'); v.src = fileUrl(h.out); v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true;
    c._v = v; c.insertBefore(v, c.querySelector('.shade'));
    c.addEventListener('mouseleave', () => { v.remove(); c._v = null; }, { once: true });
  });
  film.addEventListener('contextmenu', e => {
    const c = e.target.closest('.fc'); if (!c) return; e.preventDefault();
    if (c.dataset.live) return menu(e.clientX, e.clientY, [['取消这个任务', () => cancelJob(c.dataset.live), 'x', 'danger']]);
    const h = hItem(c.dataset.h);
    const items = [
      ['放到预览里看', () => previewHist(h), 'play'],
      ['复用参数和素材', () => reuse(h), 'copy'],
      ['再来一次（换种子）', () => resultAction('again', h), 'redo'],
    ];
    if (h.status === 'done' && isNew()) items.push(['修脸（FaceFix）', () => resultAction('fix', h), 'users']);
    if (h.status === 'done' && cap('ups')) items.push(['超分…', () => upsMenu(e.clientX, e.clientY, h), 'max']);
    const isVid = h.status === 'done' && h.out && !/\.png$/i.test(h.out);
    if (isVid && cap('extend')) items.push(['续写…', () => extendBox(h), 'redo']);
    if (isVid && cap('dub')) items.push(['重新配音…', () => dubBox(h), 'mic']);
    if (h.status === 'done') items.push([h.star ? '取消收藏' : '收藏', () => resultAction('star', h), 'star'], ...(CLOUD ? [] : [['打开所在文件夹', () => api('/api/open', { path: h.out }), 'folder']]), ['下载', () => { location.href = fileUrl(h.out, 1); }, 'download']);
    items.push(['查看发给 tela 的参数', () => openText('任务参数', JSON.stringify({ 用户写的提示词: h.request && h.request.prompt, 自动补齐: !!h.prompt_sent, profile: h.profile, trim: h.trim, cut: h.cut, request: h.request_sent || h.request, result: h.result, error: h.error, ...(h.error_raw ? { tela原文: h.error_raw } : {}) }, null, 2)), 'doc'], '-',
      ['删除…', () => askDelete([h]), 'trash', 'danger']);
    menu(e.clientX, e.clientY, items);
  });
  $('#pkBtn').onclick = () => setPick(!pickMode);
  $('#pickbar').onclick = e => {
    const b = e.target.closest('[data-pk]'); if (!b) return;
    const ids = dockHist().map(h => h.id), k = b.dataset.pk;
    if (k === 'del') return askDelete([...picked].map(hItem));
    if (k === 'all') { const full = ids.every(id => picked.has(id)); picked.clear(); if (!full) ids.forEach(id => picked.add(id)); }
    if (k === 'inv') ids.forEach(id => picked.has(id) ? picked.delete(id) : picked.add(id));
    renderDock(true);
  };
  $('#filters').onclick = e => { const b = e.target.closest('button'); if (!b) return; filter = b.dataset.f; $$('#filters button').forEach(x => x.classList.toggle('on', x === b)); renderDock(true); };
}
// 鼠标停在历史记录上：在左边弹出这条的提示词、生成参数和用时
let _htId = '';
function histTip(h, card) {
  let tip = $('#histTip');
  if (!h) { _htId = ''; if (tip) tip.classList.add('hidden'); return; }
  if (!tip) { tip = document.createElement('div'); tip.id = 'histTip'; tip.className = 'histtip hidden'; document.body.appendChild(tip); }
  if (_htId !== h.id) {
    _htId = h.id;
    const r = h.result || {}, m = h.out_meta || {}, q = h.request_sent || h.request || {}, pf = h.profile || {};
    const took = h.finished_at && h.started_at ? h.finished_at - h.started_at : (r.wall_ms || 0) / 1000;
    const d = new Date((h.finished_at || h.created_at || 0) * 1000), p2 = n => String(n).padStart(2, '0');
    const kn = (q.options || []).map(o => /^knots=(.+)$/.exec(o)).filter(Boolean)[0];
    const steps = q.steps || (kn ? kn[1].split(',').length - 1 : '');
    const loras = (pf.loras || []).map(l => `${shortName(l.file).replace(/^minimax_h3_/, '')}${+l.strength !== 1 ? ' ×' + l.strength : ''}`);
    const done = h.status === 'done';
    const rows = [
      ['状态', done ? '完成' : h.status === 'cancelled' ? '已取消' : '失败'],
      ['时间', `${d.getMonth() + 1}月${d.getDate()}日 ${p2(d.getHours())}:${p2(d.getMinutes())}`],
      took ? ['用时', mmss(took) + (r.dit_ms ? `（采样 ${Math.round(r.dit_ms / 1000)} 秒）` : '')] : null,
      done && !isImg(h.out) && m.duration ? ['时长', `${m.duration.toFixed(1)} 秒` + (r.frames ? ` · ${h.cut ? Math.round(h.cut * 24) : r.frames} 帧` : '')] : null,
      (r.width || m.width) ? ['尺寸', `${r.width || m.width}×${r.height || m.height}`] : null,
      ['种子', (h.request || {}).seed === -1 ? '随机' : (h.request || {}).seed],
      steps || q.cfg || q.sampler ? ['采样', [steps ? steps + ' 步' : '', q.cfg ? 'CFG ' + q.cfg : '', q.sampler || ''].filter(Boolean).join(' · ')] : null,
      h.trim ? ['参考视频', `截取 ${(+h.trim.start).toFixed(1)}–${(+h.trim.start + (h.cut || h.trim.need || 0)).toFixed(1)} 秒`] : null,
      q.audio ? ['声音', ({ forced: '原片声音', generate: '生成声音', none: '无声' })[q.audio] || '音频文件'] : null,
      ['模型', shortName(pf.checkpoint).replace(/^minimax_h3_/, '') || '—'],
      loras.length ? ['LoRA', loras.join('\n')] : null,
      h.tab === 'ref' ? ['提示词补齐', h.prompt_sent ? '已自动补齐成六段式' : '没有补齐，原样发送'] : null,
    ].filter(x => x && x[1] !== undefined && x[1] !== '');
    tip.innerHTML = `<p class="ht-p">${esc(((h.request || {}).prompt || '').slice(0, 220))}</p>`
      + (h.error ? `<p class="ht-e">${esc(h.error.slice(0, 260))}</p>` : '') + (h.error_raw ? `<p class="ht-raw">${esc(h.error_raw.slice(0, 200))}</p>` : '')
      + `<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(String(v))}</dd>`).join('')}</dl>`
      + `<p class="ht-f">${done ? '点一下放大播放 · ' : ''}右键更多操作</p>`;
    tip.classList.remove('hidden');
  }
  const cr = card.getBoundingClientRect(), fr = $('.reel').getBoundingClientRect(), w = tip.offsetWidth, hh = tip.offsetHeight;
  tip.style.left = Math.max(8, fr.left - w - 10) + 'px';
  tip.style.top = clamp(cr.top + cr.height / 2 - hh / 2, 8, innerHeight - hh - 8) + 'px';
}

// ================================================================== 抽屉：素材库、日志、设置
let _logT = null;
function openDrawer(title, html, tools = '') {
  clearInterval(_logT);
  $('#dwTitle').textContent = title; $('#dwBody').innerHTML = html; $('#dwTools').innerHTML = tools;
  $('#drawer').classList.add('open'); $('#scrim').classList.add('show');
}
function closeDrawer() { clearInterval(_logT); $('#drawer').classList.remove('open'); $('#scrim').classList.remove('show'); }
function openText(title, text) { openDrawer(title, `<pre>${esc(text)}</pre>`); }

let libKind = 'all', libTarget = null;
async function openLib(target) {
  libTarget = target || null;
  const r = await api('/api/inputs'); let items = r.items || [], binN = r.trash || 0;
  const sl = libTarget && TABS[tab].slots.find(x => x.key === libTarget);
  if (sl) libKind = sl.kind;
  let bin = null;                                    // 回收站里的素材；null = 现在看的是素材库
  let pick = null;                                   // 勾选模式下选中的路径；null = 平常的点选模式（回收站里一直是勾选模式）
  const cur = () => bin || items;
  const shown = () => cur().filter(x => libKind === 'all' || x.kind === libKind);
  const drop = paths => { const L = cur(); for (let i = L.length - 1; i >= 0; i--) if (paths.includes(L[i].path)) L.splice(i, 1); pick = pick && new Set(); };
  // 清理 = 挪进工作台自己的回收站，素材库不再显示，文件还在，所以不用确认
  const clear = async paths => {
    if (!paths.length) return;
    const x = await api('/api/inputs/clear', { paths }).catch(() => null);
    if (!x || !x.ok) return toast('清理失败', 'err');
    drop(paths); binN += paths.length; draw(); toast(`已清理 ${paths.length} 个素材，在回收站里可以还原`);
  };
  const restore = async paths => {
    const x = await api('/api/inputs/restore', { paths }).catch(() => null);
    if (!x || !x.ok) return toast('还原失败', 'err');
    drop(paths); binN = bin.length; items = (await api('/api/inputs')).items || items; draw(); toast(`已还原 ${x.restored ?? paths.length} 个素材`);
  };
  const purge = async paths => {
    if (!(await askBox(`彻底删除这 ${paths.length} 个素材？`, { sub: '文件会真的删掉，找不回来。你电脑上的原文件不受影响。', ok: '彻底删除', cancel: '不删', danger: true }))) return;
    const x = await api('/api/inputs/purge', { paths }).catch(() => null);
    if (!x || !x.ok) return toast('删除失败', 'err');
    drop(paths); binN = bin.length; draw(); toast(`已彻底删除 ${x.deleted ?? paths.length} 个`);
  };
  const openBin = async () => { bin = (await api('/api/inputs/trash')).items || []; binN = bin.length; pick = new Set(); draw(); };
  const draw = () => {
    const list = shown(), tools = $('#dwTools');
    $('#dwTitle').textContent = bin ? '素材回收站' : '素材库';
    if (tools) {
      tools.innerHTML = bin ? `<button class="link" id="libBack">${ic('layers', 's')}返回素材库</button>`
        : `<button class="link" id="libClean">${pick ? '完成' : ic('x', 's') + '清理素材'}</button><button class="link" id="libBin" title="清理掉的素材在这里，可以还原，也可以彻底删除">${ic('trash', 's')}回收站${binN ? ' · ' + binN : ''}</button><button class="link" id="libDir">${ic('folder', 's')}打开文件夹</button>`;
      if (bin) $('#libBack').onclick = () => { bin = null; pick = null; draw(); };
      else { $('#libClean').onclick = () => { pick = pick ? null : new Set(); draw(); }; $('#libBin').onclick = openBin; $('#libDir').onclick = () => api('/api/open_dir', { dir: 'inputs' }); }
    }
    const tile = x => { const i = cur().indexOf(x), on = pick && pick.has(x.path);
      const btn = pick ? `<span class="pk">${on ? ic('check', 's') : ''}</span>` : `<button class="del" data-del="${i}" title="清理这个素材（挪进回收站）">${ic('x', 's')}</button>`;
      return x.kind === 'audio' || (!x.poster && x.kind !== 'image')
        ? `<div class="lib-it au ${on ? 'sel' : ''}" data-i="${i}">${ic(x.kind === 'video' ? 'video' : 'music', 'l')}<span style="font-size:11px;text-align:center">${esc(x.name)}</span>${btn}</div>`
        : `<div class="lib-it ${on ? 'sel' : ''}" data-i="${i}"><img src="${fileUrl(x.poster || x.path)}" loading="lazy"><span class="kd">${ic(x.kind === 'video' ? 'video' : 'image', 's')}${x.kind === 'video' && x.meta && x.meta.duration ? x.meta.duration.toFixed(1) + 's' : ''}</span>
            <div class="cap">${esc(x.name)}</div>${btn}</div>`; };
    const n = pick ? pick.size : 0, dis = n ? '' : 'disabled';
    $('#dwBody').innerHTML = `<div class="seg" style="margin-bottom:14px">${[['all', '全部'], ['image', '图片'], ['video', '视频'], ['audio', '音频']].map(([k, n]) => `<button data-k="${k}" class="${libKind === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      ${pick ? `<div class="lib-bar"><span>点素材勾选 · 已选 ${n} 个</span><span class="grow"></span><button class="link" data-lpk="all">全选</button><button class="link" data-lpk="inv">反选</button>${
          bin ? `<button class="gbtn" data-lpk="back" ${dis}>还原</button><button class="gbtn danger" data-lpk="purge" ${dis}>彻底删除</button>` : `<button class="gbtn" data-lpk="go" ${dis}>清理选中的</button>`}</div>
        <div class="hint" style="margin:-4px 0 12px">${bin ? '这里是清理掉的素材，素材库里不再显示。还原会放回素材库；彻底删除才是真的删掉文件，找不回来。' : '清理是把素材挪进工作台自己的回收站，素材库里不再显示，文件还在，随时可以还原。你电脑上的原文件不会动。'}</div>`
      : `<div class="hint" style="margin:-6px 0 12px">${sl ? `点一下放进「${sl.label}」` : '点一下放进当前页对应的素材位置'} · 这里是上传过的素材</div>`}
      ${list.length ? `<div class="lib-grid">${list.map(tile).join('')}</div>`
        : `<div class="lib-empty">${ic(bin ? 'trash' : 'layers', 'l')}<br>${bin ? '回收站是空的' : '还没有' + (libKind === 'all' ? '' : { image: '图片', video: '视频', audio: '音频' }[libKind]) + '素材'}</div>`}`;
  };
  openDrawer('素材库', '', '');
  draw();
  $('#dwBody').onclick = async e => {
    const k = e.target.closest('[data-k]'); if (k) { libKind = k.dataset.k; draw(); return; }
    const pk = e.target.closest('[data-lpk]');
    if (pk && pick) {
      const list = shown().map(x => x.path), a = pk.dataset.lpk;
      if (a === 'go') return clear([...pick]);
      if (a === 'back') return restore([...pick]);
      if (a === 'purge') return purge([...pick]);
      pick = new Set(a === 'all' ? list : list.filter(q => !pick.has(q))); return draw();
    }
    const d = e.target.closest('[data-del]');
    if (d) { e.stopPropagation(); return clear([items[+d.dataset.del].path]); }
    const it = e.target.closest('[data-i]'); if (!it) return;
    const x = cur()[+it.dataset.i];
    if (pick) { pick.has(x.path) ? pick.delete(x.path) : pick.add(x.path); return draw(); }
    const slot = (sl && sl.kind === x.kind) ? sl : TABS[tab].slots.find(s => s.kind === x.kind && (s.multi || !S().assets[s.key].length)) || TABS[tab].slots.find(s => s.kind === x.kind);
    if (!slot) return toast('当前页没有放这种素材的位置', 'err');
    addItem(tab, slot.key, x); closeDrawer(); renderAll(); toast(`已放进「${slot.label}」`);
  };
}
async function openLog() {
  openDrawer('tela 日志', '<pre id="logPre"></pre>', `<button class="link" id="logCopy">${ic('copy', 's')}复制</button>`);
  const load = async () => {
    const r = await api('/api/log'), pre = $('#logPre'); if (!pre) return;
    const body = $('#dwBody'), atEnd = body.scrollTop + body.clientHeight >= body.scrollHeight - 30;
    pre.textContent = (r.lines || []).join('\n') || '（还没有日志。tela 启动后这里会显示它的输出）';
    if (atEnd) body.scrollTop = body.scrollHeight;
  };
  await load(); $('#dwBody').scrollTop = 1e9; _logT = setInterval(load, 1500);
  $('#logCopy').onclick = () => { navigator.clipboard.writeText($('#logPre').textContent); toast('已复制'); };
}
// ---------------------------------------------------------------- 软件更新
let UPD = null, _updT = null;
const mbOf = n => (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + ' MB';
function updDot() { $('#bSet').classList.toggle('has-upd', !!UPD && ['available', 'paused', 'ready'].includes(UPD.state)); }
function renderUpd() {
  updDot();
  const box = $('#updBox'), u = UPD; if (box) box.hidden = !u; if (!box || !u) return;
  const st = u.state, pct = u.total ? Math.min(100, Math.round(u.received / u.total * 100)) : 0;
  const btn = st === 'checking' ? `<button class="gbtn" disabled>正在检查…</button>`
    : st === 'available' ? `<button class="gen upd-go" data-upd="download">${ic('download', 's')}下载更新 · ${mbOf(u.total)}</button>`
    : st === 'paused' ? `<button class="gen upd-go" data-upd="download">继续下载 · ${pct}%</button>`
    : st === 'downloading' ? `<button class="gbtn" data-upd="pause">暂停</button>`
    : st === 'ready' ? `<button class="gen upd-go" data-upd="install" ${u.can_install ? '' : 'disabled title="找不到启动器 exe，没法自动安装"'}>${ic('redo', 's')}更新并重启</button>`
    : st === 'installing' ? `<button class="gbtn" disabled>正在安装…</button>`
    : `<button class="gbtn" data-upd="check">${ic('redo', 's')}检查更新</button>`;
  const news = u.version && ['available', 'paused', 'downloading', 'ready', 'installing'].includes(st);
  box.className = 'upd ' + st;
  box.innerHTML = `<div class="upd-head"><div class="upd-t"><b>软件更新</b><span>当前 v${esc(vs(u.current))}${news ? `<i>→</i><em>v${esc(vs(u.version))}</em>` : ''}</span></div><span class="grow"></span>${btn}</div>
    <div class="upd-msg">${esc(u.message || '')}${st === 'downloading' ? ` · ${mbOf(u.received)} / ${mbOf(u.total)}` : ''}${u.patch && news ? ' · 小补丁包' : ''}</div>
    ${st === 'downloading' || st === 'paused' ? `<div class="upd-bar"><i style="width:${pct}%"></i></div>` : ''}
    ${news && u.notes ? `<div class="upd-notes">${u.date ? `<b>${esc(u.date)}</b>` : ''}${esc(u.notes)}</div>` : ''}
    ${u.failure && ['error', 'downloading', 'paused'].includes(st) ? `<div class="upd-fail">${esc(u.failure)}</div>` : ''}
    <div class="upd-foot"><a data-upd="local">从本地更新包安装</a><span>只更新程序文件，模型、素材、成片和设置都不动</span><input type="file" id="updFile" accept=".zip" hidden></div>`;
}
async function updFetch() { try { const r = await api('/api/update'); UPD = r && r.state ? r : null; renderUpd(); } catch (e) {} return UPD; }
function updWatch() {
  clearInterval(_updT);
  _updT = setInterval(async () => {
    await updFetch();
    if (!UPD || !['checking', 'downloading'].includes(UPD.state)) clearInterval(_updT);
  }, 600);
}
async function updInstall() {
  if (!await askBox(`更新到 v${vs(UPD.version)}`, { sub: '程序会关闭，装好后自动重新打开，大约十几秒。没保存的提示词请先留意一下。', ok: '更新并重启' })) return;
  const from = UPD.current, r = await api('/api/update/install', {});
  if (r.ok === false) return toast(r.error || '没能开始安装', 'err', 4200);
  const ov = document.createElement('div'); ov.className = 'upd-over'; ov.innerHTML = `<div><i></i><b>正在安装更新</b><span>装好后会自动重新打开，请不要关电脑</span></div>`; document.body.append(ov);
  // 浏览器里开着的页面：等后台换成新版本再自己刷新
  setInterval(async () => { try { const u = await api('/api/update'); if (u.current !== from || u.result) location.reload(); } catch (e) {} }, 1500);
}
function bindUpdate() {
  const box = $('#updBox'); if (!box) return;
  renderUpd(); updFetch().then(u => { if (u && ['checking', 'downloading'].includes(u.state)) updWatch(); });
  box.onclick = async e => {
    const b = e.target.closest('[data-upd]'); if (!b || b.disabled) return;
    const a = b.dataset.upd;
    if (a === 'local') return $('#updFile').click();
    if (a === 'install') return updInstall();
    try { UPD = await api('/api/update/' + a, {}); renderUpd(); updWatch(); } catch (err) { toast('没连上后台', 'err'); }
  };
  box.onchange = async e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try {
      const r = await (await fetch('/api/update/local', { method: 'POST', body: f })).json();
      if (r.ok === false) return toast(r.error || '这个更新包装不了', 'err', 4200);
      UPD = r; renderUpd();
    } catch (err) { toast('没连上后台', 'err'); }
  };
}
async function updBoot() {
  const u = await updFetch(); if (!u) return;
  if (u.result) {
    toast(u.result.success ? `已更新到 v${vs(u.result.version || u.current)}` : '更新没装上：' + (u.result.message || ''), u.result.success ? 'ok' : 'err', 5200);
    api('/api/update/ack', {});
  }
  setTimeout(updFetch, 7000); setTimeout(updFetch, 25000);   // 后台启动后会自己查一次，过一会儿看结果
  setInterval(() => { if (!$('#updBox')) updFetch(); }, 30 * 60 * 1000);
}

// 模型目录下面的提示：没有主模型文件夹，或者缺 tela 必需的文本编码器 / VAE
// 版本号对外只写两段：1.1.0 显示成 1.1（文件里仍是三段，老版本的安装器只认三段）
const vs = v => String(v || '').replace(/^(\d+\.\d+)\.0$/, '$1');
const modelsNote = r => r.models_note || (r.models_ok === false ? '这个目录里还没有 diffusion_models 文件夹，模型列表会是空的' : '');
const mcpJson = m => JSON.stringify({ mcpServers: { 'h3-tela-studio': { command: m.python, args: [m.script] } } }, null, 2);
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-mcpcp]'); if (!b) return;
  const r = await api('/api/settings'), m = r.mcp; if (!m) return;
  const t = b.dataset.mcpcp === 'cc' ? `claude mcp add h3-tela-studio -- "${m.python}" "${m.script}"` : mcpJson(m);
  try { await navigator.clipboard.writeText(t); toast(b.dataset.mcpcp === 'cc' ? '已复制，在终端里运行这行命令' : '已复制，粘贴进 AI 客户端的 MCP 配置文件'); } catch (err) { openText('MCP 配置', t); }
});
// ---------------------------------------------------------------- 配套 Skills：装进本机的 AI 客户端
let SKILLS = [];
const SK_STATE = { current: ['已是最新', 'ok'], outdated: ['可更新', 'up'], newer: ['比软件里的新', 'ok'], missing: ['没装', ''], no_client: ['这台电脑没有', 'off'] };
const skSum = sk => {
  const cl = sk.clients.filter(c => c.state !== 'no_client'), inst = cl.filter(c => ['current', 'outdated', 'newer'].includes(c.state)), up = cl.filter(c => c.state === 'outdated');
  if (!cl.length) return '这台电脑上没找到能装的 AI 客户端';
  if (!inst.length) return `找到 ${cl.length} 个客户端，还没装`;
  return `已装到 ${inst.length} 个客户端` + (up.length ? ` · <em>${up.length} 个可更新</em>` : '');
};
// 红点：软件里带的 Skills 比客户端里装的新（或者软件新加了一个 Skills），设置按钮、「配套 Skills」页签和那张卡片上亮一个点。
// 打开「配套 Skills」这一页就算看过了；之后又来了新版本才会再亮
const skOld = sk => sk.clients.some(c => c.state === 'outdated');
function skItems() {
  let known = null; try { known = JSON.parse(localStorage.getItem('h3tela_sk_known') || 'null'); } catch (e) {}
  if (!Array.isArray(known)) { known = SKILLS.map(s => s.id); if (known.length) localStorage.setItem('h3tela_sk_known', JSON.stringify(known)); }   // 第一次只记下有哪些，不算新
  const out = [];
  for (const sk of SKILLS) {
    if (!known.includes(sk.id)) out.push('new:' + sk.id + '@' + sk.digest);
    sk.clients.forEach(c => { if (c.state === 'outdated') out.push(sk.id + '@' + sk.digest + ':' + c.id); });
  }
  return out;
}
function skDot() {
  let seen = []; try { seen = JSON.parse(localStorage.getItem('h3tela_sk_seen') || '[]'); } catch (e) {}
  const on = skItems().some(i => !seen.includes(i));
  $('#bSet').classList.toggle('has-sk', on);
  const t = $('.set-tabs [data-stab="skills"]'); if (t) t.classList.toggle('has-dot', on);
}
function skSeen() {
  if (!SKILLS.length) return;
  localStorage.setItem('h3tela_sk_seen', JSON.stringify(skItems())); localStorage.setItem('h3tela_sk_known', JSON.stringify(SKILLS.map(s => s.id))); skDot();
}
async function skBoot() { try { const r = await api('/api/skills'); if (r && r.ok) { SKILLS = r.skills || []; skDot(); } } catch (e) {} }
function renderSkillGrid() {
  skDot();
  const g = $('#skGrid'); if (!g) return;
  if (!SKILLS.length) { g.innerHTML = '<div class="hint">软件里没有找到配套 Skills（assets\\skills）。</div>'; return; }
  g.innerHTML = SKILLS.map(sk => `<button class="sk-card${skOld(sk) ? ' sk-new' : ''}" data-skill="${esc(sk.id)}">${skOld(sk) ? '<i class="sk-upd">有更新</i>' : ''}
    <div class="sk-cover sk-${esc(sk.cover)}">${sk.cover ? `<img src="/static/brand/skills/${esc(sk.cover)}.webp" alt="" loading="lazy">` : ''}</div>
    <div class="sk-body"><div class="sk-meta"><span class="sk-tag">${esc(sk.tag)}</span>${sk.version ? `<span class="sk-ver">v${esc(sk.version)}</span>` : ''}</div>
    <b>${esc(sk.title)}</b><span class="sk-sum">${skSum(sk)}</span>
    <span class="sk-go">${ic('download', 's')}安装到客户端</span></div></button>`).join('');
  g.onclick = e => { const c = e.target.closest('[data-skill]'); if (c) skillBox(c.dataset.skill); };
}
async function loadSkills() {
  const r = await api('/api/skills'); SKILLS = (r && r.skills) || []; renderSkillGrid();
  const p = $('.set-pane[data-pane="skills"]'); if (p && !p.hidden) skSeen();
}
function skillBox(id) {
  const el = document.createElement('div'); el.className = 'ask';
  const busy = new Set();
  const draw = () => {
    const sk = SKILLS.find(x => x.id === id); if (!sk) return el.remove();
    const can = sk.clients.filter(c => c.state === 'missing' || c.state === 'outdated');
    el.innerHTML = `<div class="ask-box sk-box" role="dialog" aria-modal="true">
      <div class="sk-head"><div class="sk-thumb sk-${esc(sk.cover)}">${sk.cover ? `<img src="/static/brand/skills/${esc(sk.cover)}.webp" alt="">` : ''}</div>
        <div><h3>${esc(sk.title)}${sk.version ? `<span class="sk-ver">v${esc(sk.version)}</span>` : ''}</h3><p>${esc(sk.desc)}</p></div>
        <button class="sk-x" data-k="x" title="关闭">${ic('x', 's')}</button></div>
      <div class="sk-sub">选要装到哪个客户端。装过的会先把旧的备份到软件的 data\\skill-backups，再换成新的；装好后重开那个客户端才会读到。</div>
      <div class="sk-clients">${sk.clients.map(c => { const [t, cls] = SK_STATE[c.state] || [c.state, ''], b = busy.has(c.id), inst = ['current', 'outdated', 'newer'].includes(c.state);
        return `<div class="sk-cl ${c.state === 'no_client' ? 'off' : ''}" title="${esc(c.full)}${c.dir ? '\n' + esc(c.dir) : ''}">
          <div class="sk-logo"><img src="/api/skills/logo?id=${esc(c.id)}" alt="" onerror="this.remove()"><i>${esc(c.label.slice(0, 1))}</i></div>
          <div class="sk-cl-t"><b>${esc(c.label)}</b><span class="sk-st ${cls}">${t}${inst && c.version ? ' · v' + esc(c.version) : ''}</span></div>
          <div class="sk-cl-b">${c.state === 'no_client' ? '' : b ? '<span class="sk-wait">处理中…</span>'
            : `<button class="gbtn ${c.state === 'current' || c.state === 'newer' ? '' : 'ask-ok'}" data-act="install" data-c="${esc(c.id)}">${c.state === 'missing' ? '安装' : c.state === 'outdated' ? '更新' : '重装'}</button>`
              + (inst ? `<button class="gbtn sk-del" data-act="uninstall" data-c="${esc(c.id)}" title="卸载（挪到备份里，不直接删）">${ic('trash', 's')}</button>` : '')}</div></div>`; }).join('')}</div>
      <div class="ask-foot"><a class="gbtn" href="/api/skills/zip?id=${encodeURIComponent(sk.id)}" download>${ic('download', 's')}下载压缩包</a><span class="grow"></span>
        ${can.length ? `<button class="gbtn ask-ok" data-act="all">一键装到 ${can.length} 个客户端</button>` : '<button class="gbtn" data-k="x">完成</button>'}</div></div>`;
  };
  const run = async (act, cids) => {
    const sk = SKILLS.find(x => x.id === id);
    if (act === 'uninstall') {
      const c = sk.clients.find(x => x.id === cids[0]);
      if (!(await askBox(`从 ${c.label} 卸载「${sk.title}」？`, { sub: '整个文件夹挪到软件的 data\\skill-backups 里，不直接删，想恢复可以挪回去。', ok: '卸载', danger: true }))) return;
    }
    cids.forEach(c => busy.add(c)); draw();
    const done = [], bad = [];
    for (const c of cids) {
      const r = await api('/api/skills/' + act, { skill: id, client: c });
      busy.delete(c);
      if (r && r.ok) { done.push(r.client || c); if (r.skills) SKILLS = r.skills; } else bad.push(((sk.clients.find(x => x.id === c) || {}).label || c) + '：' + ((r && r.error) || '失败'));
      draw();
    }
    renderSkillGrid();
    if (bad.length) toast(bad.join('；'), 'err', 6000);
    else if (done.length) toast(act === 'uninstall' ? `已从 ${done.join('、')} 卸载` : `已装到 ${done.join('、')}，重开客户端后生效`, 'ok', 4200);
  };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  const close = () => { el.remove(); removeEventListener('keydown', key, true); };
  el.onclick = e => {
    if (e.target === el || e.target.closest('[data-k="x"]')) return close();
    const b = e.target.closest('[data-act]'); if (!b) return;
    const sk = SKILLS.find(x => x.id === id);
    if (b.dataset.act === 'all') return run('install', sk.clients.filter(c => c.state === 'missing' || c.state === 'outdated').map(c => c.id));
    run(b.dataset.act, [b.dataset.c]);
  };
  addEventListener('keydown', key, true);
  draw(); document.body.appendChild(el);
}
async function openSettings() {
  const r = await api('/api/settings'); const s = r.settings || {};
  const ptab = localStorage.getItem('h3tela_settab') || 'gen';
  openDrawer('设置', `
    <div class="upd" id="updBox"></div>
    <div class="set-tabs" role="tablist"><button data-stab="gen" class="${ptab === 'gen' ? 'on' : ''}">常规</button><button data-stab="gpu" class="${ptab === 'gpu' ? 'on' : ''}">显卡与速度</button><button data-stab="model" class="${ptab === 'model' ? 'on' : ''}">模型精度</button><button data-stab="cache" class="${ptab === 'cache' ? 'on' : ''}">缓存</button><button data-stab="ai" class="${ptab === 'ai' ? 'on' : ''}">AI 控制</button>${r.cloud ? '' : `<button data-stab="skills" class="${ptab === 'skills' ? 'on' : ''}">配套 Skills</button>`}</div>
    <div class="set-pane" data-pane="gen" ${ptab === 'gen' ? '' : 'hidden'}>
    <div class="set-col"><b>模型目录</b><span>留空 = 用本程序文件夹里的 models（把模型包解压到那里，结构和 ComfyUI 的 models 一样：diffusion_models、loras、text_encoders、vae…）。也可以填别处的 models 文件夹，比如 ComfyUI 的；文本编码器和 VAE 名字不一样（比如 uncensored 版）会自动认</span><input class="inp" id="s_models" value="${esc(s.models_dir)}" placeholder="${esc(r.own_models || '')}">
      <span class="set-warn" id="s_mwarn" ${modelsNote(r) ? '' : 'hidden'}>${esc(modelsNote(r))}</span></div>
    ${loraRow()}
    <div class="set-col"><b>tela 程序</b><span>留空 = 用自带的 bin\\tela.exe</span><input class="inp" id="s_exe" value="${esc(s.tela_exe)}" placeholder="${esc(r.own_tela || '')}"></div>
    <div class="set-row"><div class="t"><b>成片码率</b><span>H.264 的 CRF，数字越小画质越好、文件越大。0 是无损，文件很大，有些播放器和剪辑软件打不开</span></div>
      <div class="ctl"><div class="seg" id="s_crf">${[[0, '无损'], [8, '8'], [12, '12'], [16, '16'], [20, '20']].map(([v, n]) => `<button data-v="${v}" class="${+(s.crf ?? 12) === v ? 'on' : ''}">${n}</button>`).join('')}</div></div></div>
    <div class="set-row"><div class="t"><b>出片提醒</b><span>页面在后台时用系统通知提醒</span></div><button class="toggle ${s.notify ? 'on' : ''}" id="s_notify"></button></div>
    ${zoomRow(s)}
    </div>
    <div class="set-pane" data-pane="gpu" ${ptab === 'gpu' ? '' : 'hidden'}>
    <div class="set-eng" id="s_eng">${(() => { const E = r.engine || {}, low = E.driver && E.need_driver && parseInt(E.driver) < E.need_driver;
      return `<b>${E.version ? 'tela 内核 ' + esc(E.version) : '没找到 tela 程序'}</b><span>${E.cuda ? `CUDA ${esc(E.cuda)} 版 · ` : ''}显卡驱动 ${esc(E.driver || '读不到')}${low ? `<em class="set-warn">驱动太旧：这个内核要 ${E.need_driver} 以上的驱动，tela 会启动不了。先更新显卡驱动</em>` : E.need_driver ? ` · 要求 ${E.need_driver} 以上` : ''}</span>`; })()}</div>
    <div class="set-row"><div class="t"><b>显卡</b><span>${(r.gpus || []).length > 1 ? '有多块显卡时选 tela 用哪一块。一次生成只能用一块显卡；换了以后下次启动 tela 时生效。顶上的显卡占用也显示这一块' : '只检测到一块显卡。装了多块显卡时可以在这里选 tela 用哪一块'}</span></div>
      <div class="ctl"><select class="inp" id="s_gpu" style="width:auto;min-width:160px" ${(r.gpus || []).length > 1 ? '' : 'disabled'}>${(r.gpus || []).length ? r.gpus.map(g => `<option value="${g.index}" ${String(s.gpu || '0') === String(g.index) ? 'selected' : ''}>${g.index}：${esc(g.name)} · ${Math.round(g.mem_total / 1024)} GB</option>`).join('') : '<option value="">没检测到 NVIDIA 显卡</option>'}</select></div></div>
    ${vramRow(r, s)}
    ${isNew() ? gpulRow(s) : ''}
    <div class="set-row"><div class="t"><b>编码器常驻内存</b><span>开了编码更快，但要 40GB 以上空闲内存</span></div>
      <div class="ctl"><div class="seg" id="s_pre">${[['auto', '自动'], ['on', '开'], ['off', '关']].map(([v, n]) => `<button data-v="${v}" class="${s.preload_codecs === v ? 'on' : ''}">${n}</button>`).join('')}</div></div></div>
    <div class="set-row"><div class="t"><b>Spark 加速</b><span>tela 的稀疏注意力：除开头 2 步外只算最相关的 20% 注意力。开着快，关掉画质更接近 ComfyUI，但明显变慢，长视频更慢</span></div>
      <div class="ctl"><div class="seg" id="s_spark">${[['on', '开（快）'], ['off', '关（画质优先）']].map(([v, n]) => `<button data-v="${v}" class="${(s.spark || 'on') === v ? 'on' : ''}">${n}</button>`).join('')}</div></div></div>
    ${cap('reblock') ? `<div class="set-row"><div class="t"><b>Spark 分块复用</b><span>Spark 开着时，相邻几步沿用上一步的分块结果，少算一点、更快。默认由 tela 决定；画面有异常再关掉试试</span></div>
      <div class="ctl"><div class="seg" id="s_reuse">${[['auto', '默认'], ['on', '开'], ['off', '关']].map(([v, n]) => `<button data-v="${v}" class="${(s.spark_reuse || 'auto') === v ? 'on' : ''}">${n}</button>`).join('')}</div></div></div>` : ''}
    ${cap('preview') ? `<div class="set-row"><div class="t"><b>采样预览</b><span>生成时每采样完一步，在进度框里放一段预览视频，开头几步就能看到大概的样子，不对可以直接取消。${r.taeh3 ? `已找到清晰预览模型（${esc(r.taeh3)}）` : '没找到 taeh3 小模型，只能看粗略的色块预览（看得出构图和动作）；把 taeh3_decoder_int8.safetensors（约 10 MB）放进模型目录的 vae_approx 文件夹就能看清楚'}。改了要重新加载 tela 才生效</span></div>
      <div class="ctl"><div class="seg" id="s_pv">${[['on', '开'], ['off', '关']].map(([v, n]) => `<button data-v="${v}" class="${(s.sample_preview || 'on') === v ? 'on' : ''}">${n}</button>`).join('')}</div></div></div>` : ''}
    ${cap('spectral') ? `<div class="set-row"><div class="t"><b>Spectral 提速</b><span>前几步先用小画面算，后面恢复原尺寸，tela 实测快约 26%–29%，不多占显存。“极速”连参考图、参考视频一起缩，再快 7%–10%。分窗口、续写、重绘、二采、Remake 这类不兼容的任务自动不开</span></div>
      <div class="ctl"><div class="seg" id="s_spec">${[['off', '关'], ['on', '开'], ['speed', '极速']].map(([v, n]) => `<button data-v="${v}" class="${(s.spectral || 'off') === v ? 'on' : ''}">${n}</button>`).join('')}</div></div></div>` : ''}
    ${cap('liteca') ? `<div class="set-row"><div class="t"><b>LiteCa 步数缓存</b><span>多步生成时复用前几步的结果，tela 实测快 1.7–1.8 倍。只对「标准 25 步」这类 10 步以上的写法有用；Turbo 8 步、分窗口、ControlNet 自动不开</span></div>
      <div class="ctl"><div class="seg" id="s_lite">${[['off', '关'], ['liteca', '开']].map(([v, n]) => `<button data-v="${v}" class="${(s.step_cache || 'off') === v ? 'on' : ''}">${n}</button>`).join('')}</div></div></div>` : ''}
    ${cap('nvenc') ? `<div class="set-row"><div class="t"><b>成片编码</b><span>显卡编码（NVENC）出片更快，画质和 CPU 编码几乎一样（tela 测 47 dB）；显卡编码用不了时自动退回 CPU。要裁尾巴的片子仍用 CPU 无损中转</span></div>
      <div class="ctl"><div class="seg" id="s_enc">${[['libx264', 'CPU'], ['nvenc', '显卡']].map(([v, n]) => `<button data-v="${v}" class="${(s.video_codec || 'libx264') === v ? 'on' : ''}">${n}</button>`).join('')}</div></div></div>` : ''}
    <div class="set-col"><b>额外启动参数</b><span>原样加在 tela serve 后面，例如 --cuda-graph auto</span><input class="inp" id="s_extra" value="${esc(s.extra_args)}" placeholder="可留空"></div>
    </div>
    <div class="set-pane" data-pane="model" ${ptab === 'model' ? '' : 'hidden'}>
    ${isNew() ? `    <div class="set-row"><div class="t"><b>文本编码器精度</b><span>自动：tela 在 text_encoders 里自己挑（有 4 位的优先用 4 位，省显存、编码更快）。官方支持三个文件：int8_convrot、int4（对应 w4a8）、nvfp4_awq（对应 NVFP4，只限 50 系）。指定一种时，模型目录里要有对应的那个文件</span></div>
      <div class="ctl"><div class="seg" id="s_tq">${[['auto', '自动'], ['int8', 'int8'], ['w4a8', '4 位 w4a8'], ['nvfp4a8', 'NVFP4 · 50 系']].map(([v, n]) => `<button data-v="${v}" class="${(s.text_quant || 'auto') === v ? 'on' : ''}">${n}</button>`).join('')}</div></div></div>` : ''}
    <div class="set-col"><b>文本编码器</b><span>tela 只能加载 Qwen3-VL 32B 的 int8 版。这里列出 models\\text_encoders 里的文件，并按文件内容检测过：✓ 能用，？ 格式有差别、没验证过，✗ 用不了</span>
      <select class="inp" id="s_te">${(() => { const L = r.text_encoders || [], cur = s.text_encoder || '';
        return `<option value="">默认（${esc(r.te_default || '')}）</option>` + L.filter(x => !x.default).map(x => `<option value="${esc(x.name)}" ${cur === x.name ? 'selected' : ''}>${{ ok: '✓ ', maybe: '？ ', no: '✗ ' }[x.level] || ''}${esc(x.name)}${{ ok: '', maybe: '（没验证过）', no: '（用不了）' }[x.level] || ''}</option>`).join('')
          + (cur && !L.some(x => x.name === cur) ? `<option value="${esc(cur)}" selected>${esc(cur)}（文件不在了）</option>` : ''); })()}</select></div>
    <div class="hint" id="s_teNote"></div>
    <div class="set-col"><b>视频 VAE 文件</b><span>默认自动扫描模型目录的 vae 文件夹。文件改过名、扫不出来时在这里手动选；按文件内容检测，不看文件名。fp16 的文件只用来读参考素材，出片仍然要 int8 版</span>
      <select class="inp" id="s_vaeF">${(() => { const L = (r.vae && r.vae.files) || [], cur = s.vae_file || '';
        return `<option value="">自动扫描（默认）</option>` + L.map(x => `<option value="${esc(x.name)}" ${cur === x.name ? 'selected' : ''}>${x.level === 'no' ? '✗ ' : '✓ '}${esc(x.name)}${x.level === 'no' ? '（用不了）' : '（' + x.kind + '）'}</option>`).join('')
          + (cur && !L.some(x => x.name === cur) ? `<option value="${esc(cur)}" selected>${esc(cur)}（文件不在了）</option>` : ''); })()}</select></div>
    ${(() => { const D = r.depth || {}; return `<div class="set-col"><b>人脸白模的深度模型</b><span>「原片人脸」选白模时要用 Depth-Anything-V2 Large（${esc(D.hint || 'depth_anything_v2_vitl.pth')}，约 1.3 GB，和 ComfyUI 里深度节点用的是同一个文件）。软件不带这个模型：自己下载后放进模型目录的 depthanything 文件夹会自动找到；放在别处就把文件的完整路径填在这里</span>
      <input class="inp" id="s_depth" list="s_depthL" value="${esc(D.chosen || '')}" placeholder="${esc(D.use ? '留空 = 自动：' + D.use : '留空 = 在模型目录里找')}"><datalist id="s_depthL">${(D.files || []).map(f => `<option value="${esc(f)}">`).join('')}</datalist></div>
    <div class="hint ${D.error ? 'warn' : ''}" id="s_depthNote">${D.error ? esc(D.error) + '<button class="link" data-depthget style="margin-left:6px">打开下载页</button>' : '正在用：' + esc(D.use)}</div>`; })()}
    <div class="set-row"><div class="t"><b>视频 VAE 编码</b><span>读参考视频、参考图用的精度。fp16 更准，但要有 minimax_h3_video_vae_fp16 这个文件，也更占显存</span></div>
      <div class="ctl"><div class="seg" id="s_vaeE">${[['auto', '默认'], ['int8', 'int8'], ['fp16', 'fp16']].map(([v, n]) => `<button data-v="${v}" data-miss="${v !== 'auto' && r.vae && !r.vae[v] ? 1 : ''}" class="${(s.vae_enc || 'auto') === v ? 'on' : ''}">${n}${v !== 'auto' && r.vae && !r.vae[v] ? ' ✗' : ''}</button>`).join('')}</div></div></div>
    <div class="set-row"><div class="t"><b>视频 VAE 解码</b><span>出片用的精度。int4 更省显存、画质略降，但 RTX 50 系显卡不支持（选了 tela 会启动失败）</span></div>
      <div class="ctl"><div class="seg" id="s_vaeD">${[['auto', '默认'], ['int8', 'int8'], ['int4', 'int4']].map(([v, n]) => `<button data-v="${v}" data-nogpu="${v === 'int4' && r.vae && r.vae.int4 === false ? 1 : ''}" class="${(s.vae_dec || 'auto') === v ? 'on' : ''}">${n}${v === 'int4' && r.vae && r.vae.int4 === false ? ' ✗' : ''}</button>`).join('')}</div></div></div>
    </div>
    <div class="set-pane" data-pane="cache" ${ptab === 'cache' ? '' : 'hidden'}>
    <div class="set-col"><b>tela 缓存位置</b><span>tela 把文本编码器的转换结果、提示词编码，以及内存不够时转存到硬盘的临时分片放在这里，加起来可能有几十 GB。留空 = 默认位置；C 盘空间小就改到别的盘（最好是固态硬盘）。改了以后旧位置的缓存不会自动搬过去，可以用下面的「清理缓存」删掉</span><input class="inp" id="s_cache" value="${esc(s.cache_dir || '')}" placeholder="${esc(r.cache_default || '')}"></div>
    <div class="set-row"><div class="t"><b>缓存占用</b><span id="s_csum">正在统计…</span></div><div class="ctl"><button class="gbtn" id="s_cclean">${ic('trash', 's')}清理缓存</button></div></div>
    </div>
    <div class="set-pane" data-pane="ai" ${ptab === 'ai' ? '' : 'hidden'}>
    ${r.mcp ? `<div class="set-col"><b>AI 控制（MCP）</b><span>让 Claude、Cursor、Codex 这类支持 MCP 的 AI 直接控制这个软件：改生成参数、放素材、读分镜 md、提交生成、看进度、取成片，和界面上是同一份参数。点下面的按钮复制配置，加进 AI 客户端的 MCP 设置（Claude Desktop 是 claude_desktop_config.json，Cursor 是 .cursor/mcp.json）；Claude Code 复制命令到终端运行。用的时候软件要开着。</span>
      <div class="mcp-btns"><button class="gbtn" data-mcpcp="json">${ic('doc', 's')}复制 MCP 配置</button><button class="gbtn" data-mcpcp="cc">${ic('doc', 's')}复制 Claude Code 命令</button></div></div>` : ''}
    </div>
    ${r.cloud ? '' : `<div class="set-pane" data-pane="skills" ${ptab === 'skills' ? '' : 'hidden'}>
    <div class="set-col"><b>配套 Skills</b><span>配套 H3 创作 Skills，装进 Codex、Claude、WorkBuddy、豆包这些 AI 客户端以后，跟它说想做什么，它会写好分镜 md 和提示词，拿回这里生成。点一个选要装到哪个客户端；装好后重开那个客户端。</span></div>
    <div class="sk-grid" id="skGrid"><div class="hint">正在查看本机的 AI 客户端…</div></div></div>`}
    <div class="set-foot"><span class="set-saved" id="s_state">改了就自动保存</span><span class="grow"></span>
      <button class="gbtn" id="s_out" title="在资源管理器里打开成片所在的文件夹">${ic('folder', 's')}打开输出文件夹</button></div>
    <div class="hint">成片码率、Spectral、步数缓存、成片编码和 Spark 从下一条任务起生效（改 Spark 会让 tela 重新加载一次模型），其余在下次启动 tela 时生效。</div>`);
  $$('.set-tabs button').forEach(b => b.onclick = () => { localStorage.setItem('h3tela_settab', b.dataset.stab); if (b.dataset.stab === 'skills') skSeen(); $$('.set-tabs button').forEach(x => x.classList.toggle('on', x === b)); $$('.set-pane').forEach(p => p.hidden = p.dataset.pane !== b.dataset.stab); });
  bindUpdate();
  if ($('#skGrid')) loadSkills();
  const segPick = id => $(`#${id} .on`).dataset.v;
  // 改了就存，不用点保存。输入框停手半秒或离开输入框时存；模型目录变了要重新扫描模型
  let saveT = null, lastDir = s.models_dir, lastCache = s.cache_dir || '';
  const saveNow = async () => {
    clearTimeout(saveT);
    const st = $('#s_state'); if (!st) return;
    st.textContent = '保存中…'; st.className = 'set-saved';
    try {
      const x = await api('/api/settings', { tela_exe: $('#s_exe').value.trim(), models_dir: $('#s_models').value.trim(), vram_budget: vramPick(), ui_zoom: zoomPick(), gpu_limit: $('#s_gpul') ? gpulPick() : undefined, gpu: $('#s_gpu') && !$('#s_gpu').disabled ? $('#s_gpu').value : undefined, text_quant: $('#s_tq') ? segPick('s_tq') : undefined, preload_codecs: segPick('s_pre'), extra_args: $('#s_extra').value.trim(), spark: segPick('s_spark'), spark_reuse: $('#s_reuse') ? segPick('s_reuse') : undefined, sample_preview: $('#s_pv') ? segPick('s_pv') : undefined, spectral: $('#s_spec') ? segPick('s_spec') : undefined, step_cache: $('#s_lite') ? segPick('s_lite') : undefined, video_codec: $('#s_enc') ? segPick('s_enc') : undefined, crf: +segPick('s_crf'), text_encoder: $('#s_te') ? $('#s_te').value : '', vae_file: $('#s_vaeF') ? $('#s_vaeF').value : '', vae_enc: segPick('s_vaeE'), vae_dec: segPick('s_vaeD'), cache_dir: $('#s_cache').value.trim(), notify: $('#s_notify').classList.contains('on') });
      if (!x || x.ok === false) throw new Error((x && x.error) || '保存失败');
      SETTINGS = x.settings;
      if (SETTINGS.models_dir !== lastDir) {
        lastDir = SETTINGS.models_dir; CFG = await api('/api/config'); presetFallback(); renderInspector(); renderComposerBar();
        const w = $('#s_mwarn'); if (w) { const n = modelsNote(await api('/api/settings')); w.textContent = n; w.hidden = !n; }
      }
      if ((SETTINGS.cache_dir || '') !== lastCache) { lastCache = SETTINGS.cache_dir || ''; cacheSum(); }
      if ($('#s_state')) { $('#s_state').innerHTML = ic('check', 's') + '已保存'; $('#s_state').className = 'set-saved ok'; }
    } catch (e) { if ($('#s_state')) { $('#s_state').textContent = '没存上：' + e.message; $('#s_state').className = 'set-saved err'; } }
  };
  // 文本编码器 / VAE：选之前先看检测结果。用不了的不让选，弹窗说明原因和去哪里下；没验证过的要确认
  window._modelLinks = r.model_links || [];
  const teOf = n => (r.text_encoders || []).find(x => x.name === n);
  const teNote = () => { const t = teOf($('#s_te').value), el = $('#s_teNote'); if (!el) return;
    el.className = 'hint' + (t && t.level !== 'ok' ? ' warn' : ''); el.textContent = t && t.why ? t.why : ''; };
  if ($('#s_te')) {
    let prev = $('#s_te').value; teNote();
    $('#s_te').onchange = async () => {
      const sel = $('#s_te'), t = teOf(sel.value);
      if (t && t.level === 'no') { sel.value = prev; teNote(); return modelBox('这个文本编码器 tela 用不了', `${t.name}：${t.why}。`, `需要的是 ${r.te_default}，放到 models\\text_encoders。`); }
      if (t && t.level === 'maybe' && !(await askBox('这个文本编码器没验证过', { sub: `${t.why}。可以先试：加载失败的话生成会报错，到时再换回默认。`, ok: '用它试试', cancel: '不用了' }))) { sel.value = prev; teNote(); return; }
      prev = sel.value; teNote(); saveNow();
    };
  }
  if ($('#s_vaeF')) {
    let prev = $('#s_vaeF').value;
    $('#s_vaeF').onchange = () => {
      const sel = $('#s_vaeF'), t = ((r.vae && r.vae.files) || []).find(x => x.name === sel.value);
      if (t && t.level === 'no') { sel.value = prev; return modelBox('这个文件不能当视频 VAE', `${t.name}：${t.why}。`, `需要的是 minimax_h3_video_vae_int8_convrot（fp16 版可选），放到 ${r.vae.dir}。`); }
      prev = sel.value; saveNow();
      if (t && t.kind === 'fp16') toast('fp16 的视频 VAE 只用来读参考素材；出片仍然用 int8 版', 'info', 5000);
    };
  }
  $$('#s_vaeE button, #s_vaeD button').forEach(b => b.addEventListener('click', e => {
    if (b.dataset.miss) { e.stopImmediatePropagation(); modelBox('缺少这个精度的视频 VAE', `模型目录的 vae 文件夹里没有 ${b.dataset.v} 版的视频 VAE${b.dataset.v === 'fp16' ? '（' + r.vae.fp16_file + '）' : ''}，或者文件不对。`, `下载后放到 ${r.vae.dir}`); }
    else if (b.dataset.nogpu) { e.stopImmediatePropagation(); modelBox('这块显卡不支持 int4 解码', 'tela 的 int4 解码只支持 RTX 40 系及更早的显卡，RTX 50 系上选了会启动失败。', '用默认或 int8 即可。', false); }
  }, true));
  bindVramRow(r, saveNow); bindLoraRow();
  bindZoomRow(saveNow);
  bindGpulRow(saveNow);
  if ($('#s_gpu')) $('#s_gpu').onchange = () => saveNow();
  $$('#s_tq button, #s_pre button, #s_spark button, #s_reuse button, #s_spec button, #s_lite button, #s_enc button, #s_crf button, #s_vaeE button, #s_vaeD button').forEach(b => b.onclick = () => { $$('button', b.parentNode).forEach(x => x.classList.toggle('on', x === b)); saveNow(); });
  $('#s_notify').onclick = e => { e.currentTarget.classList.toggle('on'); saveNow(); };
  ['s_exe', 's_models', 's_extra'].forEach(id => { const el = $('#' + id); el.addEventListener('input', () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 600); }); el.addEventListener('change', saveNow); });
  $('#s_out').onclick = () => api('/api/open_dir', { dir: 'outputs' });
  $('#s_cache').addEventListener('change', saveNow);       // 只在离开输入框或回车时存：边打字边存会建出半截的文件夹
  $('#s_cache').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
  $('#s_cclean').onclick = openCacheClean;
  if ($('#s_depth')) $('#s_depth').addEventListener('change', async () => {
    let x; try { x = await api('/api/settings', { depth_model: $('#s_depth').value.trim() }); } catch (e) { x = { ok: false, error: e.message }; }
    await loadDepth(); const D = DEPTH || {}, el = $('#s_depthNote'), bad = !x.ok || D.error;
    if (el) { el.className = 'hint' + (bad ? ' warn' : ''); el.innerHTML = !x.ok ? esc(x.error || '没存上') : D.error ? esc(D.error) + '<button class="link" data-depthget style="margin-left:6px">打开下载页</button>' : '正在用：' + esc(D.use || ''); } });
  cacheSum();
}

// ================================================================== tela 缓存
const gb = n => n >= 2 ** 30 ? (n / 2 ** 30).toFixed(n >= 10 * 2 ** 30 ? 0 : 1) + ' GB' : n >= 2 ** 20 ? Math.round(n / 2 ** 20) + ' MB' : n > 0 ? '< 1 MB' : '0';
async function cacheSum() {
  const el = $('#s_csum'); if (!el) return;
  const c = await api('/api/cache').catch(() => null);
  if (!$('#s_csum')) return;
  if (!c || !c.ok) { el.textContent = '统计不出来'; return; }
  const left = c.items.filter(i => i.suggest).reduce((a, i) => a + i.size, 0);
  el.innerHTML = `共 <i class="csn">${gb(c.total)}</i>${c.free != null ? `，缓存所在的盘还剩 ${gb(c.free)}` : ''}${left ? `；其中 <i class="csn">${gb(left)}</i> 是 tela 留下的临时分片，可以放心删` : ''}`;
}
async function openCacheClean() {
  const c = await api('/api/cache').catch(() => null);
  if (!c || !c.ok) return toast('缓存统计不出来', 'err');
  const items = c.items.filter(i => i.size > 0 || i.kind === 'spill');
  if (!items.length) return toast('没有缓存可以清理', 'ok');
  const el = document.createElement('div'); el.className = 'ask';
  const row = (it, i) => `<label class="cc-row ${it.busy ? 'busy' : ''}"><input type="checkbox" data-i="${i}" ${it.suggest ? 'checked' : ''} ${it.busy ? 'disabled' : ''}>
    <span class="cc-t"><b>${esc(it.label)}</b><em>${esc(it.note)}</em><code>${esc(it.path)}</code></span><span class="cc-s">${gb(it.size)}</span></label>`;
  el.innerHTML = `<div class="ask-box cc" role="dialog" aria-modal="true"><h3>清理 tela 缓存</h3>
    <p>${c.tela_running ? 'tela 正在运行，它在用的缓存这时删不了（灰色的）。要全部能删，先点状态条里的释放按钮停掉 tela。' : '勾选要删的。缓存删了不影响模型和成片，只是下次用到时 tela 会重新生成。'}</p>
    <div class="cc-list">${items.map(row).join('')}</div>
    <div class="ask-foot"><button class="gbtn" data-k="x">取消</button><button class="gbtn ask-ok danger" data-k="ok"></button></div></div>`;
  const pick = () => $$('input[data-i]:checked', el).map(x => items[+x.dataset.i]);
  const sync = () => { const s = pick(), b = $('.ask-ok', el); b.disabled = !s.length; b.textContent = s.length ? `删除选中的 ${gb(s.reduce((a, i) => a + i.size, 0))}` : '先勾选要删的'; };
  const done = () => { el.remove(); removeEventListener('keydown', key, true); };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); done(); } };
  el.addEventListener('change', sync);
  el.onclick = async e => {
    const b = e.target.closest('[data-k]');
    if (e.target === el || (b && b.dataset.k === 'x')) return done();
    if (!b || b.dataset.k !== 'ok' || b.disabled) return;
    const sel = pick(); b.disabled = true; b.textContent = '正在删…';
    const r = await api('/api/cache/clean', { paths: sel.map(i => i.path) }).catch(() => null);
    done();
    if (!r) return toast('清理失败', 'err');
    toast(`腾出了 ${gb(r.freed || 0)}` + (r.failed && r.failed.length ? `；没删掉：${r.failed.join('；')}` : ''), r.failed && r.failed.length ? 'err' : 'ok', 6000);
    cacheSum();
  };
  addEventListener('keydown', key, true);
  document.body.appendChild(el); sync();
}

// ================================================================== 标签与整体
function renderTabs() {
  $('#tabs').innerHTML = TAB_IDS.map((k, i) => `<button class="tab ${k === tab ? 'active' : ''}" data-tab="${k}" title="${TABS[k].name} · Alt ${i + 1}">${ic(TABS[k].icon)}<span>${TABS[k].label || TABS[k].short}</span></button>`).join('');
  moveInd();
  $$('.tab').forEach(b => b.onclick = () => switchTab(b.dataset.tab));
}
function moveInd() { const a = $('.tab.active'), ind = $('#tabInd'); if (a && ind) { ind.style.left = a.offsetLeft + 'px'; ind.style.width = a.offsetWidth + 'px'; } }
// 每页顶部的横幅：封面图、标题、说明、要点
const HERO = {
  ref: { cover: 'mine-motion', tag: 'Ref2VA', p: '把参考视频里的人换成人物图里的人，或者让人物图里的人做视频里的动作。动作、镜头和声音跟着原视频走。', meta: [['video', '参考视频定动作'], ['image', '人物图定长相'], ['scissors', `截取最长 ${MAX_SEC / 60} 分钟`], ['music', '保留原片声音']] },
  fl: { cover: 'tool-video-extend', tag: 'FL2VA', p: '给出第一帧和最后一帧，中间怎么动交给模型。首尾帧都可以只给一张。', meta: [['frame', '首帧 / 尾帧'], ['zap', 'Turbo 8 步'], ['music', '自动配声音']] },
  t2v: { cover: 'tool-video-generation', tag: 'T2VA', p: '只写文字，生成带声音的视频。可以写台词，让人物开口说话。', meta: [['doc', '纯文字'], ['mic', '台词对口型'], ['music', '自动配声音']] },
  img: { cover: 'tool-image-generation', tag: 'H3 Image', p: '文字生图，也可以放参考图来改图。分辨率最高 16MP，一次可以出多张。', meta: [['image', '参考图可选'], ['max', '最高 16MP'], ['layers', '一次多张']] },
};
function renderHero() {
  const h = HERO[tab];
  $('#heroT').innerHTML = `${esc(TABS[tab].name)}<em>${h.tag}</em>`;
  $('#heroP').textContent = h.p;
  $('#mega').textContent = h.tag;
}
function renderAll() { renderHero(); renderAssets(); renderComposer(); renderInspector(); renderStage(); renderDock(true); }
function switchTab(t) {
  tab = t; localStorage.setItem('h3tela_tab', t);
  $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === t)); moveInd();
  if (!sel[t]) { const h = HIST.find(x => x.tab === t && x.status === 'done'); if (h) sel[t] = h.id; }
  closePop(); closeSheet(); renderAll();
}
// 嵌在画布里：画布切深浅色时发 {type:'studio-theme', theme}
addEventListener('message', e => {
  const d = e.data;
  if (!d || d.type !== 'studio-theme' || !document.documentElement.classList.contains('embed-canvas')) return;
  document.documentElement.classList.toggle('theme-dark', d.theme === 'dark');
  try { renderThemeBtn(); } catch (_) { }
});
function renderThemeBtn() { $('#bTheme').innerHTML = ic(document.documentElement.classList.contains('theme-dark') ? 'sun' : 'moon'); }

async function init() {
  loadState();
  $('#bLib').innerHTML = ic('layers'); $('#bLog').innerHTML = ic('terminal'); $('#bFree').innerHTML = ic('zap'); $('#bFree').onclick = e => { e.stopPropagation(); freeMenu(); }; $('#bSet').innerHTML = ic('sliders'); renderThemeBtn();
  $('#bLib2').innerHTML = ic('layers', 's') + '素材库'; $('#bOut').innerHTML = ic('folder', 's') + '输出'; $('#bReset').innerHTML = ic('redo', 's') + '重置';
  $('#dwClose').innerHTML = ic('x');
  renderTabs();
  try { [CFG, SETTINGS] = await Promise.all([api('/api/config').then(c => { if (c && c.model_links) window._modelLinks = c.model_links; return c; }), api('/api/settings').then(r => { APP_VER = vs(r.version || ''); CLOUD = !!r.cloud; document.documentElement.classList.toggle('cloud', CLOUD); return r.settings; })]); } catch (e) { toast('读取模型列表失败', 'err'); }
  sendUiZoom();
  if (CFG && CFG.checkpoints) presetFallback();
  bindAssets(); bindComposer(); bindInspector(); bindDock();
  $('#bLib').onclick = () => openLib(); $('#bLib2').onclick = () => openLib();
  $('#bLog').onclick = openLog; $('#bSet').onclick = openSettings;
  $('#status').onclick = statusMenu;
  $('#bOut').onclick = () => api('/api/open_dir', { dir: 'outputs' });
  $('#bReset').onclick = () => { if (sheetKey === 'model') return refreshModels(); const s = S(), d = DEF(tab); ST[tab] = Object.assign(d, { assets: s.assets, prompt: s.prompt, neg: s.neg, showNeg: s.showNeg }); save(); renderInspector(); renderComposerBar(); toast('本页参数已恢复默认', 'info'); };
  $('#bTheme').onclick = () => { const d = document.documentElement.classList.toggle('theme-dark'); localStorage.setItem('h3tela_theme', d ? 'dark' : 'light'); renderThemeBtn(); };
  $('#scrim').onclick = closeDrawer; $('#dwClose').onclick = closeDrawer;
  document.addEventListener('keydown', e => {
    if (e.ctrlKey && e.key === 'Enter') { e.preventDefault(); submit(); }
    if (e.altKey && /^[1-4]$/.test(e.key)) { e.preventDefault(); switchTab(TAB_IDS[+e.key - 1]); }
    if (e.key === 'Escape') { closeSheet(); closePop(); $('#menu')?.remove(); $('.lightbox')?.remove(); closeDrawer(); }
  });
  addEventListener('resize', () => { moveInd(); if (sheetKey) placeSheet(); });
  document.fonts && document.fonts.ready.then(moveInd);
  await loadHist();
  switchTab(tab);
  updBoot();
  setTimeout(skBoot, 3000);
  poll(); setInterval(poll, 1000);
  renderVer();
  setTimeout(annBoot, 1200);
}

// ================================================================== 公告弹窗：样子照画布客户端（顶部视频 / 图片贴边，下面标题、正文、按钮，一次一条翻页）
// 内容是 tela 自己的公告清单（server.py 的 ANNOUNCE_URL），和画布的分开。每次启动都弹，勾「今天不再显示」当天不弹；右上角 × 随时能关
let ANN = [];
const annToday = () => new Date().toLocaleDateString('sv');
function annBody(t) {
  return String(t || '').trim().split(/\n\s*\n/).map(p => '<p>' + esc(p).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>') + '</p>').join('');
}
function annDot() { const a = $('.avatar'); if (!a) return; const seen = new Set(JSON.parse(localStorage.getItem('h3tela_ann_seen') || '[]')); a.classList.toggle('ann-unread', ANN.some(x => !seen.has(x.id))); }
async function annBoot() {
  try { ANN = (await api('/api/announce')).items || []; } catch (e) { ANN = []; }
  const av = $('.avatar');
  if (av && !av.dataset.ann) { av.dataset.ann = 1; av.style.cursor = 'pointer'; av.addEventListener('click', () => annOpen(false)); }
  annDot();
  if (ANN.length && localStorage.getItem('h3tela_ann_skip') !== annToday()) annOpen(true);
}
async function annOpen(auto) {
  if (!auto) { try { ANN = (await api('/api/announce')).items || []; } catch (e) { } }
  if (!ANN.length) return toast('现在没有公告', 'info');
  $('.ann')?.remove();
  let i = 0;
  const el = document.createElement('div'); el.className = 'ann';
  el.innerHTML = `<div class="ann-box" role="dialog" aria-modal="true"><button class="ann-x" aria-label="关闭" title="关闭">${ic('x')}</button><div class="ann-page"></div>
    <div class="ann-foot">${auto ? '<label class="ann-skip"><input type="checkbox">今天不再显示</label>' : ''}<span class="grow"></span><span class="ann-n num"></span>
      <button class="gbtn ann-prev">上一个</button><button class="gbtn ask-ok ann-next">下一个</button></div></div>`;
  const seen = new Set(JSON.parse(localStorage.getItem('h3tela_ann_seen') || '[]'));
  const close = () => {
    if ($('.ann-skip input', el)?.checked) localStorage.setItem('h3tela_ann_skip', annToday());
    el.remove(); removeEventListener('keydown', key, true); annDot();
  };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } };
  const draw = () => {
    const a = ANN[i], last = i === ANN.length - 1, vid = /\.(mp4|webm)(\?|$)/i.test(a.media || '');
    seen.add(a.id); localStorage.setItem('h3tela_ann_seen', JSON.stringify([...seen].slice(-200)));
    $('.ann-page', el).innerHTML = (a.media ? `<div class="ann-media">${vid ? `<video src="${esc(a.media)}" ${a.poster ? `poster="${esc(a.poster)}"` : ''} autoplay muted loop playsinline controls disablepictureinpicture></video>` : `<img src="${esc(a.media)}" alt="">`}</div>` : '')
      + `<div class="ann-text"><h3>${a.new ? '<span class="ann-new">NEW</span>' : ''}${esc(a.title)}</h3>${a.body ? `<div class="ann-body">${annBody(a.body)}</div>` : ''}
        ${a.buttons.length ? `<div class="ann-btns">${a.buttons.map((b, k) => `<button class="gbtn ${k ? '' : 'ask-ok'}" data-u="${esc(b.url)}">${esc(b.text)}</button>`).join('')}</div>` : ''}</div>`;
    $('.ann-box', el).classList.toggle('no-media', !a.media);
    $('.ann-n', el).textContent = ANN.length > 1 ? `${i + 1} / ${ANN.length}` : '';
    $('.ann-prev', el).hidden = i === 0;
    $('.ann-next', el).textContent = last ? '知道了' : '下一个';
  };
  el.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.u) {
      const u = b.dataset.u, x = await api('/api/open_url', { url: u }).catch(() => null);
      if (!x || !x.ok) { if (WV) window.open(u, '_blank'); else window.open(u, '_blank', 'noopener'); }
      return;
    }
    if (b.classList.contains('ann-prev')) { i = Math.max(0, i - 1); draw(); }
    else if (b.classList.contains('ann-next')) { if (i < ANN.length - 1) { i++; draw(); } else close(); }
    else if (b.classList.contains('ann-x')) close();
  };
  addEventListener('keydown', key, true);
  document.body.appendChild(el);
  draw();
}

// 左上角头像下面的小版本号
let APP_VER = '';
function renderVer() { const el = $('#appVer'); if (!el || !APP_VER) return; el.textContent = 'v' + APP_VER; el.parentNode.title = `WangYi AI Studio v${APP_VER} · 点开看公告`; }
init();


// ================================================================== 可拖动的布局
// 左右两栏的宽度、提示词框的高度都能拖；双击分隔条恢复默认。进度条可以拖到画面任意位置，双击归位。
(function layoutTweaks() {
  const root = document.documentElement, LS = localStorage;
  const setVar = (k, v) => v ? root.style.setProperty(k, v + 'px') : root.style.removeProperty(k);
  setVar('--cw', +LS.getItem('h3tela_cw')); setVar('--rw', +LS.getItem('h3tela_rw'));
  const drag = (el, onMove, onEnd, onReset) => {
    el.addEventListener('pointerdown', e => {
      if (e.button) return; e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('drag'); document.body.classList.add('resizing');
      const mv = ev => onMove(ev), up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.classList.remove('drag'); document.body.classList.remove('resizing'); onEnd && onEnd(); };
      el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    });
    el.addEventListener('dblclick', onReset);
  };
  const after = () => { if (typeof placeSheet === 'function' && sheetKey) placeSheet(); };
  let cw, rw, ph;
  drag($('#spL'), e => { cw = Math.round(clamp(e.clientX - 20, 220, Math.min(560, innerWidth * .4))); setVar('--cw', cw); }, () => { if (cw) LS.setItem('h3tela_cw', cw); after(); }, () => { LS.removeItem('h3tela_cw'); setVar('--cw', 0); });
  drag($('#spR'), e => { rw = Math.round(clamp(innerWidth - e.clientX - 20, 96, Math.min(420, innerWidth * .3))); setVar('--rw', rw); }, () => { if (rw) LS.setItem('h3tela_rw', rw); after(); }, () => { LS.removeItem('h3tela_rw'); setVar('--rw', 0); });
  let y0, h0;
  $('#spP').addEventListener('pointerdown', e => { y0 = e.clientY; h0 = $('#prompt').offsetHeight; }, true);
  drag($('#spP'), e => { ph = Math.round(clamp(h0 + (y0 - e.clientY), 56, innerHeight * .6)); const ta = $('#prompt'); ta.style.maxHeight = 'none'; ta.style.height = ph + 'px'; paintPrompt(); }, () => { if (ph) LS.setItem('h3tela_ph', ph); after(); }, () => { LS.removeItem('h3tela_ph'); autoGrow(); });

  // 进度条：按住空白处拖动（按钮照常点），位置按画面区的比例记住
  const run = $('#run'), wrap = run.parentNode;
  const place = p => {
    if (!p || p.b == null) { run.style.left = run.style.top = run.style.bottom = run.style.transform = ''; return; }
    // 按下沿定位：进度条位置不动，上面的采样预览出来时往上长
    const W = wrap.clientWidth, H = wrap.clientHeight, w = run.offsetWidth || 540, h = run.offsetHeight || 110;
    run.style.left = clamp(p.x * W, 0, Math.max(0, W - w)) + 'px'; run.style.bottom = clamp(p.b * H, 0, Math.max(0, H - h)) + 'px'; run.style.top = 'auto'; run.style.transform = 'none';
  };
  let rp = null; try { rp = JSON.parse(LS.getItem('h3tela_run2') || 'null'); } catch (e) { }
  window.runSetPos = p => { rp = p; LS.setItem('h3tela_run2', JSON.stringify(p)); place(p); };     // 拖预览框的角缩放时用
  place(rp);
  new MutationObserver(() => { if (rp && !run.classList.contains('hidden')) place(rp); }).observe(run, { attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', () => rp && place(rp));
  run.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('button, a, input, .pvcorner')) return;
    e.preventDefault(); run.setPointerCapture(e.pointerId); run.classList.add('drag');
    const r = run.getBoundingClientRect(), wr = wrap.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    const mv = ev => { rp = { x: (ev.clientX - dx - wr.left) / wr.width, b: (wr.bottom - (ev.clientY - dy + r.height)) / wr.height }; place(rp); };
    const up = () => { run.removeEventListener('pointermove', mv); run.removeEventListener('pointerup', up); run.removeEventListener('pointercancel', up); run.classList.remove('drag'); if (rp) LS.setItem('h3tela_run2', JSON.stringify(rp)); };
    run.addEventListener('pointermove', mv); run.addEventListener('pointerup', up); run.addEventListener('pointercancel', up);
  });
  run.addEventListener('dblclick', e => { if (e.target.closest('button, a')) return; rp = null; LS.removeItem('h3tela_run2'); LS.removeItem('h3tela_run'); place(null); });
})();


// ================================================================== 完成提醒：系统通知 + 提示音 + 标签页标题闪动
let _ac = null, _titleT = null;
const TITLE0 = document.title;
function armSound() { try { _ac = _ac || new (window.AudioContext || window.webkitAudioContext)(); if (_ac.state === 'suspended') _ac.resume(); } catch (e) { } }
function chime(ok) {
  if (!_ac) return;
  try {
    if (_ac.state === 'suspended') _ac.resume();
    const t0 = _ac.currentTime + 0.02;
    (ok ? [[784, 0], [988, .14], [1319, .28]] : [[392, 0], [311, .2]]).forEach(([f, dt]) => {
      const o = _ac.createOscillator(), g = _ac.createGain();
      o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(_ac.destination);
      g.gain.setValueAtTime(0.0001, t0 + dt); g.gain.exponentialRampToValueAtTime(0.22, t0 + dt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.55);
      o.start(t0 + dt); o.stop(t0 + dt + 0.6);
    });
  } catch (e) { }
}
function notifyDone(ok, title, body, poster) {
  if (SETTINGS.notify === false) return;
  chime(ok);
  if ('Notification' in window && Notification.permission === 'granted') {
    try { const n = new Notification(title, { body, icon: poster ? fileUrl(poster) : undefined, tag: 'tela-done' }); n.onclick = () => { window.focus(); n.close(); }; } catch (e) { }
  }
  if (document.hidden) {
    clearInterval(_titleT); let on = false;
    _titleT = setInterval(() => { on = !on; document.title = on ? (ok ? '✅ 出片了' : '⚠ 任务失败') : TITLE0; }, 900);
  }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) { clearInterval(_titleT); document.title = TITLE0; } });

// ================================================================== 提示词里的标签：鼠标移上去显示对应的参考图 / 参考视频
(function refTips() {
  const tip = document.createElement('div'); tip.className = 'reftip hidden'; document.body.appendChild(tip);
  let curKey = '';
  const assetOf = name => {
    const m = /^(Picture|Video) ?(\d+)$/.exec(name || ''); if (!m) return null;
    const tk = tokens(), s = S();
    for (const sl of TABS[tab].slots) { const i = (tk[sl.key] || []).indexOf(`${m[1]} ${m[2]}`); if (i >= 0) return s.assets[sl.key][i]; }
    return null;
  };
  const hide = () => { if (!curKey) return; curKey = ''; tip.classList.add('hidden'); tip.innerHTML = ''; };
  const show = (name, rect) => {
    const x = assetOf(name);
    if (!x) return hide();
    const key = name + '|' + x.path;
    if (key !== curKey) {
      curKey = key;
      const tr = x.kind === 'video' ? trimOf(x) : null;
      tip.innerHTML = (x.kind === 'video'
        ? `<video src="${fileUrl(x.path)}#t=${tr.s.toFixed(2)}" ${x.poster ? `poster="${fileUrl(x.poster)}"` : ''} muted autoplay loop playsinline></video>`
        : `<img src="${fileUrl(x.path)}" alt="">`) + `<div class="rt-cap"><b>&lt;${name}&gt;</b><span>${esc(x.name || '')}</span></div>`;
      if (tr) { const v = tip.querySelector('video'); v.addEventListener('timeupdate', () => { if (v.currentTime > tr.e || v.currentTime < tr.s - 0.1) v.currentTime = tr.s; }); }
      tip.classList.remove('hidden');
    }
    const w = tip.offsetWidth || 220, h = tip.offsetHeight || 300;
    tip.style.left = clamp(rect.left + rect.width / 2 - w / 2, 8, innerWidth - w - 8) + 'px';
    // 放在标签上方时按底边对齐：图片是后加载的，加载完卡片变高只会往上长，不会往下盖住标签
    const above = rect.top - 10 > innerHeight - rect.bottom - 10;
    if (above) { tip.style.top = 'auto'; tip.style.bottom = (innerHeight - rect.top + 10) + 'px'; tip.style.setProperty('--rt-max', Math.max(120, rect.top - 70) + 'px'); }
    else { tip.style.bottom = 'auto'; tip.style.top = (rect.bottom + 10) + 'px'; tip.style.setProperty('--rt-max', Math.max(120, innerHeight - rect.bottom - 70) + 'px'); }
  };
  // 提示词框：文字在 textarea 里，标签的色块在下面那层镜像里，按坐标找鼠标压着哪个标签
  const ta = $('#prompt');
  ta.addEventListener('mousemove', e => {
    for (const mk of $$('#promptHl mark:not(.d)')) {
      for (const r of mk.getClientRects()) {
        if (e.clientX >= r.left - 2 && e.clientX <= r.right + 2 && e.clientY >= r.top - 2 && e.clientY <= r.bottom + 2) return show(mk.textContent.replace(/[<>]/g, ''), r);
      }
    }
    hide();
  });
  ta.addEventListener('mouseleave', hide); ta.addEventListener('input', hide); ta.addEventListener('scroll', hide);
  // 下面那排「Picture 1 / Video 1」按钮也一样
  $('#compBar').addEventListener('mouseover', e => { const b = e.target.closest('.tok[data-ins]'); if (b) show(b.dataset.ins.replace(/[<>]/g, ''), b.getBoundingClientRect()); });
  $('#compBar').addEventListener('mouseout', e => { const b = e.target.closest('.tok[data-ins]'); if (b && !b.contains(e.relatedTarget)) hide(); });
})();

// ================================================================== Easy H3 分镜 md：读取 → 逐块排队 → 续接 → 合并
const MD_ALIAS = {};
[['hold', '定格 开头定格'], ['segment', 'segmentation 分段 分段方式'], ['video', '视频 参考视频'], ['sound', '声音 音频输出'], ['passthrough', '原片 原片直出 直出'],
 ['mode', '模式'], ['aspect', 'aspect_ratio 画幅 画幅比例 比例'], ['first', '首帧 首帧图'], ['transition', '转场 过渡'], ['face_blur', '脸部模糊 模糊 blur faceblur'], ['face_mode', '原片人脸 人脸 白模 facemode'], ['face_mask', '遮罩 遮罩尺寸 facemask'],
 ['blur_people', '模糊人物 模糊的人 people'], ['audio', '音频 音频卡']].forEach(([k, a]) => a.split(' ').forEach(x => MD_ALIAS[x] = k));
const MD_OFF = ['0', 'false', 'no', 'off', '否', '不', '硬切', '不用'];
const MD_NONE = ['none', 'no', 'off', '0', 'false', '-', '无', '空', '不送', '不用', '关'];
const MD_SEG = { 不分段: 'whole', 整段: 'whole', 关闭: 'whole', 关: 'whole', whole: 'whole', off: 'whole', 帧窗口: 'chain', 接续: 'chain', chain: 'chain', 上下文窗口: 'context', 上下文: 'context', context: 'context' };
const MD_SOUND = { source: 'forced', 原声: 'forced', 原声音频: 'forced', generated: 'generate', 生成: 'generate', 生成音频: 'generate' };
// 原片人脸：@face_mode white / white:N / off，@face_mask 130,-10；以前的 @face_blur N（模糊）当白模，off = 不处理。null = md 没写
const mdFace = d => {
  if (!('face_mode' in d) && !('face_blur' in d) && !('face_mask' in d)) return null;
  const off = x => ['0', '关', 'off', 'none', 'no', 'false', '不模糊', '不处理', '无'].includes(String(x || '').trim().toLowerCase());
  if (('face_mode' in d && off(d.face_mode)) || (!('face_mode' in d) && 'face_blur' in d && off(d.face_blur))) return '';
  const c = { ...FACE_DEF }, m = /^(?:white|白模)(?:_model)?\s*[:：]\s*(\d)/i.exec(String(d.face_mode || '').trim());
  if (m) c.depth = clamp(+m[1], 1, 6);
  const k = /^\s*(\d+)\s*%?\s*(?:[,，]\s*(-?\d+)\s*%?)?/.exec(String(d.face_mask || ''));
  if (k) { c.mask = clamp(+k[1], 60, 300); if (k[2] != null) c.up = clamp(+k[2], -50, 50); }
  return faceStr(c);
};
const MD_SKIP = { relay: '@relay 接力', split: '@split 块内再分', transition: '@transition 叠化转场', blur_people: '@blur_people 模糊人物', audio: '@audio 音频分块', mode: '@mode 模式' };
function mdTime(t) {
  t = String(t || '').trim(); if (!t) return NaN;
  const p = t.split(/[:：]/).map(Number);
  return p.length <= 3 && p.every(x => isFinite(x)) ? p.reduce((a, b) => a * 60 + b, 0) : NaN;
}
function parseShotMd(text) {
  const SEN = /^=+\s*FEIHOU_SHOT\s+(\d+)\s*=+\s*$/i, DIR = /^@([A-Za-z_\u4e00-\u9fff]+)(?:(?:\s*[:：=＝]\s*|\s+)(.*?))?\s*$/;
  const key = k => { k = k.trim().toLowerCase(); return MD_ALIAS[k] || k; };
  const flag = v => !MD_OFF.includes(String(v || '').trim().toLowerCase());
  const seg = v => MD_SEG[String(v || '').trim().split(/[\s,，;；、]+/)[0].toLowerCase()] || '';
  const head = {}, raw = []; let cur = null;
  for (const ln of String(text).replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const m = SEN.exec(ln.trim());
    if (m) { cur = { n: +m[1], lines: [] }; raw.push(cur); continue; }
    if (cur) cur.lines.push(ln);
    else { const d = DIR.exec(ln.trim()); if (d) head[key(d[1])] = (d[2] || '').trim(); }
  }
  // @segment context,window=192,overlap=39 / @分段 上下文窗口 窗口=260 重叠=34：窗口和重叠的帧数也读出来
  const segNum = v => { const o = {}; String(v || '').split(/[,，;；、\s]+/).forEach(x => { const m = /^(window|length|窗口|长度|overlap|重叠)\s*[=＝:：]\s*(\d+)/i.exec(x); if (m) o[/^(overlap|重叠)$/i.test(m[1]) ? 'ov' : 'win'] = +m[2]; });
    if (o.ov) o.ov = { 34: 39, 68: 73, 102: 107 }[o.ov] || o.ov; return o; };
  const md = { hold: 'hold' in head ? Math.max(0, parseFloat(head.hold) || 0) : 0, seg: seg(head.segment), segNum: segNum(head.segment), blur: mdFace(head),
    aspect: (m => m && +m[1] > 0 && +m[2] > 0 ? `${+m[1]}:${+m[2]}` : '')(/^(\d+)\s*[:：xX×\/]\s*(\d+)$/.exec((head.aspect || '').trim())), blocks: [], errors: [], skipped: new Set() };
  Object.keys(head).forEach(k => { if (MD_SKIP[k] && !(k === 'mode')) md.skipped.add(MD_SKIP[k]); });
  for (const b of raw) {
    const d = {}; let start = 0;
    for (let i = 0; i < b.lines.length; i++) {
      const t = b.lines[i].trim();
      if (!t) { start = i + 1; continue; }
      const m = DIR.exec(t); if (!m) break;
      d[key(m[1])] = (m[2] || '').trim(); start = i + 1;
    }
    let prompt = b.lines.slice(start).join('\n').trim()
      .replace(/@\s*(?:图片|图像|Picture|Image)\s*(\d+)/gi, '<Picture $1>').replace(/@\s*(?:视频|Video)\s*(\d+)/gi, '<Video $1>').replace(/@\s*(?:音频|音乐|Audio)\s*(\d+)/gi, '<Audio $1>')
      .replace(/<\s*(?:图片|图像)\s*(\d+)\s*>/g, '<Picture $1>').replace(/<\s*视频\s*(\d+)\s*>/g, '<Video $1>').replace(/<\s*音频\s*(\d+)\s*>/g, '<Audio $1>');
    if (!('range' in d)) { md.errors.push(`分镜 ${b.n} 缺少 @range`); continue; }
    const tt = d.range.trim().split(/\s*[-–—~～至]\s*/).map(mdTime);
    if (tt.length !== 2 || !(tt[1] > tt[0])) { md.errors.push(`分镜 ${b.n} 的 @range 读不懂：${d.range}`); continue; }
    let pics = null;
    if ('pictures' in d) pics = (!d.pictures || MD_NONE.includes(d.pictures.toLowerCase())) ? [] : d.pictures.split(/[\s,，;；、]+/).map(x => parseInt(x, 10)).filter(x => x > 0);
    const blk = { n: b.n, start: tt[0], end: tt[1], pics, prompt,
      video: !('video' in d && MD_NONE.includes(d.video.toLowerCase())),
      cont: 'continue' in d && flag(d.continue), pass: 'passthrough' in d && flag(d.passthrough),
      audio: MD_SOUND[(d.sound || '').toLowerCase()] || '', seg: seg(d.segment), segNum: segNum(d.segment), blur: mdFace(d), first: parseInt(d.first, 10) || 0 };
    if (!blk.pass && !prompt) { md.errors.push(`分镜 ${b.n} 没有提示词`); continue; }
    Object.keys(d).forEach(k => { if (MD_SKIP[k] && k !== 'mode') md.skipped.add(MD_SKIP[k]); });
    md.blocks.push(blk);
  }
  md.skipped = [...md.skipped];
  return md;
}
// 每一块落到当前页面的素材上：算出取参考视频的哪一段、多少帧，以及这块能不能跑
function planShotMd(md) {
  const s = S(), g = guideOf('ref'), d = (g && g.meta && g.meta.duration) || 0, np = s.assets.pics.length;
  return md.blocks.map(b => {
    const p = { b, len: b.end - b.start, bad: '', vs: 0, ve: 0 };
    // @continue 在这里的意思是：这一块打开「长视频分窗口」（不做 Easy H3 那种接上一块尾帧的续接）
    const win = b.cont ? true : (b.seg || md.seg) ? (b.seg || md.seg) !== 'whole' : null;
    p.win = win;
    p.blur = b.video && !b.pass ? (b.blur != null ? b.blur : md.blur != null ? md.blur : (s.faceBlur || '')) : '';      // md 里写了就按 md，没写按页面设置
    const sn = b.seg ? b.segNum : md.segNum;
    if (win && sn.win >= 22 && (sn.win - 5) % 17 === 0) { p.winFrames = sn.win; if (sn.ov >= 5 && sn.ov < sn.win && (sn.ov - 5) % 17 === 0) p.winOverlap = sn.ov; }
    if (b.video || b.pass) {
      p.vs = Math.max(0, b.start - md.hold); p.ve = b.end - md.hold;
      if (!g) p.bad = '要用参考视频，但还没放参考视频';
      else if (p.ve - p.vs < 0.2) p.bad = '这一块落在开头定格的时间里，没有可用的参考视频';
      else if (p.vs >= d - 0.05) p.bad = `超出参考视频的长度（${d.toFixed(1)} 秒）`;
      else { p.ve = Math.min(p.ve, d); p.len = p.ve - p.vs; }
    }
    if (!p.bad && !b.pass && p.len > MAXF / FPS + 0.02) p.bad = `这一块 ${p.len.toFixed(1)} 秒，一次最多 ${(MAXF / FPS).toFixed(0)} 秒`;
    const want = (b.pics || []).concat(b.first ? [b.first] : []);
    if (!p.bad && !b.pass && want.some(i => i > np)) p.bad = `要用图片 ${Math.max(...want)}，现在只放了 ${np} 张人物图`;
    p.frames = b.pass ? Math.round(p.len * FPS) : framesFor(p.len);
    return p;
  });
}
// 读进来的分镜 md：显示在提示词框上面，点哪一块，提示词框里就是哪一块的提示词（可以改）。点「生成」才开始跑
let MDM = null;          // { name, md, cur, on: [勾选], own: 读 md 之前提示词框里的内容, merge }
async function pickShotMd() {
  // 能拿到文件句柄就用句柄：以后点「重新读取」可以直接再读一遍磁盘上的这个文件
  if (window.showOpenFilePicker) {
    try {
      const [h] = await showOpenFilePicker({ types: [{ description: '分镜 md', accept: { 'text/markdown': ['.md', '.markdown'], 'text/plain': ['.txt'] } }] });
      const f = await h.getFile(); return loadShotMd(f.name, await f.text(), { handle: h });
    } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.md,.markdown,.txt,text/markdown,text/plain';
  inp.onchange = async () => { const f = inp.files[0]; if (!f) return; try { loadShotMd(f.name, await f.text(), { file: f }); } catch (e) { toast('读取失败：' + e.message, 'err'); } };
  inp.click();
}
// 重新读取：md 在外面改过之后点一下，和 Easy H3 节点上的「刷新提示词」一样
async function reloadShotMd() {
  if (!MDM) return;
  const src = MDM.src || {};
  try {
    let f = null;
    if (src.handle) {
      if (src.handle.queryPermission && (await src.handle.queryPermission({ mode: 'read' })) !== 'granted') await src.handle.requestPermission({ mode: 'read' });
      f = await src.handle.getFile();
    } else if (src.file) f = src.file;
    if (!f) throw new Error('no file');
    const text = await f.text();
    loadShotMd(f.name, text, src, true);
  } catch (e) {
    toast('浏览器不让直接再读这个文件，请重新选一次', 'info', 4200); pickShotMd();
  }
}
function loadShotMd(name, text, src = null, keep = false) {
  const md = parseShotMd(text);
  if (!md.blocks.length) return toast(md.errors[0] || '这个文件里没有找到分镜块（===== FEIHOU_SHOT 1 ===== 这样的分隔行）', 'err', 6000);
  const st = ST.ref;
  if (MDM) st.prompt = MDM.own;
  const old = keep && MDM && MDM.md.blocks.length === md.blocks.length ? MDM : null;
  if (MDM) st.ratio = MDM.ownRatio;
  MDM = { name, md, src, cur: old ? old.cur : 0, on: old ? old.on : md.blocks.map(() => true), own: st.prompt, ownRatio: st.ratio, merge: old ? old.merge : md.blocks.length > 1, cid: old ? old.cid : null };
  st.prompt = md.blocks[MDM.cur].prompt;
  if (md.aspect) st.ratio = md.aspect;          // md 页头的 @aspect：画幅跟着 md 走（退出时恢复）
  if (tab !== 'ref') switchTab('ref'); else { renderComposer(); renderInspector(); renderAssets(); }
  toast(keep ? `已重新读取 ${name}：${md.blocks.length} 个分镜块` : `已读取 ${md.blocks.length} 个分镜块，检查后点「生成」开始`, 'info', 4200);
}
function mdKeep() { if (MDM && tab === 'ref') MDM.md.blocks[MDM.cur].prompt = S().prompt; }
function mdSelect(i) { mdKeep(); MDM.cur = i; ST.ref.prompt = MDM.md.blocks[i].prompt; renderComposer(); }
function mdExit() { ST.ref.prompt = MDM.own; ST.ref.ratio = MDM.ownRatio; MDM = null; save(); renderComposer(); renderInspector(); renderAssets(); }
function renderMdStrip() {
  const el = $('#mdStrip'); if (!el) return;
  const show = !!MDM && tab === 'ref';
  el.classList.toggle('hidden', !show); if (!show) { el.innerHTML = ''; return; }
  const md = MDM.md, plans = planShotMd(md), tm = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
  const n = plans.filter((p, i) => MDM.on[i] && !p.bad).length;
  const cid = MDM.cid, same = j => j && j.chain && j.chain.id === cid;
  const stateOf = n => { if (!cid) return '';
    if (same(STATUS.current) && STATUS.current.chain.n === n) return 'run';
    if ((STATUS.queue || []).some(q => same(q) && q.chain.n === n)) return 'wait';
    const h = HIST.find(x => same(x) && x.chain.n === n); return h ? (h.status === 'done' ? 'done' : 'fail') : ''; };
  const chip = (p, i) => { const b = p.b, stt = stateOf(b.n);
    const tags = [b.pass ? '原片直出' : '', !b.video && !b.pass ? '不送视频' : '', b.pics ? (b.pics.length ? '图片 ' + b.pics.join('、') : '不送图片') : '', b.first ? '首帧=图片 ' + b.first : '',
      p.win === true ? '分窗口' + (p.winFrames ? ' ' + p.winFrames : '') : p.win === false ? '不分段' : '', b.audio ? (b.audio === 'forced' ? '原声' : '生成声音') : '', p.blur ? faceText(p.blur) : ''].filter(Boolean);
    return `<div class="mdc ${i === MDM.cur ? 'on' : ''} ${p.bad ? 'bad' : ''} ${stt ? 's-' + stt : ''}" data-mdi="${i}" title="${esc(p.bad || '点一下：勾选或取消这一块，并在下面看和改它的提示词')}">
      <input type="checkbox" data-mdk="${i}" ${p.bad ? 'disabled' : MDM.on[i] ? 'checked' : ''} title="生成时要不要跑这一块">
      <b>${b.n}</b>${stt ? `<em class="mds-s">${{ run: '生成中', wait: '排队中', done: '已完成', fail: '没跑成' }[stt]}</em>` : ''}<span class="num">${tm(b.start)}–${tm(b.end)} · ${p.len.toFixed(1)} 秒 · ${p.frames} 帧</span>${tags.map(t => `<i>${esc(t)}</i>`).join('')}</div>`; };
  const cur = plans[MDM.cur];
  el.innerHTML = `<div class="mds-h">${ic('doc', 's')}<b>分镜 md</b><span class="mds-n" title="${esc(MDM.name)}">${esc(MDM.name)}</span>
      <span class="mds-t">点「生成」后按顺序跑勾选的 ${n} 块${md.aspect ? ` · 画幅 ${md.aspect}（来自 md）` : ''}，其余参数用页面设置</span><span class="grow"></span>
      <button class="link" data-mdall="all" title="勾上所有分镜块">全选</button><button class="link" data-mdall="inv" title="勾选的和没勾选的对调">反选</button>
      <label class="mds-m" title="全部跑完后，把各块按顺序接成一个视频"><input type="checkbox" id="mdMerge" ${MDM.merge ? 'checked' : ''}>跑完合并</label>
      <button class="link" data-mdx="1" title="退出分镜 md，提示词框恢复成读取之前的内容">退出</button></div>
    <div class="mds-l">${plans.map(chip).join('')}</div>
    ${cur && cur.bad ? `<div class="hint warn">分镜 ${cur.b.n} 现在跑不了：${esc(cur.bad)}</div>` : ''}
    ${md.errors.length ? `<div class="hint warn">${md.errors.map(esc).join('；')}</div>` : ''}
    ${md.skipped.length ? `<div class="hint">这些字段这里不处理，已忽略：${md.skipped.map(esc).join('、')}</div>` : ''}`;
}
// 分镜 md 勾选的块拼成任务（界面「生成」和 AI 控制共用）
function mdJobs(rows, cid) {
  return rows.map((p, k) => {
    const b = p.b;
    const [job] = buildJobs({ prompt: b.prompt.trim() || '原片直出', pics: b.pics, video: (b.video || b.pass) ? { s: p.vs, e: p.ve } : null, len: p.len, audio: b.audio, win: p.win, winFrames: p.winFrames, winOverlap: p.winOverlap, first: b.first, pass: b.pass, blur: p.blur });
    job.chain = { id: cid, index: k, total: rows.length, n: b.n, merge: !!MDM.merge, last: k === rows.length - 1 };
    if (b.pass) job.copy = true;
    return job;
  });
}
async function runShotMd() {
  mdKeep();
  const rows = planShotMd(MDM.md).filter((p, i) => MDM.on[i] && !p.bad), cid = Math.random().toString(16).slice(2, 10) + Date.now().toString(16), jobs = [];
  const mine = MDM.cid && [STATUS.current, ...(STATUS.queue || [])].filter(j => j && j.chain && j.chain.id === MDM.cid).length;
  if (mine && !(await askBox('这个分镜 md 还有任务没跑完', { sub: `还有 ${mine} 块在生成或排队。再点一次会把勾选的块重新排一遍。`, ok: '再排一遍', cancel: '不排了' }))) return;
  if (!rows.length) return toast('没有能跑的分镜块：看一下上面标红的块缺什么', 'err', 5000);
  const empty = rows.find(p => !p.b.pass && !p.b.prompt.trim()); if (empty) return toast(`分镜 ${empty.b.n} 的提示词是空的`, 'err');
  const bck = (CFG.checkpoints || []).find(c => c.path === ckptOf());
  if (bck && bck.bad) return toast(`tela 读不了这个主模型：${shortName(bck.name)}。换一个带 pruned 的。`, 'err', 7000);
  try { jobs.push(...mdJobs(rows, cid)); } catch (e) { return jobErr(e, 5000); }
  if (!(await askWinSplit(jobs, j => `分镜 ${j.chain.n} `))) return;
  armSound();
  if (SETTINGS.notify && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission();
  let ok = 0; for (const j of jobs) if (await enqueue(j)) ok++;
  if (ok) { MDM.cid = cid; MDM.sig = ''; }
  if (ok) toast(`分镜 md：${ok} 块已加入队列` + (MDM.merge && ok > 1 ? '，跑完后自动合并' : ''), 'info', 4200);
  poll();
}
document.addEventListener('click', e => {
  const el = e.target.closest('#mdStrip'); if (!el || !MDM) return;
  const k = e.target.closest('[data-mdk]');
  if (k) { MDM.on[+k.dataset.mdk] = k.checked; return renderMdStrip(); }
  const all = e.target.closest('[data-mdall]');
  if (all) { const inv = all.dataset.mdall === 'inv'; planShotMd(MDM.md).forEach((p, i) => { MDM.on[i] = p.bad ? false : inv ? !MDM.on[i] : true; }); return renderMdStrip(); }
  if (e.target.id === 'mdMerge') { MDM.merge = e.target.checked; return; }
  if (e.target.closest('.mds-m')) return;
  if (e.target.closest('[data-mdx]')) return mdExit();
  // 点分镜块上任意位置：勾选 / 取消勾选，同时在下面显示这一块的提示词
  const c = e.target.closest('[data-mdi]');
  if (c) { const i = +c.dataset.mdi, box = c.querySelector('[data-mdk]'); if (box && !box.disabled) MDM.on[i] = !MDM.on[i]; if (i !== MDM.cur) mdSelect(i); renderMdStrip(); }
});

// ================================================================== 原片人脸白模
// s.faceBlur：'' 不处理；'white:强度:遮罩:偏移' 白模。以前存的脸部模糊（auto、1–5）也当白模
const FACE_DEF = { depth: 6, mask: 130, up: -10 };
function faceCfg(v) {
  v = String(v || '').trim().toLowerCase();
  if (!v || ['off', '关', '0', 'none', '不处理'].includes(v)) return null;
  const c = { ...FACE_DEF }, m = /^white(?::(\d+))?(?::(-?\d+))?(?::(-?\d+))?$/.exec(v);
  if (m) { if (m[1]) c.depth = clamp(+m[1], 1, 6); if (m[2]) c.mask = clamp(+m[2], 60, 300); if (m[3]) c.up = clamp(+m[3], -50, 50); }
  return c;
}
const faceStr = c => c ? `white:${c.depth}:${c.mask}:${c.up}` : '';
const faceText = v => { const c = faceCfg(v); return c ? '白模' + (c.depth < 6 ? ' ' + c.depth + ' 档' : '') : ''; };
let DEPTH = null;       // 深度模型找没找到：{use, error, link}
setTimeout(() => loadDepth(), 1500);
async function loadDepth() { try { DEPTH = await api('/api/depth'); } catch (e) { DEPTH = null; } if (CUR_TAB_IS_REF()) renderInspector(); }
function CUR_TAB_IS_REF() { try { return S() === ST.ref; } catch (e) { return false; } }
document.addEventListener('click', e => { if (!e.target.closest('[data-depthget]')) return;
  const u = (DEPTH && DEPTH.link) || 'https://huggingface.co/depth-anything/Depth-Anything-V2-Large';
  api('/api/open_url', { url: u }).then(x => { if (!x || !x.ok) toast(u, 'info', 9000); }).catch(() => toast(u, 'info', 9000)); });
async function previewBlur() {
  const g = guideOf('ref'), s = ST.ref; if (!g) return toast('先放参考视频', 'err');
  const tr = trimOf(g), set = faceStr(faceCfg(s.faceBlur) || FACE_DEF);
  toast('正在逐帧找脸、算深度做白模，要一会儿…', 'info', 8000);
  let r; try { r = await api('/api/blur_preview', { path: g.path, start: tr.s, end: tr.e, setting: set }); } catch (e) { return toast('预览失败：' + e.message, 'err'); }
  if (!r.ok) return toast(r.error || '预览失败', 'err', 6000);
  const st = r.stats || {}, gaps = st.gaps || [];
  const el = document.createElement('div'); el.className = 'lightbox';
  el.innerHTML = `<video src="${fileUrl(r.path)}" controls autoplay loop></video><button class="ibtn close">${ic('x')}</button>
    <div class="lb-note">${st.found ? `${esc(st.text || '白模')} · ${st.found}/${st.frames} 帧找到了脸` : '这一段没有找到脸，不会做白模'}${
      gaps.length ? ` · 没找到脸的时间段：${gaps.slice(0, 8).map(([a, b]) => `${a.toFixed(1)}–${b.toFixed(1)} 秒`).join('、')}${gaps.length > 8 ? '…' : ''}` : (st.found ? ' · 全程都找到了' : '')}</div>`;
  el.onclick = e => { if (e.target === el || e.target.closest('.close')) el.remove(); };
  document.body.appendChild(el);
}

// 模型有问题时的弹窗：说明 + 去哪里下（用系统浏览器打开）
function modelBox(title, why, how, links = true) {
  const L = Array.isArray(links) ? links : links ? (window._modelLinks || []) : [];
  const el = document.createElement('div'); el.className = 'ask';
  el.innerHTML = `<div class="ask-box mini" role="dialog" aria-modal="true"><h3>${esc(title)}</h3><p>${esc(why)}</p>${how ? `<p>${esc(how)}</p>` : ''}
    ${L.length ? `<div class="mlinks"><span>下载地址</span>${L.map(([n, u]) => `<button class="mlink" data-u="${esc(u)}" title="${esc(u)}">${ic('download', 's')}${esc(n)}</button>`).join('')}</div>` : ''}
    <div class="ask-foot"><button class="gbtn ask-ok" data-k="x">知道了</button></div></div>`;
  el.onclick = async e => {
    const b = e.target.closest('[data-u]');
    if (b) { const x = await api('/api/open_url', { url: b.dataset.u }).catch(() => null); if (!x || !x.ok) { try { await navigator.clipboard.writeText(b.dataset.u); toast('打不开浏览器，地址已复制：' + b.dataset.u, 'info', 6000); } catch (err) { toast(b.dataset.u, 'info', 9000); } } return; }
    if (e.target === el || e.target.closest('[data-k]')) el.remove();
  };
  document.body.appendChild(el);
}
