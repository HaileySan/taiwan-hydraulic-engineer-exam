// 圖解讀本的共用引擎：一頁分很多節，每節一張可以拉的圖。要先載入 anim.js、lens.js（借用畫圖工具）。
// 圖：fig('id', { h, vars: { 名稱: [標籤, 最小, 最大, 間隔, 起始, 顯示函式] }, play: '會自己跑的變數', live: 會動, draw(v, 秒), out(v) → 圖下面那行字 })
// 跟著做：<ol class="steps"><li>…<p class="pen">寫在卷上的那行</p></li></ol>，一次打開一步。
// 自己算：<div class="num" data-ans="12.36" data-u="kN/m³" data-err="1.26|忘了乘 g;…"><p>題目</p><p class="why">解法</p></div>，差 1% 內算對，打中常見錯的數字會說錯在哪。
// 算式寫 $…$（行內）或 $$…$$（獨立一行）。支援 \frac \sqrt \int \sum \partial、希臘字母、上下標、\text{}，\p \g \h \v \o{} 上色。
glow = true
const GK = { alpha: 'α', gamma: 'γ', delta: 'δ', Delta: 'Δ', theta: 'θ', mu: 'μ', pi: 'π', rho: 'ρ', tau: 'τ', omega: 'ω', partial: '∂', int: '∫', sum: '∑', times: '×', cdot: '·', approx: '≈', Rightarrow: '⇒', to: '→', le: '≤', ne: '≠', div: '÷', infty: '∞', dots: '…' }
function tex(src, block) {
  const T = src.match(/\\[a-zA-Z]+|\\,|[{}^_]|[\d.]+|[a-zA-Z]|[一-龥、，。？]+|\s+|[^]/gu).filter(t => t.trim()), row = a => a.length === 1 ? a[0] : `<mrow>${a.join('')}</mrow>`
  let k = 0
  const arg = () => T[k] === '{' ? (k++, group()) : atom()
  function atom() {
    const t = T[k++]
    if (t === '{') return group()
    if (t === '\\,') return '<mspace width=".25em"/>'
    if (t === '\\frac') { const a = arg(); return `<mfrac>${a}${arg()}</mfrac>` }
    if (t === '\\sqrt') return `<msqrt>${arg()}</msqrt>`
    if (/^\\[pghvo]$/.test(t)) return `<mrow class="${t[1]}">${arg()}</mrow>`
    if (/^\\(sin|cos|tan|ln)$/.test(t)) return `<mi>${t.slice(1)}</mi><mspace width=".15em"/>`
    if (t === '\\text') { k++; let s = ''; while (T[k] !== '}') s += T[k++]; k++; return `<mtext>${s}</mtext>` }
    if (t[0] === '\\') { const g = GK[t.slice(1)]; return /[∫∑×·≈⇒→≤≠÷]/.test(g) ? `<mo${g === '∫' ? ' stretchy="false" largeop="true"' : ''}>${g}</mo>` : `<mi${g === '∂' ? ' mathvariant="normal"' : ''}>${g}</mi>` }
    if (/^[\d.]/.test(t)) return `<mn>${t}</mn>`
    if (/^[a-zA-Z]$/.test(t)) return `<mi>${t}</mi>`
    if (/[一-龥、，。？]/.test(t)) return `<mtext>${t}</mtext>`
    return `<mo${/[()]/.test(t) ? ' stretchy="false"' : ''}>${t === '-' ? '−' : t}</mo>`
  }
  function group() {
    const out = []
    while (k < T.length && T[k] !== '}') {
      const a = atom(); let lo, up
      while (T[k] === '_' || T[k] === '^') T[k++] === '_' ? lo = arg() : up = arg()
      out.push(lo && up ? `<msubsup>${row([a])}${lo}${up}</msubsup>` : lo ? `<msub>${row([a])}${lo}</msub>` : up ? `<msup>${row([a])}${up}</msup>` : a)
    }
    k++; return row(out)
  }
  return `<math${block ? ' display="block"' : ''}>${group()}</math>`
}

