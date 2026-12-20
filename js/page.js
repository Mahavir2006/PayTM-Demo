/* The page around the phone: scroll scenes, market dots, launch gate, pilot simulator. */
(function () {
'use strict';
const E = window.Engine, D = window.Demo, $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement; root.classList.add('js');
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (p, a, b) => cl((p - a) / (b - a)), ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, out = x => 1 - Math.pow(1 - x, 4);
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const small = () => innerWidth <= 760;

/* headings find their voice, word by word */
$$('.speak').forEach(h => { h.setAttribute('aria-label', h.textContent); h.innerHTML = h.textContent.split(' ').map((w, i) => `<span class="w" style="--i:${i}" aria-hidden="true">${w}</span>`).join(' '); });
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .35 });
$$('.speak').forEach(h => seen.observe(h));

/* ---------- scenes: each gets its own progress, 0 to 1 ---------- */
const fRows = $$('.form div'), asks = $$('.asks p'), one = $('.one'), form = $('.form'), who = $('.who');
const sd = fRows.map((_, i) => [Math.sin(i * 12.9) * 1.2, Math.cos(i * 7.3) * 1.1, Math.sin(i * 4.1) * 70]);
const qrb = $('#qrb'); { let h = 11; qrb.innerHTML = Array.from({ length: 121 }, (_, i) => { h = (h * 1103 + 377) % 9973; const x = i % 11, y = i / 11 | 0, c = (a, b) => x >= a && x < a + 3 && y >= b && y < b + 3; const on = c(0, 0) || c(8, 0) || c(0, 8) ? !((x % 8) === 1 && (y % 8) === 1) : h % 9 > 3; return on ? '<i></i>' : '<b></b>'; }).join(''); }
const qb = [...qrb.querySelectorAll('i')], track = $('#track'), pins = $$('.pins i'), backs = $$('.back p');

const st = D.fresh(Date.now()); st.accounts.forEach(a => a.on = true); const bv = E.balanceView(st), steps = [];
const nameOf = b => D.billers.find(x => x.bill === b.id).name;
bv.due.forEach(b => steps.push({ n: nameOf(b), a: b.amount, d: `in ${b.inDays} days` })); steps.push({ n: 'In case bills run high', a: bv.cushion, d: '' });
const dtank = $('#dtank');
dtank.innerHTML = steps.map(x => `<div style="flex:${x.a} 1 0"><span>${x.n}</span><span>${inr(x.a)}</span></div>`).join('') + `<div class="keep" style="flex:${bv.safe} 1 0"><span>Yours to spend</span><span></span></div>`;
const blocks = [...dtank.children].slice(0, -1);

