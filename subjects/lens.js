// 考卷透視鏡：紙上是墨線剖面圖，鏡子裡是算出來的物理場。要先載入 anim.js。
// 場用 WebGL 逐點計算；裝置不支援時退回平塗的藍色，其他照常。
// 世界座標：公尺，y 向上。cam 是鏡頭（中心 x、y，z＝1 公尺幾個畫布單位），P() 換成畫布座標。
const SHEET = '#f4efe3', INKP = '#1e2a38', GREY = '#77808a', WASH = '#d3e2e6', NIGHT = '#0a1422'
let cam = { x: 0, y: 0, z: 25 }, glow = false
const P = (x, y) => [400 + (x - cam.x) * cam.z, 280 - (y - cam.y) * cam.z]
const PP = a => a.map(p => P(...p))
// 同一個顏色在紙上要深、在鏡子裡要亮
const ON = { ink: [INKP, INK], dim: [GREY, '#9fb0c4'], p: ['#a86400', GOLD], g: ['#17679f', BLUE], h: ['#bf3357', PINK], v: ['#237447', GREEN], o: ['#b3541e', ORANGE] }
const col = k => ON[k][glow ? 1 : 0]
const mix = (a, b, t) => { const r = {}; for (const k in a) r[k] = lerp(a[k], b[k], t); return r }
const say = (x, y, s, k = 'ink', o = {}) => text(x, y, s, { color: col(k), size: 26, weight: 600, ...o })
// 有底色的標籤，壓在圖上也讀得清楚
function tag(x, y, s, k = 'ink', o = {}) {
  const size = o.size || 26; text(0, -999, s.replace(/_/, ''), { size, weight: 650 }); const w = c.measureText(s.replace(/_/, '')).width + size * .7, l = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2
  box(l, y - size * .78, w, size * 1.52, { fill: glow ? '#0a1422d8' : '#fbf8f0ee', r: size * .4 }); text(l + w / 2, y + 1, s, { color: col(k), size, weight: 650 })
}

let grain
function paper() {
  c.fillStyle = SHEET; c.fillRect(0, 0, W, H)
  if (!grain) { const g = document.createElement('canvas'); g.width = g.height = 160; const q = g.getContext('2d'), d = q.createImageData(160, 160); for (let k = 0; k < d.data.length; k += 4) { d.data[k] = 90; d.data[k + 1] = 70; d.data[k + 2] = 40; d.data[k + 3] = Math.random() * 17 } q.putImageData(d, 0, 0); grain = c.createPattern(g, 'repeat') }
  c.fillStyle = grain; c.fillRect(0, 0, W, H)
  const v = c.createRadialGradient(400, 260, 260, 400, 280, 560); v.addColorStop(0, '#5a432000'); v.addColorStop(1, '#5a432026'); c.fillStyle = v; c.fillRect(0, 0, W, H)
}
// 地面：一條線加斜線，考卷的畫法
function earth(x0, x1, y) { const [a, b] = P(x0, y), [d] = P(x1, y); path([[a, b], [d, b]], { stroke: col('ink'), w: 3 }); for (let x = a + 6; x < d; x += 15) path([[x, b + 2], [x - 8, b + 12]], { stroke: col('dim'), w: 1.5 }) }
// 水面記號 ▽
function level(x, y, s = 1) { const [a, b] = P(x, y); path([[a, b - 2], [a - 9 * s, b - 17 * s], [a + 9 * s, b - 17 * s]], { stroke: col('ink'), w: 2, close: true }); for (const k of [1, 2]) path([[a - 9 * s + k * 3, b + k * 5], [a + 9 * s - k * 3, b + k * 5]], { stroke: col('ink'), w: 2 }) }

// ── 物理場 ──  glsl 要提供 vec4 F(vec2 p)：x＝亮度 0～1（壓力）、yz＝流速、w＝離邊界多遠（正的在裡面）。U[] 是每支自己的參數，共 n 個（水面線可以整條取樣傳進去）
function Field(glsl, n = 8) {
  const g = document.createElement('canvas'), gl = g.getContext('webgl2', { alpha: false, antialias: false })
  let loc
  if (gl) {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o }, pr = gl.createProgram()
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1),0,1);}'))
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;out vec4 o;uniform float R,T,U[${n}];uniform vec3 C,L;uniform vec2 K;
${glsl}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 heat(float v){vec3 a=vec3(.045,.16,.30),b=vec3(.09,.42,.62),d=vec3(.98,.70,.25),e=vec3(1.,.93,.72);
 return v<.4?mix(a,b,v/.4):v<.8?mix(b,d,smoothstep(0.,1.,(v-.4)/.4)):mix(d,e,(v-.8)/.2);}