const FIG = []
function fig(id, { h = 420, vars = {}, play, live, draw, out }) {
  const el = document.getElementById(id), v = {}, S = {}, names = Object.keys(vars)
  el.innerHTML = `<canvas role="img" aria-label="${el.dataset.alt || ''}" style="aspect-ratio:800/${h}"></canvas>${out ? '<output></output>' : ''}<div class="ctl">${names.map(n => `<label><span>${vars[n][0]} <b></b></span><input type="range" min="${vars[n][1]}" max="${vars[n][2]}" step="${vars[n][3]}" value="${vars[n][4]}"></label>`).join('')}${play ? '<button class="run" aria-label="自己跑一次">▶</button>' : ''}</div>`
  const cv = el.querySelector('canvas'), x = cv.getContext('2d'), o = el.querySelector('output'), inp = [...el.querySelectorAll('input')], tg = [...el.querySelectorAll('label b')]
  const f = {
    on: false, live, v, el,
    paint(t = 1) {
      const w = cv.clientWidth, d = Math.min(2, devicePixelRatio || 1), pw = Math.round(w * d); if (!w) return
      if (cv.width !== pw) { cv.width = pw; cv.height = Math.round(pw * h / 800) }
      c = x; TK = w < 520 ? 1.22 : 1; c.setTransform(pw / 800, 0, 0, pw / 800, 0, 0); c.clearRect(0, 0, 800, h); draw(v, t)
    },
    sync() { inp.forEach((e, k) => { v[names[k]] = +e.value; tg[k].textContent = (vars[names[k]][5] || (q => q))(+e.value); e.style.setProperty('--f', (e.value - e.min) / (e.max - e.min) * 100 + '%') }); if (o) o.innerHTML = out(v); f.paint(performance.now() / 1000) },
    set(n, q) { inp[names.indexOf(n)].value = q; f.sync() }
  }
  inp.forEach(e => e.addEventListener('input', () => { f.stop?.(); f.sync() }))
  if (play) { const back = play[0] === '-', b = el.querySelector('.run'), e = inp[names.indexOf(play.replace('-', ''))], A = +(back ? e.max : e.min), Z = +(back ? e.min : e.max); let r; f.stop = () => { cancelAnimationFrame(r); b.textContent = '▶' }; b.onclick = () => { if (b.textContent === '❚❚') return f.stop(); b.textContent = '❚❚'; let a = 0; const from = Math.abs(e.value - Z) < 1e-9 ? A : +e.value, go = t => { a ||= t; const q = Math.min(1, (t - a) / (4500 * Math.abs((Z - from) / (Z - A)))); e.value = lerp(from, Z, q); f.sync(); q < 1 ? r = requestAnimationFrame(go) : f.stop() }; r = requestAnimationFrame(go) } }
  FIG.push(f); f.sync(); return f
}