const scenes = {
  hero(p, el) {
    const o = $('#orb').getBoundingClientRect(), b = el.firstElementChild.getBoundingClientRect(), x = o.left + o.width / 2 - b.left, y = o.top + o.height / 2 - b.top;
    const r = p < .04 ? 0 : o.width / 2 + Math.pow(seg(p, .04, .92), 2.2) * Math.hypot(innerWidth, innerHeight) * 1.1;
    $('#flood').style.clipPath = `circle(${r.toFixed(1)}px at ${x}px ${y}px)`;
    $('.herot').style.transform = `translateY(${-p * 60}px)`;
  },
  mess(p) {
    const q = p * 1.02;
    asks.forEach((a, i) => { const s0 = .02 + i * .2, k = seg(q, s0, s0 + .05), z = seg(q, s0 + .16, s0 + .21); a.style.opacity = k * (1 - z); a.style.transform = `translateY(calc(${small() ? 0 : -50}% + ${(1 - k) * 60 - z * 60}px))`; });
    const cur = q < .2 ? 0 : q < .4 ? 1 : q < .6 ? 2 : -1, b = ease(seg(q, .62, .84));
    form.style.opacity = seg(p, 0, .03);
    fRows.forEach((r, i) => {
      const hit = +r.dataset.g === cur, t = sd[i], d = cl(b * 1.5 - i * .05);
      r.style.transform = `translate3d(${t[0] * d * innerWidth * .55}px,${t[1] * d * innerHeight * .6}px,${d * 260}px) rotate(${t[2] * d}deg) scale(${hit ? 1.07 : 1})`;
      r.style.opacity = (cur === -1 ? 1 : hit ? 1 : .34) * (1 - seg(d, .5, 1)); r.style.filter = d ? `blur(${d * 5}px)` : '';
    });
    const o = out(seg(q, .78, .92)); one.style.opacity = o; one.firstElementChild.style.fontVariationSettings = `'wdth' ${75 + o * 25}`; one.style.transform = `scale(${.86 + o * .14})`;
    who.style.opacity = 1 - seg(q, .6, .68);
  },
  how(p) {
    const w = track.scrollWidth, x = p * (w - innerWidth); track.style.transform = `translate3d(${-x}px,0,0)`;
    $('.thread').style.clipPath = `inset(0 ${(100 - cl((x + innerWidth * .72) / w) * 100).toFixed(2)}% 0 0)`;
    const at = el => cl((innerWidth * .95 - el.getBoundingClientRect().left) / (innerWidth * .6));
    const a = at(qrb); qb.forEach((b, i) => { const k = out(cl(a * 2.2 - (i * 37 % 100) / 85)); b.style.transform = `translate(${(1 - k) * ((i * 53 % 200) - 100)}px,${(1 - k) * ((i * 91 % 260) - 130)}px) scale(${k})`; });
    const s = $('.say'), sa = at(s); s.firstElementChild.style.fontVariationSettings = `'wdth' ${75 + 50 * Math.abs(Math.sin(sa * 4.5))}`; s.lastElementChild.style.transform = `scaleX(${out(seg(sa, .45, .8))})`; s.lastElementChild.style.transformOrigin = 'left';
    const bk = at(backs[0].parentElement); backs.forEach((e, i) => { const k = out(seg(bk, .1 + i * .2, .5 + i * .2)); e.style.transform = `translateY(${(1 - k) * 40}px) scale(${.8 + k * .2})`; e.style.opacity = k; e.style.transformOrigin = 'left bottom'; });
    const pn = at(pins[0].parentElement); pins.forEach((e, i) => e.style.background = pn > .4 + i * .16 ? 'var(--ink)' : '');
  },
  drain(p) {
    const n = blocks.length, q = seg(p, .1, .86) * n; let left = bv.total, now = null;
    blocks.forEach((b, i) => { const k = ease(cl(q - i)); b.style.transform = `translateX(${k * (small() ? 110 : 160)}%) rotate(${k * 9}deg)`; b.style.opacity = 1 - seg(k, .6, 1); left -= steps[i].a * k; if (q > i && q <= i + 1) now = steps[i]; });
    $('#dn').textContent = inr(left);
    $('#ds').textContent = q <= 0 ? 'in two bank accounts. But not all of it is free to spend.' : now && p < .86 ? `${now.n}${now.d ? ', ' + now.d : ''}: ${inr(now.a)}` : `is safe to spend until money comes in, ${bv.until} days from now. About ${inr(bv.perDay)} a day. It’s an estimate.`;
    dtank.lastElementChild.style.filter = '';
  },
  mkt(p) { drawDots(p); }
};