void main(){
 vec2 s=vec2(gl_FragCoord.x,-gl_FragCoord.y)/R+vec2(0,560);
 vec2 k=s-L.xy;float e=length(k)/L.z;s=L.xy+k*(1.-.22*smoothstep(.86,1.,e)*step(L.z,420.));
 vec2 p=C.xy+vec2(s.x-400.,280.-s.y)/C.z;
 vec4 f=F(p);float px=1./C.z;
 vec2 gd=abs(fract(s/40.-.5)-.5)*40.;
 vec3 bg=vec3(.038,.075,.13)+.022*(1.-smoothstep(0.,1.2,min(gd.x,gd.y)));
 bg+=vec3(.10,.34,.5)*exp(min(f.w,0.)*C.z/9.)*.55*step(f.w,0.);
 vec3 w=heat(clamp(f.x,0.,1.));
 float v=length(f.yz);
 float q=f.x*K.x,fw=fwidth(q);
 w+=.2*(1.-smoothstep(.4,1.6,abs(fract(q+.5)-.5)/max(fw,1e-5)))*step(fw,.25)*step(.5,K.x)*step(.02,q);
 w*=.93+.07*sin(p.x*C.z*.045+T*.7+2.*sin(p.y*C.z*.03-T*.5));
 if(v>.02){ // 沿流線把雜點抹成絲，越快絲越長
  float a=0.,b=0.,st=(7.+30.*min(v/K.y,1.))/C.z/14.;vec2 A=p,B=p;const int N=14;
  for(int i=0;i<=N;i++){float u=float(i)/float(N);
   for(int m=0;m<2;m++){if(i==0&&m==1)continue;vec2 r=m==0?A:B;float h=(m==0?u:-u)*.5;
    float g=pow(.5+.5*cos(6.2832*(h+T*1.1)),2.)*(1.-u*u*.8);a+=g*hash(floor(r*C.z/1.9));b+=g;}
   vec2 g1=F(A).yz,g2=F(B).yz;A+=g1/max(length(g1),1e-3)*st;B-=g2/max(length(g2),1e-3)*st;}
  float z=clamp((a/b-.5)*3.6+.42,0.,1.);
  w=mix(w,w*.62+vec3(.62,.93,1.)*z*.72,clamp(v/7.,.0,1.)*.85+.1*smoothstep(.02,.8,v));
 }
 w+=vec3(.35,.75,.95)*exp(-max(f.w,0.)*C.z/3.)*.5;
 vec3 r=mix(bg,w,smoothstep(-.6*px,.6*px,f.w));
 r*=1.-.45*smoothstep(.72,1.,e)*step(L.z,420.);
 o=vec4(r+(hash(gl_FragCoord.xy)-.5)*.02,1);}`))
    gl.linkProgram(pr); gl.useProgram(pr); loc = n => gl.getUniformLocation(pr, n)
  }
  const at = {}, u = n => at[n] ??= loc(n)
  // 畫進目前的裁切範圍。lines＝整段亮度分幾格等壓線，vmax＝流絲最長時的流速
  return (x, y, r, now, U = [], { lines = 0, vmax = 12.5 } = {}) => {
    if (!gl) { c.fillStyle = '#17486c'; c.fillRect(0, 0, W, H); return }
    const w = Math.min(1200, c.canvas.width); if (g.width !== w) { g.width = w; g.height = Math.round(w * H / W) }
    const s = w / W, a = Math.max(0, Math.floor((x - r) * s)), b = Math.max(0, Math.floor((H - y - r) * s))
    gl.viewport(0, 0, w, g.height); gl.enable(gl.SCISSOR_TEST); gl.scissor(a, b, Math.ceil(2 * r * s) + 2, Math.ceil(2 * r * s) + 2)
    gl.uniform1f(u('R'), s); gl.uniform1f(u('T'), now); gl.uniform3f(u('C'), cam.x, cam.y, cam.z); gl.uniform3f(u('L'), x, y, r); gl.uniform2f(u('K'), lines, vmax)
    gl.uniform1fv(u('U'), Float32Array.from({ length: n }, (_, k) => U[k] || 0)); gl.drawArrays(gl.TRIANGLES, 0, 3); c.drawImage(g, 0, 0, W, H)
  }
}
// 鏡子：inside() 畫鏡子裡的東西（這時 col() 自動換成亮色）。r 拉到 520 以上就是整張照亮
function lens(x, y, r, inside) {
  if (r < 16) return                                  // 太小時反光弧的半徑會變負數
  const s = c.getTransform().a
  if (r < 500) { path([[x + r * .72, y + r * .72], [x + r * .72 + 62, y + r * .72 + 62]], { stroke: '#3a2c1e', w: 19 }); path([[x + r * .72 + 8, y + r * .72 + 4], [x + r * .72 + 60, y + r * .72 + 56]], { stroke: '#7d6244', w: 4 }) }
  c.save(); c.shadowColor = '#2a1c0a99'; c.shadowBlur = 34 * s; c.shadowOffsetY = 12 * s; dot(x, y, r, NIGHT); c.restore()
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip(); glow = true; inside(); glow = false; c.restore()
  if (r > 500) return
  const g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, '#fff0c2'); g.addColorStop(.35, '#c79a4b'); g.addColorStop(.6, '#7b5a26'); g.addColorStop(1, '#e8c987')
  c.beginPath(); c.arc(x, y, r, 0, 7); c.strokeStyle = g; c.lineWidth = 9; c.stroke(); c.beginPath(); c.arc(x, y, r - 5, 0, 7); c.strokeStyle = '#0006'; c.lineWidth = 2; c.stroke()
  c.beginPath(); c.arc(x, y, r - 13, 3.5, 4.5); c.strokeStyle = '#ffffff55'; c.lineWidth = 5; c.lineCap = 'round'; c.stroke()
}

// 疊起來的柱子：x 中心、y 底部（畫布座標），parts：[[長度, 顏色代號, 字], …]
const TONE = { v: '#4fae78', p: GOLD, h: PINK, g: BLUE, o: ORANGE, dim: '#55606e' }
function stack(x, y, w, parts, a = 1, size = 22) {
  for (const [len, k, t] of parts) { const L = len * a; if (L < .5) continue; y -= L; box(x - w / 2, y, w, L, { fill: TONE[k], stroke: NIGHT, lw: 2 }); if (t && L > size * .95 && a > .9) text(x, y + L / 2, t, { color: k === 'dim' ? INK : '#1b2028', size, weight: 700 }) }
  return y
}
// 鏡子裡的圖表底板
const board = (x, y, w, h) => box(x, y, w, h, { fill: '#0a1422e8', stroke: '#33455c', r: 12, lw: 1.5 })

// ── 作答紙 ── 動畫講到哪，下面就寫到哪。rows：[[第幾段, 段內進度, html], …]
function answerSheet(head, rows) {
  document.head.insertAdjacentHTML('beforeend', `<style>#sheet{background:${SHEET};color:${INKP};border-radius:14px;margin-top:18px;padding:18px 22px 20px;font-size:18px;line-height:1.75;grid-column:1/-1}