function book() {
  document.head.insertAdjacentHTML('beforeend', `<style>
*{box-sizing:border-box}html{color-scheme:dark;scroll-behavior:smooth;scroll-padding-top:64px}body{margin:0;background:${BG};color:#e9e5db;font:18px/1.85 system-ui,"PingFang TC","Noto Sans TC",sans-serif}
main{max-width:760px;margin:auto;padding:18px 18px 80px}h1{font-size:clamp(28px,6vw,42px);line-height:1.3;margin:22px 0 10px;text-wrap:balance}h2{font-size:clamp(23px,4.6vw,30px);line-height:1.4;margin:0 0 6px;text-wrap:balance}h3{font-size:20px;margin:34px 0 4px}
section{padding:46px 0 10px;border-top:1px solid #243044;margin-top:44px}section>small{color:${DIM};font-size:15px}p{margin:12px 0}b{font-weight:650;color:#fff}.p,b.p{color:${GOLD}}.g,b.g{color:${BLUE}}.h,b.h{color:${PINK}}.v,b.v{color:${GREEN}}.o,b.o{color:${ORANGE}}a{color:${BLUE}}
.fig{background:#0c1420;border:1px solid #22304a;border-radius:16px;margin:20px -6px;padding:8px 8px 12px}.fig canvas{display:block;width:100%}.fig output{display:block;text-align:center;font-size:17px;line-height:1.6;padding:2px 10px 6px;min-height:2em;font-variant-numeric:tabular-nums;text-wrap:balance}
.ctl{display:flex;flex-wrap:wrap;gap:6px 22px;align-items:center;padding:4px 12px 0}.ctl label{flex:1 1 200px;font-size:16px;color:#b8c2d0;line-height:1.4}.ctl b{color:#fff;font-variant-numeric:tabular-nums}
input[type=range]{appearance:none;width:100%;height:38px;margin:0;background:none;display:block;cursor:pointer;touch-action:pan-y}input::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:linear-gradient(90deg,${PINK} var(--f),#2d3a50 var(--f))}input::-moz-range-track{height:6px;border-radius:3px;background:#2d3a50}input::-webkit-slider-thumb{appearance:none;width:28px;height:28px;margin-top:-11px;border-radius:50%;background:${PINK};border:4px solid #0c1420;box-shadow:0 0 0 2px ${PINK}}input::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:${PINK};border:0}
button{font:inherit;color:inherit;background:#22304a;border:0;border-radius:12px;min-height:46px;padding:4px 18px;cursor:pointer}button:hover{background:#2c3d5c}.run{background:${INK};color:${BG};min-width:54px;padding:0}
:is(button,input,a,summary):focus-visible{outline:3px solid ${GOLD};outline-offset:2px}
.use{border-left:3px solid ${BLUE};padding:2px 0 2px 16px;color:#cfe3f2}.use::before{content:"用在流體";display:block;color:${BLUE};font-size:15px;font-weight:650}
.ask{background:#182236;border-radius:16px;padding:14px 18px 16px;margin:22px 0}.ask p:first-child{margin-top:0;font-weight:600}.ask div{display:flex;flex-wrap:wrap;gap:10px}.ask button{flex:1 1 130px}.ask .yes{background:#2f8f6b}.ask .no{background:#5a4048}.ask .why{display:none;margin-bottom:0}.ask.done .why{display:block}
.plan{display:grid;gap:8px;margin:18px 0;padding:0;list-style:none}.plan a{display:block;background:#182236;border-radius:12px;padding:10px 16px;text-decoration:none;color:inherit}.plan a:hover{background:#22304a}table{border-collapse:collapse;width:100%;margin:16px 0;font-size:17px;line-height:1.55}th,td{text-align:left;padding:10px 10px 10px 0;border-bottom:1px solid #243044;vertical-align:top}th{color:${DIM};font-weight:500;font-size:15px}
ol.steps{padding:0;list-style:none;counter-reset:s}.steps li{counter-increment:s;padding:4px 0 4px 46px;position:relative;margin:14px 0}.steps li::before{content:counter(s);position:absolute;left:0;top:8px;width:32px;height:32px;border-radius:50%;background:${GOLD};color:${BG};font-weight:700;display:grid;place-content:center;line-height:1}.steps li>:first-child{margin-top:4px}
.pen{background:#f4efe3;color:#1e2a38;border-radius:10px;padding:8px 14px 10px;overflow-x:auto}.pen::before{content:"寫在卷上";display:block;font-size:13px;color:#77808a;line-height:1.5}.pen b{color:#1e2a38}.pen math[display=block]{font-size:1.2em;margin:4px 0;text-align:left}
.num{background:#182236;border-radius:16px;padding:14px 18px 16px;margin:22px 0}.num p:first-child{margin-top:0}.num form{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.num input{font:inherit;width:130px;min-height:46px;border-radius:12px;border:2px solid #3a4b68;background:#0c1420;color:#fff;padding:2px 14px}.num .say{margin:10px 0 0;min-height:1.8em}.num .why{display:none;margin-bottom:0;border-top:1px solid #2d3a50;padding-top:10px}.num.done .why{display:block}.num .show{background:none;color:${GOLD};padding:4px 8px}.num.done .show{display:none}
details{background:#182236;border-radius:12px;padding:6px 16px;margin:10px 0}summary{cursor:pointer;min-height:40px;line-height:40px;color:${GOLD}}
math{font-size:1.12em;font-family:"STIX Two Math","Cambria Math",math}.nb{white-space:nowrap}mfrac{math-style:normal}.nb mfrac{font-size:.86em}math[display=block]{font-size:1.4em;margin:18px 0;overflow-x:auto;overflow-y:hidden;padding:4px 0}mtext{font-family:system-ui,"PingFang TC","Noto Sans TC",sans-serif;font-size:.8em}
nav{position:sticky;top:0;z-index:2;background:${BG}f2;border-bottom:1px solid #243044;display:flex;gap:4px;justify-content:safe center;padding:7px 8px;overflow-x:auto;scrollbar-width:none}nav a{flex:0 0 38px;height:36px;display:grid;place-content:center;border-radius:9px;color:${DIM};text-decoration:none;font-size:16px;background:#182236}nav a.seen{color:${GREEN}}nav a.here{background:${GOLD};color:${BG};font-weight:700}
#resume{display:inline-block;background:${GOLD};color:${BG};font-weight:650;border-radius:12px;padding:8px 18px;text-decoration:none}
@media(max-width:520px){body{font-size:17px}.fig{margin:16px -12px;padding:4px 4px 10px}math[display=block]{font-size:1.22em}nav{gap:3px}nav a{flex-basis:34px}td,th{font-size:16px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}</style>`)
  const main = document.querySelector('main'), it = document.createTreeWalker(main, NodeFilter.SHOW_TEXT), ns = []
  while (it.nextNode()) if (it.currentNode.data.includes('$')) ns.push(it.currentNode)
  for (const n of ns) { const s = document.createElement('span'); s.innerHTML = n.data.replace(/</g, '&lt;').replace(/\$\$([^$]+)\$\$/g, (_, m) => tex(m.replace(/&lt;/g, '<'), 1)).replace(/\$([^$]+)\$([，。、：；？）」]*)/g, (_, m, e) => `<span class="nb">${tex(m)}${e}</span>`); n.replaceWith(...s.childNodes) }
  // 每節的編號、目錄、讀到哪
  const sec = [...main.querySelectorAll('section')], key = 'read:' + decodeURI(location.pathname).split('/').pop(), get = () => { try { return JSON.parse(localStorage[key] || '[]') } catch { return [] } }, seen = new Set(get())
  sec.forEach((s, k) => { s.id = 's' + (k + 1) })
  const nav = document.createElement('nav'); nav.setAttribute('aria-label', '章節'); nav.innerHTML = sec.map((s, k) => `<a href="#s${k + 1}" title="${s.querySelector('h2').textContent}" class="${seen.has(k) ? 'seen' : ''}">${k + 1}</a>`).join(''); document.body.prepend(nav)
  const nx = sec.findIndex((_, k) => !seen.has(k)); if (nx > 0) document.querySelector('.lead').insertAdjacentHTML('afterend', `<a id="resume" href="#s${nx + 1}">接著看第 ${nx + 1} 節</a>`)
  let max = 0
  const onscroll = () => { const m = innerHeight * .4; let at = -1; sec.forEach((s, k) => { const r = s.getBoundingClientRect(); if (r.top < m) at = k; if (r.bottom < innerHeight + 40 && r.top < m && !seen.has(k)) { seen.add(k); nav.children[k].classList.add('seen'); try { localStorage[key] = JSON.stringify([...seen]) } catch { } } }); [...nav.children].forEach((a, k) => a.classList.toggle('here', k === at)); if (at >= 0) nav.scrollLeft = nav.children[at].offsetLeft - innerWidth / 2 }
  addEventListener('scroll', onscroll, { passive: true }); onscroll()
  for (const q of main.querySelectorAll('.ask')) q.querySelectorAll('button').forEach((b, k, all) => b.onclick = () => { if (q.classList.contains('done')) return; q.classList.add('done'); all[+q.dataset.ok].classList.add('yes'); if (k !== +q.dataset.ok) b.classList.add('no') })
  for (const s of main.querySelectorAll('.steps')) {
    const li = [...s.children], b = document.createElement('button'); let n = 1; const put = () => { li.forEach((e, k) => e.hidden = k >= n); b.textContent = `想好了，看第 ${n + 1} 步（共 ${li.length} 步）`; b.hidden = n >= li.length }
    s.after(b); b.onclick = () => { n++; put(); li[n - 1].scrollIntoView({ block: 'nearest' }) }; put()
  }
  for (const q of main.querySelectorAll('.num')) {
    const { ans, u, err } = q.dataset, why = q.querySelector('.why'), near = (a, b) => Math.abs(a - b) <= Math.abs(b) * .01 + 1e-9
    why.insertAdjacentHTML('beforebegin', `<form><input type="text" inputmode="text" autocomplete="off" aria-label="你的答案"><span>${u}</span><button>對答案</button><button type="button" class="show">看解法</button></form><p class="say" role="status"></p>`)
    const f = q.querySelector('form'), say = q.querySelector('.say'); f.querySelector('.show').onclick = () => q.classList.add('done')
    f.onsubmit = e => {
      e.preventDefault(); const x = parseFloat(f.querySelector('input').value.replace(/[−－]/, '-').replace(/,/g, '')); if (isNaN(x)) return say.textContent = '先填一個數字。'
      if (near(x, +ans)) { q.classList.add('done'); say.innerHTML = '<b class="v">對。</b>'; return } const hit = (err || '').split(';').map(t => t.split('|')).find(t => near(x, +t[0]))
      say.innerHTML = '<b class="h">還不對。</b>' + (hit ? hit[1] : near(x, ans * 1000) || near(x, ans / 1000) ? '數字對，單位差 1000 倍。' : near(-x, +ans) ? '大小對，正負號反了。' : '先檢查單位，再檢查每一段是加還是減。')
    }
  }
  // 會動的圖只在看得到時跑
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, io = new IntersectionObserver(es => es.forEach(e => { FIG.find(f => f.el === e.target).on = e.isIntersecting }))
  FIG.forEach(f => { f.sync(); io.observe(f.el) }); addEventListener('resize', () => FIG.forEach(f => f.paint(performance.now() / 1000)))
  if (!calm) (function loop(t) { FIG.forEach(f => f.on && f.live && f.paint(t / 1000)); requestAnimationFrame(loop) })(0)
}