/* ---------- market: 850 dots, 1 lakh people each ---------- */
const cv = $('#dots850'), cx = cv.getContext('2d'), N = 850, share = { p1: 25, p2: 20 }, caps = $$('#mcap>div'); let W, H;
const rank = Array.from({ length: N }, (_, i) => i).map(i => [i, (Math.sin(i * 127.1) * 43758.5453) % 1]).sort((a, b) => a[1] - b[1]).reduce((m, [i], r) => (m[i] = r, m), []);
const nums = () => { const t = 850 * share.p1 / 100, a = t * share.p2 / 100; return { t, a, c: a * .1 }; };
function size() { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); }
function drawDots(p) {
  if (!W) size(); cx.clearRect(0, 0, W, H);
  const m = nums(), sm = small(), box = sm ? [W * .06, 80, W * .88, H * .52] : [W * .46, H * .13, W * .49, H * .76], step = Math.sqrt(box[2] * box[3] / N), col = Math.floor(box[2] / step), cxm = box[0] + box[2] / 2, cym = box[1] + box[3] / 2;
  const k1 = ease(seg(p, .2, .36)), k2 = ease(seg(p, .46, .62)), k3 = ease(seg(p, .72, .86)), ga = 2.39996, big = Math.sqrt(box[2] * box[3]);
  for (let i = 0; i < N; i++) {
    const r = rank[i], gx = box[0] + (i % col + .5) * step, gy = box[1] + (Math.floor(i / col) + .5) * step;
    const ph = (s, n) => [cxm + Math.cos(r * ga) * Math.sqrt(r + .5) * s, cym + Math.sin(r * ga) * Math.sqrt(r + .5) * s, n];
    const A = ph(big * .46 / Math.sqrt(Math.max(m.t, 20))), B = ph(big * .42 / Math.sqrt(Math.max(m.a, 8)));
    let x = gx, y = gy, rad = step * .3, al = 1;
    const in1 = r < m.t, in2 = r < m.a, part = cl(m.c - r);
    if (in1) { x += (A[0] - x) * k1; y += (A[1] - y) * k1; rad += (big * .013 - rad) * k1; } else { al *= 1 - k1; y += k1 * k1 * H * .7 * (.4 + (r % 7) / 7); }
    if (in2) { x += (B[0] - x) * k2; y += (B[1] - y) * k2; rad += (big * .026 - rad) * k2; } else if (in1) { al *= 1 - k2; y += k2 * k2 * H * .7; }
    if (al <= .01) continue;
    cx.globalAlpha = al; cx.fillStyle = k2 > .5 && in2 ? '#00296b' : in1 && k1 > .5 ? '#00296b' : '#00b9f1'; if (k3 && in2) cx.globalAlpha = al * (1 - k3 * .78);
    cx.beginPath(); cx.arc(x, y, Math.max(1, rad), 0, 7); cx.fill();
    if (k3 && part > 0) { cx.globalAlpha = k3; cx.fillStyle = '#00b9f1'; cx.beginPath(); if (part < 1) cx.moveTo(x, y); cx.arc(x, y, rad * (1 + k3 * .15), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * part); cx.fill(); }
  }
  cx.globalAlpha = 1; const ts = [0, .26, .52, .78];
  caps.forEach((c, i) => { const a = i ? seg(p, ts[i], ts[i] + .06) : 1, z = i < 3 ? seg(p, ts[i + 1] - .07, ts[i + 1] - .01) : 0; c.style.opacity = a * (1 - z); c.style.transform = `translateY(calc(${sm ? 0 : -50}% + ${(1 - a) * 50 - z * 50}px))`; });
}
const lakh = n => n >= 100 ? (n / 100).toFixed(2).replace(/0$/, '') + ' crore' : (n >= 20 ? Math.round(n) : n.toFixed(1)) + ' lakh';
function marketText() { const m = nums(), v = { p1: share.p1 + '%', p2: share.p2 + '%', t34: lakh(m.t), adr: lakh(m.a), cap: lakh(m.c) }; $$('[data-v]').forEach(e => v[e.dataset.v] && (e.textContent = v[e.dataset.v])); }
const fill = r => r.style.setProperty('--v', (r.value - r.min) / (r.max - r.min) * 100 + '%');
['p1', 'p2'].forEach(k => $('#' + k).addEventListener('input', e => { share[k] = +e.target.value; marketText(); paintAll(true); })); marketText();

