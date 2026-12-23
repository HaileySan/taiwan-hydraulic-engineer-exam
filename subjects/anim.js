// 觀念短片的共用引擎。用法：film({title, beats, draw, drag, note})
// 畫布座標固定 800 × 560；draw(S, now) 只看時間軸位置，所以任何一刻都能跳過去重畫。
// 字幕：[p 字] 金、[g 字] 藍、[h 字] 粉、[v 字] 綠、[o 字] 橘；| 換行。
// S(i, a, b)：第 i 段從 a 到 b（0～1）的平滑進度；還沒播到是 0，播完是 1。S.t：這一段已經播了幾秒。
const W = 800, H = 560
const INK = '#f3efe6', DIM = '#8b97a8', BLUE = '#5bb8f5', GOLD = '#ffd166', PINK = '#ff8fa3', BG = '#10151f', GREEN = '#7ee0a0', ORANGE = '#f2a65a', DEEP = '#2d6f9e', LINE = '#48566b'
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const lerp = (a, b, t) => a + (b - a) * t
const ease = x => (x = clamp(x), x * x * x * (x * (6 * x - 15) + 10))
let c

// ── 畫圖小工具 ──
function fade(a, fn) { if (a <= .003) return; c.save(); c.globalAlpha *= clamp(a); fn(); c.restore() }
function at(x, y, fn, rot = 0, sx = 1, sy = sx) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, sy); fn(); c.restore() }
function path(pts, { stroke, fill, w = 3, dash = [], close } = {}) {
  c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); if (close) c.closePath()
  if (fill) { c.fillStyle = fill; c.fill() }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.setLineDash(dash); c.stroke(); c.setLineDash([]) }
}
function box(x, y, w, h, { fill, stroke, r = 0, lw = 2.5, dash = [] } = {}) {
  c.beginPath(); c.roundRect(x, y, w, h, r)
  if (fill) { c.fillStyle = fill; c.fill() }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.setLineDash(dash); c.stroke(); c.setLineDash([]) }
}
function dot(x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill() }
function arrow(x, y, X, Y, color = GOLD, w = 6) {
  const L = Math.hypot(X - x, Y - y); if (L < 3) return
  const k = Math.min(18, L * .6), a = Math.atan2(Y - y, X - x), ux = Math.cos(a), uy = Math.sin(a)
  path([[x, y], [X - ux * k, Y - uy * k]], { stroke: color, w })
  path([[X, Y], [X - ux * k - uy * k * .55, Y - uy * k + ux * k * .55], [X - ux * k + uy * k * .55, Y - uy * k - ux * k * .55]], { fill: color, close: true })
}
let TK = 1                                          // 手機上字放大一點
function text(x, y, s, { color = INK, size = 30, align = 'center', math, weight = 500 } = {}) {
  const sb = /^(.*)_(\w+)$/.exec(s)              // γ_w：底線後面畫成下標
  if (sb) { const o = { color, math, weight, size, align: 'left' }; text(0, -999, sb[1], o); const a = c.measureText(sb[1]).width, b = size * .34 * sb[2].length, X = align === 'left' ? x : align === 'right' ? x - a - b : x - (a + b) / 2; text(X, y, sb[1], o); return text(X + a + 1, y + size * .3, sb[2], { ...o, size: size * .6 }) }
  c.font = math ? `italic ${size * TK}px "STIX Two Text","Times New Roman",serif` : `${weight} ${size * TK}px system-ui,"PingFang TC","Noto Sans TC",sans-serif`
  c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y)
}
// 一行算式，置中。項目可以是 '＝'、['p', GOLD]、['F_H', PINK]（底線後面是下標）、{ n: 'V²', d: '2g', c: GREEN }（分數）、{ r: '2gh', c: GREEN }（根號）、{ sup: '1/3' }（上標）
function eq(x, y, toks, size = 44, show = 1) {
  if (show <= 0) return
  const isMath = s => /^[A-Za-zα-ωΔΣ²³⁄√½¼]{1,3}$/.test(s) && !/^(kN|kPa|sin|cos|tan|log|ln)$/.test(s)
  const gap = size * .24, seg = toks.map(t => {
    if (typeof t === 'string') t = [t]            // 字串自帶 .sup 方法，會被誤認成上標
    if (t.n) { const w = Math.max(...[t.n, t.d].map(s => { text(0, -999, s, { size: size * .72, math: isMath(s) }); return c.measureText(s).width })); return { ...t, w: w + 8 } }
    if (t.sup) { text(0, -999, t.sup, { size: size * .6 }); return { ...t, w: c.measureText(t.sup).width - gap } }
    if (t.r) { t.m = !/[一-龥]/.test(t.r); text(0, -999, t.r, { size: size * 1.05, math: t.m }); return { ...t, w: c.measureText(t.r).width + size * .5 } }
    const [s, col = INK] = [].concat(t), [b, sub] = s.split('_'), m = isMath(b), z = m ? size * 1.15 : size
    text(0, -999, b, { size: z, math: m }); const wb = c.measureText(b).width
    let ws = 0; if (sub) { text(0, -999, sub, { size: size * .6 }); ws = c.measureText(sub).width + 2 }
    return { b, sub, m, z, col, wb, w: wb + ws }
  })
  const all = seg.reduce((a, s) => a + s.w, 0) + gap * (seg.length - 1); let X = x - all / 2
  c.save(); if (show < 1) { c.beginPath(); c.rect(X - 10, y - size * 2, (all + 20) * show, size * 4); c.clip() }
  for (const s of seg) {
    if (s.n) { const q = { color: s.c || INK, size: size * .72 }, cx = X + s.w / 2; text(cx, y - size * .46, s.n, { ...q, math: isMath(s.n) }); text(cx, y + size * .5, s.d, { ...q, math: isMath(s.d) }); path([[X, y], [X + s.w, y]], { stroke: q.color, w: 2.5 }) }
    else if (s.sup) text(X - gap, y - size * .42, s.sup, { color: s.c || INK, size: size * .6, align: 'left' })
    else if (s.r) { const q = s.c || INK; path([[X, y + 2], [X + size * .1, y - 2], [X + size * .22, y + size * .42], [X + size * .4, y - size * .55], [X + s.w, y - size * .55]], { stroke: q, w: 3 }); text(X + size * .45, y, s.r, { color: q, size: size * 1.05, math: s.m, align: 'left' }) }
    else { text(X, y, s.b, { color: s.col, size: s.z, math: s.m, align: 'left' }); if (s.sub) text(X + s.wb + 2, y + size * .34, s.sub, { color: s.col, size: size * .6, align: 'left' }) }
    X += s.w + gap
  }
  c.restore()
}
// 水：上亮下暗。gate 之類不規則的水體用 path(pts, { fill: sea(上, 下), close: true })
function sea(top, bottom) { const g = c.createLinearGradient(0, top, 0, Math.max(bottom, top + 1)); g.addColorStop(0, '#2f7fb0'); g.addColorStop(1, '#173f66'); return g }
// 管道裡的水：area(u) 是 u＝0～1 處的斷面積。pos(v) 把「流過多少體積」換成位置，窄的地方自然走得快
function duct(area, N = 240) { const V = [0]; for (let k = 1; k <= N; k++) V.push(V[k - 1] + area((k - .5) / N) / N); return { total: V[N], pos(v) { let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; V[m] < v ? a = m : b = m } return (a + (v - V[a]) / (V[b] - V[a])) / N } } }
// 可拖動的把手
function grip(x, y, rot = 0) { at(x, y, () => { box(-26, -20, 52, 40, { fill: PINK, r: 20 }); for (const s of [-1, 1]) path([[-9, s * 4], [0, s * 12], [9, s * 4]], { stroke: BG }) }, rot) }
// 底部滑桿：f 是 0～1；slide(x) 把拖動位置換回 0～1
function slider(f, y = 525) { path([[160, y], [640, y]], { stroke: LINE, w: 6 }); grip(160 + f * 480, y, Math.PI / 2) }
const slide = x => clamp((x - 160) / 480)
const curve = (fn, a, b, n = 80) => Array.from({ length: n + 1 }, (_, k) => fn(lerp(a, b, k / n)))
const wave = (x, now) => Math.sin(x / 38 + now * 1.6) * 2.5
function water(x0, x1, top, bottom, now, a = 1) {
  const pts = []; for (let x = x0; x < x1; x += 10) pts.push([x, top + wave(x, now)]); pts.push([x1, top + wave(x1, now)])
  fade(a, () => path([...pts, [x1, bottom], [x0, bottom]], { fill: sea(top, bottom), close: true })); path(pts, { stroke: BLUE, w: 3 })
}
function floor(y, x0 = 30, x1 = 770) { path([[x0, y + 2], [x1, y + 2]], { stroke: LINE, w: 4 }) }
function axes(x, y, w, h, xl = '', yl = '') { arrow(x, y, x + w, y, DIM, 3); arrow(x, y, x, y - h, DIM, 3); text(x + w - 4, y + 26, xl, { color: DIM, size: 26, align: 'right' }); text(x + 4, y - h - 20, yl, { color: DIM, size: 26, align: 'left' }) }
// 小潛水員：腳底在 (x, y)，strain 0 輕鬆～1 很吃力。回傳頭頂的 y。
function diver(x, y, { strain = 0, lift = 0, now = 0, r = 36, look = 0 } = {}) {
  const sy = 1 - .2 * strain, sx = 1 + .12 * strain, shake = strain > .5 ? Math.sin(now * 34) * (strain - .5) * 2 : 0
  at(x + shake, y, () => {
    if (lift) for (const s of [-1, 1]) path([[s * 30, -36], [s * 45, lerp(-34, -52, lift)], [s * 36, lerp(-20, -75, lift)]], { stroke: '#e8d9bd', w: 9 })
    c.beginPath(); c.ellipse(0, -r, r, r, 0, 0, 7); c.fillStyle = '#fff3dc'; c.fill()
    for (const s of [-1, 1]) dot(s * 23, -25, 5.5, '#ffb3a7')
    box(-27, -56, 54, 24, { fill: '#cdeeff', stroke: '#33506b', r: 12, lw: 4 })
    const blink = now % 3.7 < .13 || strain > .85
    for (const s of [-1, 1]) blink ? path([[s * 12 - 5, -44], [s * 12 + 5, -44]], { stroke: '#23303f', w: 3 }) : dot(s * 12 + look * 4, -44, 4, '#23303f')
    c.beginPath(); c.moveTo(-8, -20); c.quadraticCurveTo(0, lerp(-10, -27, strain), 8, -20)
    c.strokeStyle = '#23303f'; c.lineWidth = 3; c.lineCap = 'round'; c.stroke()
  }, 0, sx, sy)
  if (strain > .6) fade((strain - .6) * 2.5, () => { const k = now * .8 % 1; dot(x + 44 + k * 8, y - 58 + k * 26, 4.5 * (1 - k * .5), '#9fdcff') })
  return y - 2 * r * sy
}

