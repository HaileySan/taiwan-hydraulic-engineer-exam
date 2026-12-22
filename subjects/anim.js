// 觀念短片的共用引擎。用法：film({title, beats, draw, drag, note})
// 畫布座標固定 800 × 560；draw(S, now) 只看時間軸位置，所以任何一刻都能跳過去重畫。
// S(i, a, b)：第 i 段從 a 到 b（0～1）的平滑進度；還沒播到是 0，播完是 1。
const W = 800, H = 560
const INK = '#f3efe6', DIM = '#8b97a8', BLUE = '#5bb8f5', GOLD = '#ffd166', PINK = '#ff8fa3', BG = '#10151f'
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
function text(x, y, s, { color = INK, size = 30, align = 'center', math, weight = 500 } = {}) {
  c.font = math ? `italic ${size}px "STIX Two Text","Times New Roman",serif` : `${weight} ${size}px system-ui,"PingFang TC","Noto Sans TC",sans-serif`
  c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(s, x, y)
}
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

// ── 播放器 ──
function film({ title, beats, draw, drag, nudge, note = '', next = '' }) {
  document.title = title
  document.head.insertAdjacentHTML('beforeend', `<style>
*{box-sizing:border-box}html{color-scheme:dark}body{margin:0;background:${BG};color:${INK};font:17px/1.6 system-ui,"PingFang TC","Noto Sans TC",sans-serif}
main{width:min(100%,max(340px,calc((100dvh - 262px)*800/560)));max-width:1100px;margin:auto;padding:12px 14px 28px}
h1{font-size:17px;font-weight:600;margin:0 0 6px;color:${DIM}}
canvas{display:block;width:100%;aspect-ratio:800/560;border-radius:14px;touch-action:manipulation;cursor:pointer}canvas.drag{touch-action:none;cursor:grab}
canvas:focus-visible,button:focus-visible{outline:3px solid ${GOLD};outline-offset:2px}
#say{min-height:3.3em;margin:10px 0 8px;font-size:clamp(20px,2.7vh + 3px,28px);line-height:1.6;text-align:center;text-wrap:balance;display:grid;place-content:center}
#say.in{animation:in .45s}@keyframes in{from{opacity:0;transform:translateY(6px)}}
#say b{font-weight:650}.p{color:${GOLD}}.g{color:${BLUE}}.h{color:${PINK}}
#ask{display:flex;gap:10px;justify-content:center}#ask:empty{display:none}
button{font:inherit;color:inherit;background:#1d2635;border:0;border-radius:12px;min-height:46px;min-width:46px;padding:0 18px;cursor:pointer}button:hover{background:#2a364a}
#ask button{flex:1;max-width:190px;background:#26344b}#ask .yes{background:#2f8f6b}#ask .no{background:#5a4048}
#bar{display:flex;gap:10px;align-items:center;margin-top:10px}#play{background:${INK};color:${BG};font-weight:650;min-width:104px}
#seg{flex:1;display:flex;gap:3px}#seg button{flex:1;min-width:0;padding:0;height:46px;background:none;border-radius:4px}
#seg i{display:block;height:6px;border-radius:3px;background:#2a364a;overflow:hidden}#seg button:hover i{background:#44546e}#seg u{display:block;height:100%;width:0;background:${GOLD}}
footer{color:${DIM};font-size:15px;margin-top:14px}footer p{margin:4px 0}
@media(max-width:520px){#say{font-size:18px;min-height:4.9em}#bar{gap:6px}#bar>button{padding:0 10px}#play{min-width:84px}}
@media(prefers-reduced-motion:reduce){#say.in{animation:none}}
</style>`)
  document.body.innerHTML = `<main><h1>${title}</h1><canvas tabindex="0" role="img" aria-label="${title} 動畫，內容見下方字幕"></canvas><div id="say" aria-live="polite"></div><div id="ask"></div>
<div id="bar"><button id="prev" aria-label="上一段">◀</button><button id="play"></button><div id="seg"></div><button id="fwd" aria-label="下一段">▶</button></div><footer>${note}${next}</footer></main>`
  const $ = s => document.querySelector(s), cv = $('canvas'), say = $('#say'), last = beats.length - 1
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
  c = cv.getContext('2d')
  let i = 0, t = 0, playing = !calm, now = 0, prev = 0, shown = '', answered = false, timer
  $('#seg').innerHTML = beats.map((_, k) => `<button aria-label="第 ${k + 1} 段"><i><u></u></i></button>`).join('')
  const bars = document.querySelectorAll('#seg u')
  const S = (k, a = 0, b = 1) => k < i ? 1 : k > i ? 0 : ease((t / beats[i].dur - a) / (b - a))
  function go(k, f = 0, run = playing) {
    clearTimeout(timer); i = clamp(k, 0, last); t = beats[i].dur * (calm && !f ? 1 : f); playing = run; answered = false
    cv.classList.toggle('drag', i === last && !!drag); buttons(); paint()
  }
  function buttons() {
    const ask = beats[i].ask; $('#ask').innerHTML = ''
    if (ask) ask.options.forEach((o, k) => {
      const b = document.createElement('button'); b.textContent = o; $('#ask').append(b)
      b.onclick = () => {
        if (answered) return
        answered = true; b.className = k === ask.right ? 'yes' : 'no'; $('#ask').children[ask.right].className = 'yes'
        caption(k === ask.right ? ask.yes : ask.no); timer = setTimeout(() => go(i + 1, 0, !calm), 2600)
      }
    })
  }
  function caption(s) { if (s === shown) return; shown = s; say.innerHTML = `<div>${s}</div>`; say.classList.remove('in'); void say.offsetWidth; say.classList.add('in') }
  function paint() {
    const f = t / beats[i].dur
    if (!answered) caption([].concat(beats[i].say).filter((_, k, a) => k === 0 || f >= (beats[i].cut || a.map((_, j) => j / a.length))[k]).pop())
    bars.forEach((b, k) => b.style.width = (k < i ? 100 : k > i ? 0 : f * 100) + '%')
    const done = i === last && f >= 1
    $('#play').textContent = done ? '↺ 重看' : playing ? '❚❚ 暫停' : '▶ 播放'
    const s = cv.width / W; c.setTransform(s, 0, 0, s, 0, 0); c.fillStyle = BG; c.fillRect(0, 0, W, H); draw(S, now, i)
    $('footer').hidden = i < last      // 結論留到最後才給
  }
  function tick(ms) {
    const dt = Math.min(.05, (ms - prev) / 1000); prev = ms; if (!calm) now += dt
    if (playing) { t = Math.min(beats[i].dur, t + dt); if (t >= beats[i].dur && i < last && !beats[i].ask) { i++; t = 0; cv.classList.toggle('drag', i === last && !!drag); buttons() } }
    paint(); requestAnimationFrame(tick)
  }
  const toggle = () => { if (i === last && t >= beats[i].dur) go(0, 0, true); else if (calm || (beats[i].ask && t >= beats[i].dur)) go(i + 1); else playing = !playing }
  $('#play').onclick = toggle; $('#prev').onclick = () => go(i - 1); $('#fwd').onclick = () => go(i + 1)
  document.querySelectorAll('#seg button').forEach((b, k) => b.onclick = () => go(k))
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height] }
  cv.onpointerdown = e => { if (i === last && drag) { cv.setPointerCapture(e.pointerId); drag(...pt(e)) } else toggle() }
  cv.onpointermove = e => { if (i === last && drag && cv.hasPointerCapture(e.pointerId)) drag(...pt(e)) }
  onkeydown = e => {
    const onCanvas = document.activeElement === cv
    if (e.key === ' ' && document.activeElement.tagName !== 'BUTTON') { e.preventDefault(); toggle() }
    else if (nudge && onCanvas && i === last && e.key.startsWith('Arrow')) { e.preventDefault(); nudge(...{ ArrowUp: [0, -9], ArrowDown: [0, 9], ArrowLeft: [-20, 0], ArrowRight: [20, 0] }[e.key]) }
    else if (e.key === 'ArrowRight') go(i + 1); else if (e.key === 'ArrowLeft') go(i - 1)
  }
  const size = () => { cv.width = Math.round(cv.clientWidth * Math.min(3, devicePixelRatio)); cv.height = Math.round(cv.width * H / W); paint() }
  go(0); new ResizeObserver(size).observe(cv); requestAnimationFrame(ms => { prev = ms; tick(ms) })
  window.seek = (k, f = 1) => go(k, f, false)
}