/* ---------- scroll loop: progress eases toward the scroll position ---------- */
const list = $$('[data-scene]').map(el => ({ el, f: scenes[el.dataset.scene], p: -1 }));
const target = el => { const r = el.getBoundingClientRect(); return { on: r.bottom > -200 && r.top < innerHeight + 200, p: cl(-r.top / (r.height - innerHeight)) }; };
function paintAll(force) { let busy = false; list.forEach(s => { const t = target(s.el); if (!t.on && !force) { s.p = t.p; return; } let n = s.p < 0 || calm || force ? t.p : s.p + (t.p - s.p) * .16; if (Math.abs(n - t.p) < .0004) n = t.p; if (n !== s.p || force) { s.p = n; s.f(n, s.el); } if (n !== t.p) busy = true; }); return busy; }
let raf = 0; const loop = () => { raf = paintAll() ? requestAnimationFrame(loop) : 0; }, kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
let lastY = scrollY; addEventListener('scroll', () => { kick(); const d = scrollY - lastY; if (Math.abs(d) > 6) { root.classList.toggle('down', d > 0 && scrollY > 200); lastY = scrollY; } }, { passive: true }); $('.nav').addEventListener('focusin', () => root.classList.remove('down', 'benched')); addEventListener('resize', () => { size(); paintAll(true); }); paintAll(true); if (document.fonts) document.fonts.ready.then(() => paintAll(true));

/* बोल speaks: width follows a speech-like rhythm, and leans toward the pointer */
const bol = $('#bol'); let mx = .5, heroOn = true;
new IntersectionObserver(e => { heroOn = e[0].isIntersecting; if (heroOn && !calm) requestAnimationFrame(talk); }).observe($('.hero .bolw'));
addEventListener('pointermove', e => { mx = e.clientX / innerWidth; }, { passive: true });
let talking = 0; function talk(t) { if (!heroOn) { talking = 0; return; } if (talking === t) return; talking = t; const s = t / 1000, v = Math.max(0, Math.sin(s * 3.1) * Math.sin(s * 1.3 + 1) * .7 + Math.sin(s * 5.3) * .3); bol.style.fontVariationSettings = `'wdth' ${(78 + v * 30 + mx * 12).toFixed(1)}`; if (scrollY < innerHeight * .1) scenes.hero(list[0].p < 0 ? 0 : list[0].p, list[0].el); requestAnimationFrame(talk); }

/* ---------- situations ---------- */
const langBtns = $$('[data-lang]'), syncLang = () => langBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === window.BolApp.state.lang));
langBtns.forEach(b => b.addEventListener('click', () => { window.BolApp.lang(b.dataset.lang); syncLang(); })); syncLang();
$('#phone').addEventListener('click', () => setTimeout(syncLang, 0));
function toPhone() { const r = $('#phone').getBoundingClientRect(); if (r.top < -20 || r.bottom > innerHeight + 60) $('#phone').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }
$$('[data-sc]').forEach(b => b.addEventListener('click', () => { $$('.sits .on').forEach(x => x.classList.remove('on')); const m = $(`.sits [data-sc=${b.dataset.sc}]`); m && m.classList.add('on'); toPhone(); window.BolApp.run(b.dataset.sc); }));
$('#reset').addEventListener('click', () => { $$('.sits .on').forEach(x => x.classList.remove('on')); toPhone(); window.BolApp.reset(); });

/* the nav steps aside while the phone is in use */
new IntersectionObserver(e => root.classList.toggle('benched', e[0].intersectionRatio > .6), { threshold: [.5, .6, .7] }).observe($('#phone'));

/* ---------- safety slider ---------- */
const amt = $('#amt'); function limit() { const v = +amt.value, ok = E.canUseBiometric(v, { biometric: true }); $('#amto').textContent = inr(v); const set = (m, y) => $(`#keys [data-m=${m}]`).className = y ? 'yes' : 'no'; set('voice', false); set('bio', ok); set('pin', true); $('#keys [data-m=bio] span').textContent = ok ? 'If you’ve turned it on' : 'Over the ₹10,000 limit [3]'; }
amt.addEventListener('input', limit); limit();