// 播放清單：[科目, [[路徑, 標題], …]]，順序就是讀書順序
const LIST = [
  ['流體力學', [
    ['01-流體力學/靜水壓/01-越深越重', '水沒在動，是誰在壓你？'],
    ['01-流體力學/靜水壓/02-整面牆的力', '整面牆要扛多少力？力落在哪？'],
    ['01-流體力學/靜水壓/03-彎管量壓力', '一根彎管，怎麼量出壓力？'],
    ['01-流體力學/靜水壓/04-彎的閘門', '閘門是彎的，怎麼算？'],
    ['01-流體力學/靜水壓/05-歪掉的水面', '水桶加速或旋轉，水面為什麼會歪？'],
    ['01-流體力學/水流/06-管子變窄', '管子變窄，水為什麼變快？'],
    ['01-流體力學/水流/07-水桶戳個洞', '水桶戳個洞，水會噴多快？'],
    ['01-流體力學/水流/08-水轉個彎', '水只是轉個彎，為什麼要出力？'],
    ['01-流體力學/水流/09-越流越累', '水怎麼會越流越累？'],
    ['01-流體力學/相似律/10-小模型', '小模型怎麼代表大壩？'],
  ]],
  ['渠道水力學', [
    ['02-渠道水力學/短片/01-深或快', '同樣的能量，為什麼有兩種水深？'],
    ['02-渠道水力學/短片/02-墊高渠底', '渠底墊高，水面會升還是降？'],
    ['02-渠道水力學/短片/03-太窄過不去', '渠道太窄，水過不去會怎樣？'],
    ['02-渠道水力學/短片/04-漣漪賽跑', '丟顆石頭，漣漪能往上游走嗎？'],
    ['02-渠道水力學/短片/05-突然跳起來', '急流為什麼會突然跳起來？'],
    ['02-渠道水力學/短片/06-不會越來越快', '水往下坡流，為什麼不會越來越快？'],
    ['02-渠道水力學/短片/07-水面往哪彎', '水面會往上翹，還是往下彎？'],
    ['02-渠道水力學/短片/08-會走的水躍', '閘門突然關上，浪怎麼跑？'],
  ]],
  ['水文學', [
    ['03-水文學/短片/01-雨去哪了', '下了 100 毫米的雨，為什麼河裡沒那麼多？'],
    ['03-水文學/短片/02-河水何時漲', '一陣雨過後，河水什麼時候漲？'],
    ['03-水文學/短片/03-一場接一場', '雨連下三小時，河水怎麼疊？'],
    ['03-水文學/短片/04-洪峰壓扁', '水庫怎麼把洪峰壓扁？'],
    ['03-水文學/短片/05-百年洪水', '百年洪水，一百年才來一次嗎？'],
    ['03-水文學/短片/06-抽水成漏斗', '抽井水時，水面為什麼變成漏斗？'],
    ['03-水文學/短片/07-假想的井', '井旁邊有條河，怎麼算？'],
  ]],
  ['大地工程學', [
    ['04-大地工程學/短片/01-一塊土裡有什麼', '一塊土裡，到底有什麼？'],
    ['04-大地工程學/短片/02-水讓土變弱', '地下水位上升，土為什麼變弱？'],
    ['04-大地工程學/短片/03-浮起來的砂', '水往上冒，砂為什麼會浮起來？'],
    ['04-大地工程學/短片/04-慢慢沉的房子', '房子蓋好多年，為什麼還在沉？'],
    ['04-大地工程學/短片/05-斜著裂', '往下壓，土為什麼斜著裂？'],
    ['04-大地工程學/短片/06-會滑的楔形', '擋土牆一退，土為什麼跟著滑？'],
    ['04-大地工程學/短片/07-地變成水', '地震時，地為什麼變成水？'],
  ]],
  ['水資源工程與規劃', [
    ['05-水資源工程與規劃/短片/01-未來的錢', '今天花十億，每年省五千萬，划算嗎？'],
    ['05-水資源工程與規劃/短片/02-水庫多大', '水庫要蓋多大才夠？'],
    ['05-水資源工程與規劃/短片/03-賠電也要做', '抽水發電會賠電，為什麼還要做？'],
    ['05-水資源工程與規劃/短片/04-碰到角', '水不夠分，最好的分法在哪？'],
  ]],
  ['水利工程', [
    ['06-水利工程/短片/01-浪為什麼變高', '浪靠岸，為什麼變高？'],
    ['06-水利工程/短片/02-沙灘不見了', '蓋一道突堤，為什麼隔壁沙灘不見了？'],
    ['06-水利工程/短片/03-柏油與淹水', '鋪了柏油，為什麼就淹水？'],
    ['06-水利工程/短片/04-堤防多高', '堤防蓋越高越好嗎？'],
  ]],
]