#sheet h2{font-size:18px;margin:0 0 4px}#sheet details{border-bottom:1px solid #d3c9b2;padding-bottom:10px;margin-bottom:8px}#sheet summary{cursor:pointer;color:#5b5343;min-height:32px}
#sheet ol{margin:0;padding:0;list-style:none}#sheet li{border-bottom:1px solid #e0d8c4;padding:7px 0;opacity:0;transform:translateY(6px);transition:.5s}#sheet li.on{opacity:1;transform:none}#sheet li:not(.on){height:0;padding:0;border:0;overflow:hidden}
#sheet small{color:#6b6250;display:block;font-size:15px;line-height:1.5}#sheet i{font-family:"STIX Two Text","Times New Roman",serif;font-size:1.08em}#sheet .ans{font-weight:700;color:#a23a12}
@media(max-width:520px){#sheet{padding:14px 14px 16px;font-size:17px}}@media(prefers-reduced-motion:reduce){#sheet li{transition:none}}</style>`)
  document.querySelector('footer').insertAdjacentHTML('beforebegin', `<section id="sheet">${head}<ol>${rows.map(r => `<li>${r[2]}</li>`).join('')}</ol></section>`)
  const li = document.querySelectorAll('#sheet li')
  return (S, i) => rows.forEach(([b, f], k) => li[k].classList.toggle('on', i > b || i === b && S(b, f, f + .01) >= 1))
}