/* ---------- launch gate ---------- */
const cells = $('#gcells'); cells.innerHTML = '<i></i>'.repeat(200); const noise = $('#noise'), nt = () => $('#noiseo').textContent = +noise.value === 0 ? 'Silent room' : +noise.value < 30 ? 'Quiet shop' : +noise.value < 65 ? 'Busy market' : 'Bus stand'; noise.addEventListener('input', nt); nt(); let run = 0;
$('#rungate').addEventListener('click', () => {
  const id = ++run, g = E.runGate(noise.value / 100, 7 + run), c = [...cells.children]; c.forEach(x => x.className = ''); $('#gmiss').innerHTML = ''; $('#gfill').style.width = 0; let i = 0, ok = 0;
  const fin = () => { const pass = g.rate >= .95; $('#gres').textContent = `${(g.rate * 100).toFixed(1)}% correct. ${pass ? 'Passes the gate.' : 'Fails the gate: do not launch.'}`; const u = new Map(); g.rows.filter(r => r.res !== 'ok').forEach(r => u.set(r.heard, r)); $('#gmiss').innerHTML = [...u.values()].slice(0, 4).map(r => `<li>Heard “${r.heard}”: ${r.got == null ? 'asked again' : 'took ' + inr(r.got)}, meant ${inr(r.want)}</li>`).join(''); };
  const tick = () => { if (id !== run) return; for (let k = 0; k < 5 && i < 200; k++, i++) { c[i].className = g.rows[i].res; if (g.rows[i].res === 'ok') ok++; } $('#gfill').style.width = ok / 2 + '%'; $('#gres').textContent = `${i} of 200`; i < 200 ? setTimeout(tick, 32) : fin(); };
  calm ? (c.forEach((x, n) => x.className = g.rows[n].res), $('#gfill').style.width = g.rate * 100 + '%', fin()) : tick();
});

/* ---------- pilot simulator ---------- */
const sl = ['s1', 's2', 's3', 's4', 's5'].map(i => $('#' + i)), VD = { go: ['Carry on', 'Week 5 hit the 30% target and complaints are no higher than control.'], iterate: ['Keep testing', 'Above the 20% floor but short of the 30% target.'], kill: ['Stop or redesign', 'Fewer than 20% paid by voice without help in week 5.'], halt: ['Stop at once', 'Complaints are higher than in the control group. Nothing else matters until that’s fixed.'] };
function verdict() {
  sl.forEach(r => { r.previousElementSibling.querySelector('output').textContent = r.value + r.dataset.u; fill(r); });
  const [w, b, o, c, k] = sl.map(r => +r.value), d = E.pilotDecision({ week5: w, complaints: c, controlComplaints: k }), v = $('#verdict'); v.dataset.v = d;
  v.children[0].textContent = VD[d][0]; v.children[1].textContent = VD[d][1];
  v.children[2].innerHTML = [['Unassisted voice payment, week 5', w >= 30, '30%'], ['Balance used weekly', b >= 25, '25%'], ['Extra weekly opens', o >= 15, '15%'], ['Complaints', c <= k, 'no more than control']].map(([n, y, t]) => `<li><span>${n}, target ${t}</span><strong>${y ? 'Met' : 'Missed'}</strong></li>`).join('');
}
sl.forEach(r => r.addEventListener('input', verdict)); verdict();
document.addEventListener('bb:complaint', () => { const r = sl[3]; r.value = +r.value + 1; verdict(); $('#cnote').textContent = 'A problem you reported in the phone was added to the complaints.'; });

/* ---------- budget ---------- */
const B = [['Field work', 6], ['Language testing', 4], ['Security and UAT', 4], ['Monitoring', 3], ['Contingency', 3]];
$('#budget').innerHTML = `<h3>₹20 lakh, excluding salaries</h3><div class="bar">${B.map(([n, v]) => `<div style="--w:${v}"><span>${n}</span><b>₹${v} L</b></div>`).join('')}</div>`; seen.observe($('.bar'));
$$('input[type=range]').forEach(r => { fill(r); r.addEventListener('input', () => fill(r)); });
})();