// ── 播放器 ──
// beats[k].drag：這一段也能拖。ask.yes／no 可以是函式。next：[路徑, 標題] 指定下一支，null 就不接
function film({ title, beats, draw, drag, nudge, poster = [0, .9], note = '', next }) {
  document.title = title
  // 自己在清單的哪裡、下一支是誰
  const here = decodeURI(location.pathname).normalize('NFC'), all = LIST.flatMap(([, v]) => v), at0 = all.findIndex(([p]) => here.endsWith(p + '.html')), root = '../'.repeat(here.split('/subjects/').pop().split('/').length - 1), nx = next === undefined ? all[at0 + 1] : next, can = () => !!drag && (i === last || !!beats[i].drag)
  const mem = { get: k => { try { return localStorage[k] } catch { } }, set: (k, v) => { try { localStorage[k] = v } catch { } } }
  // 每句字幕至少留「字數 ÷ 4.6 ＋ 0.6」秒，留不夠就只把那一句放慢。pace(段, 比例) 是此刻的快慢
  const pace = (b, f) => {
    if (b.ask || b === beats[beats.length - 1]) return 1
    const say = [].concat(b.say), cut = b.cut || say.map((_, j) => j / say.length); let j = say.length - 1; while (j && f < cut[j]) j--
    const n = say[j].replace(/\[[pghvo] |[\]|，。、？！：；「」（）\s…]/g, '').length
    return Math.min(1, ((cut[j + 1] ?? 1) - cut[j]) * b.dur / (n / 4.6 + .6))
  }
  document.head.insertAdjacentHTML('beforeend', `<style>
*{box-sizing:border-box}html{color-scheme:dark}body{margin:0;background:${BG};color:${INK};font:17px/1.6 system-ui,"PingFang TC","Noto Sans TC",sans-serif}
main{width:min(100%,max(340px,calc((100dvh - 290px)*800/560)));max-width:1100px;margin:auto;padding:12px 14px 28px}
h1{font-size:17px;font-weight:600;margin:0 0 6px;color:${DIM}}
#stage{position:relative}#start{position:absolute;inset:0;width:100%;border-radius:14px;background:#10151fc4;display:grid;place-content:center;justify-items:center;gap:26px}#start:hover{background:#10151fa8}#start b{font-size:clamp(26px,5.4vw,50px);line-height:1.35;font-weight:700;padding:0 6%;text-wrap:balance}#start span{background:${GOLD};color:${BG};font-weight:700;font-size:20px;border-radius:30px;padding:11px 28px}.idle #say,.idle #bar,.idle #seg,.idle h1{visibility:hidden}[hidden]{display:none!important}
canvas{display:block;width:100%;aspect-ratio:800/560;border-radius:14px;touch-action:manipulation;cursor:pointer}canvas.drag{touch-action:none;cursor:grab}
canvas:focus-visible,button:focus-visible{outline:3px solid ${GOLD};outline-offset:2px}
#say{min-height:3.3em;margin:2px 0 8px;font-size:clamp(20px,2.7vh + 3px,28px);line-height:1.6;text-align:center;text-wrap:balance;display:grid;place-content:center}
#say.in{animation:in .45s}@keyframes in{from{opacity:0;transform:translateY(6px)}}
#say b{font-weight:650}.p{color:${GOLD}}.g{color:${BLUE}}.h{color:${PINK}}.v{color:${GREEN}}.o{color:${ORANGE}}
#ask{display:flex;gap:10px;justify-content:center}#ask:empty{display:none}
button{font:inherit;color:inherit;background:#1d2635;border:0;border-radius:12px;min-height:46px;min-width:46px;padding:0 18px;cursor:pointer}button:hover{background:#2a364a}
#ask button{flex:1;max-width:190px;background:#26344b}#ask .yes{background:#2f8f6b}#ask .no{background:#5a4048}
#bar{display:flex;gap:10px;align-items:center;margin-top:10px}#bar u{flex:1}#speed{color:${DIM};min-width:64px;padding:0 8px}#ask a{background:${GOLD};color:${BG};font-weight:650;text-decoration:none;border-radius:12px;padding:9px 20px;line-height:28px}#play{background:${INK};color:${BG};font-weight:650;min-width:104px}
#voice{color:${DIM}}#voice[aria-pressed=true]{color:${BG};background:${GOLD}}#seg{display:flex;gap:3px;margin-top:2px}#seg button{flex:1;min-width:0;min-height:0;padding:0;height:26px;background:none;border-radius:4px}
#seg i{display:block;height:6px;border-radius:3px;background:#2a364a;overflow:hidden}#seg button:hover i{background:#44546e}#seg u{display:block;height:100%;width:0;background:${GOLD}}
footer{color:${DIM};font-size:15px;margin-top:14px}footer p{margin:4px 0}a{color:${BLUE}}
@media(max-width:520px){#voice{padding:0 8px!important}#say{font-size:18px;min-height:4.9em}#bar{gap:6px}#bar>button{padding:0 10px}#play{min-width:96px}}
@media(orientation:landscape) and (max-height:520px){main{width:100%;max-width:none;display:grid;grid-template-columns:min(60vw,calc((100dvh - 16px)*800/560)) 1fr;column-gap:16px;padding:8px 12px;align-content:start}#stage{grid-row:1/6}#say{font-size:18px;min-height:6.6em}#ask{flex-wrap:wrap}#bar{gap:5px}#bar u{display:none}#bar button{flex:1 1 auto;min-width:0!important;padding:0 6px!important;font-size:15px;white-space:nowrap}footer{grid-column:1/-1}}
@media(prefers-reduced-motion:reduce){#say.in{animation:none}}
</style>`)
  document.body.innerHTML = `<main><h1>${title}</h1><div id="stage"><canvas tabindex="0" role="img" aria-label="${title} 動畫，內容見下方字幕"></canvas><button id="start"><b>${title}</b><span>▶ 開始看</span></button></div><div id="seg"></div><div id="say" aria-live="polite"></div><div id="ask"></div>
<div id="bar"><button id="prev" aria-label="上一段">◀</button><button id="play"></button><button id="fwd" aria-label="下一段">▶</button><u></u><button id="speed" aria-label="播放速度"></button><button id="voice" aria-pressed="false">旁白</button></div><footer>${note}<p><a href="${root}短片.html">全部短片</a></p></footer></main>`
  const $ = s => document.querySelector(s), cv = $('canvas'), say = $('#say'), last = beats.length - 1
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
  c = cv.getContext('2d')
  let i = poster[0], t = poster[1] * beats[i].dur, playing = false, idle = true, voice = false, talking = false, now = 0, prev = 0, shown = '', answered = false, timer, rate = +mem.get('rate') || 1
  $('#seg').innerHTML = beats.map((_, k) => `<button aria-label="第 ${k + 1} 段"><i><u></u></i></button>`).join('')
  const bars = document.querySelectorAll('#seg u')
  const S = (k, a = 0, b = 1) => k < i ? 1 : k > i ? 0 : ease((t / beats[i].dur - a) / (b - a))
  document.body.className = 'idle'
  function go(k, f = 0, run = playing) {
    if (idle) { idle = false; document.body.className = ''; $('#start').remove() }
    clearTimeout(timer); i = clamp(k, 0, last); t = beats[i].dur * (calm && !f ? 1 : f); playing = run; answered = false
    cv.classList.toggle('drag', can()); buttons(); paint()
  }
  function buttons() {
    const ask = beats[i].ask; $('#ask').innerHTML = ''
    if (i === last) { mem.set('seen:' + here.split('/subjects/').pop().replace(/\.html$/, ''), 1); if (nx) $('#ask').innerHTML = `<a href="${root}${nx[0]}.html">下一支：${nx[1]}</a>` }
    if (ask) ask.options.forEach((o, k) => {
      const b = document.createElement('button'); b.textContent = o; $('#ask').append(b)
      b.onclick = () => {
        if (answered) return
        answered = true; b.className = k === ask.right ? 'yes' : 'no'; $('#ask').children[ask.right].className = 'yes'
        const re = k === ask.right ? ask.yes : ask.no; caption(typeof re === 'function' ? re() : re); timer = setTimeout(() => go(i + 1, 0, !calm), k === ask.right ? 2800 : 4500)
      }
    })
  }
  function caption(s) { if (s === shown) return; shown = s; say.innerHTML = '<div>' + s.replace(/\[([pghvo]) (.+?)\]/g, '<b class="$1">$2</b>').replace(/([A-Za-zγ])_(\w)/g, '$1<sub>$2</sub>').replace(/\|/g, '<br>') + '</div>'; say.classList.remove('in'); void say.offsetWidth; say.classList.add('in'); speak() }
  // 旁白用瀏覽器內建的中文語音，沒念完不換下一句
  const synth = window.speechSynthesis
  function speak() {
    if (!synth) return
    synth.cancel(); talking = false; if (!voice || idle) return
    const u = new SpeechSynthesisUtterance(say.textContent.replace(/γ/g, ' gamma ').replace(/ρ/g, ' rho ').replace(/kPa/g, '千帕').replace(/kN/g, '千牛頓').replace(/＝/g, '等於').replace(/×/g, '乘'))
    u.lang = 'zh-TW'; u.rate = rate; u.voice = synth.getVoices().find(v => /zh[-_]TW/i.test(v.lang)) || null
    talking = u; u.onend = u.onerror = () => { if (talking === u) talking = false }; synth.speak(u)
  }
  $('#voice').hidden = !synth
  const showRate = () => $('#speed').textContent = rate + '×'; showRate()
  $('#speed').onclick = () => { const R = [1, 1.25, 1.5, .75]; rate = R[(R.indexOf(rate) + 1) % 4]; mem.set('rate', rate); showRate() }
  $('#voice').onclick = () => { voice = !voice; $('#voice').setAttribute('aria-pressed', voice); speak() }
  const cuts = () => { const b = beats[i], n = [].concat(b.say).length; return (b.cut || Array.from({ length: n }, (_, j) => j / n)).map(f => f * b.dur) }
  function paint() {
    const f = t / beats[i].dur
    if (!answered && !idle) caption([].concat(beats[i].say).filter((_, k, a) => k === 0 || f >= (beats[i].cut || a.map((_, j) => j / a.length))[k]).pop())
    bars.forEach((b, k) => b.style.width = (k < i ? 100 : k > i ? 0 : f * 100) + '%')
    const done = i === last && f >= 1
    $('#play').textContent = done ? '↺ 重看' : playing ? '❚❚ 暫停' : '▶ 播放'
    const s = cv.width / W; c.setTransform(s, 0, 0, s, 0, 0); c.fillStyle = BG; c.fillRect(0, 0, W, H); at(W / 2, H / 2, () => { const bg = c.createRadialGradient(0, 0, 30, 0, 0, 280); bg.addColorStop(0, '#1a2336'); bg.addColorStop(1, '#10151f00'); c.fillStyle = bg; c.fillRect(-280, -280, 560, 560) }, 0, W / H, 1); S.t = t; draw(S, now, i)
    $('footer').hidden = idle || i < last      // 結論留到最後才給
  }
  function tick(ms) {
    const dt = Math.min(.05, (ms - prev) / 1000); prev = ms; if (!calm) now += dt
    if (playing) { const stop = talking ? Math.min(...cuts().filter(x => x > t + 1e-6), beats[i].dur) - .001 : beats[i].dur; t = Math.max(t, Math.min(stop, t + dt * rate * pace(beats[i], t / beats[i].dur))); if (t >= beats[i].dur && i < last && !beats[i].ask) { i++; t = 0; cv.classList.toggle('drag', can()); buttons() } }
    paint(); requestAnimationFrame(tick)
  }
  const toggle = () => { if (i === last && t >= beats[i].dur) go(0, 0, true); else if (calm || (beats[i].ask && t >= beats[i].dur)) go(i + 1); else playing = !playing }
  $('#play').onclick = toggle; $('#prev').onclick = () => go(i - 1); $('#fwd').onclick = () => go(i + 1)
  document.querySelectorAll('#seg button').forEach((b, k) => b.onclick = () => go(k))
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height] }
  cv.onpointerdown = e => { if (can()) { cv.setPointerCapture(e.pointerId); drag(...pt(e)) } else toggle() }
  cv.onpointermove = e => { if (can() && cv.hasPointerCapture(e.pointerId)) drag(...pt(e)) }
  onkeydown = e => {
    if (idle) return
    const onCanvas = document.activeElement === cv
    if (e.key === ' ' && document.activeElement.tagName !== 'BUTTON') { e.preventDefault(); toggle() }
    else if (nudge && onCanvas && can() && e.key.startsWith('Arrow')) { e.preventDefault(); nudge(...{ ArrowUp: [0, -9], ArrowDown: [0, 9], ArrowLeft: [-20, 0], ArrowRight: [20, 0] }[e.key]) }
    else if (e.key === 'ArrowRight') go(i + 1); else if (e.key === 'ArrowLeft') go(i - 1)
  }
  const size = () => { TK = cv.clientWidth < 520 ? 1.14 : 1; cv.width = Math.round(cv.clientWidth * Math.min(3, devicePixelRatio)); cv.height = Math.round(cv.width * H / W); paint() }
  $('#start').onclick = () => { go(0, 0, !calm); cv.focus({ preventScroll: true }) }
  new ResizeObserver(size).observe(cv); requestAnimationFrame(ms => { prev = ms; tick(ms) })
  window.seek = (k, f = 1) => go(k, f, false)
}
