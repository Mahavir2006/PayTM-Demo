/* saakshi.html: scroll story plus the live three-way demo. Same scroll approach as page.js. */
(function () {
'use strict';
const K = window.Saakshi, $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement; root.classList.add('js');
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (p, a, b) => cl((p - a) / (b - a)), ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, out = x => 1 - Math.pow(1 - x, 4);
const small = () => innerWidth <= 760, inr = n => '₹' + Math.round(n).toLocaleString('en-IN');

$$('.speak').forEach(h => { h.setAttribute('aria-label', h.textContent); h.innerHTML = h.textContent.split(' ').map((w, i) => `<span class="w" style="--i:${i}" aria-hidden="true">${w}</span>`).join(' '); });
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { threshold: .35 });
$$('.speak').forEach(h => seen.observe(h)); seen.observe($('#bars2'));

/* ---------- the number ---------- */
const CRORE = 1e7, TOTAL = 647 * CRORE, COMPLAINTS = 21900, DAYS = [31, 28, 31, 30, 31, 30, 31, 31], YEAR = 243, PER_SEC = TOTAL / (YEAR * 86400);
$('#months').innerHTML = 'Jan Feb Mar Apr May Jun Jul Aug'.split(' ').map(m => `<i><u></u><span>${m}</span></i>`).join('');
const mon = $$('#months u'), monT = $$('#months span'), caps = $$('.ncaps p'), t0 = Date.now();
setInterval(() => { $('#tick').textContent = `At that pace, ${inr((Date.now() - t0) / 1000 * PER_SEC)} since you opened this page.`; }, 1000);
const cv = $('#people'), cx = cv.getContext('2d'), N = COMPLAINTS / 100; let W, H;
const order = Array.from({ length: N }, (_, i) => [i, Math.abs(Math.sin(i * 91.7) * 4375.85) % 1]).sort((a, b) => a[1] - b[1]).reduce((m, [i], r) => (m[i] = r, m), []);
function size() { const d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); }
function people(p) {
  if (!W) size(); cx.clearRect(0, 0, W, H);
  const sm = small(), b = sm ? [W * .08, 70, W * .84, H * .46] : [W * .62, H * .12, W * .33, H * .76], st = Math.sqrt(b[2] * b[3] / N), col = Math.floor(b[2] / st), on = seg(p, 0, .44) * N, z = seg(p, .8, 1), one = Math.floor(N / 2);
  for (let i = 0; i < N; i++) {
    const a = cl(on - order[i]); if (!a) continue;
    const x = b[0] + (i % col + .5) * st, y = b[1] + (Math.floor(i / col) + .5) * st, me = i === one; let r = st * .32 * out(a) * (1 + (1 - a) * 2.5);
    cx.globalAlpha = me ? 1 : 1 - seg(p, .76, .84); cx.fillStyle = '#fff';
    if (me) r += Math.pow(z, 3) * Math.hypot(W, H) * 1.15;
    if (cx.globalAlpha) { cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); }
  }
  cx.globalAlpha = 1;
}

/* ---------- the call as a line: jagged while he talks, flat once she hangs up ---------- */
{ let d = 'M0 200H520', x = 520; const amp = i => i < 60 ? 24 + 95 * Math.abs(Math.sin(i * 1.9) * Math.cos(i * .41)) : 60 * (1 - (i - 60) / 16); for (let i = 0; i < 76; i++) { const a = amp(i) * (i % 2 ? .55 : -1); d += `Q${x + 30} ${200 + a * 2} ${x + 60} 200`; x += 60; } $('#thread').setAttribute('d', d + 'H6000'); }
$('#cbox').innerHTML = K.box(1); $('.dsb').innerHTML = K.box();

/* ---------- the walk: a small town the camera follows her through ---------- */
const world = $('#world'), NS = 'http://www.w3.org/2000/svg', ROUTE = 'M300 1500V1180H860V760H1500V330H2080';
{ let h = '', s = 5; const rnd = () => (s = (s * 1103 + 377) % 9973) / 9973, hitsRoad = (x, y, w, g) => [[300, 1180, 300, 1500], [300, 1180, 860, 1180], [860, 760, 860, 1180], [860, 760, 1500, 760], [1500, 330, 1500, 760], [1500, 330, 2080, 330]].some(([a, b, c, d]) => x < c + 42 && x + w > a - 42 && y < d + 42 && y + g > b - 42);
  for (let y = -300; y < 2100; y += 130) for (let x = -500; x < 3000; x += 150) { const w = 92 + rnd() * 40, g = 80 + rnd() * 36; if (hitsRoad(x, y, w, g)) continue; h += `<rect class="bl" x="${x}" y="${y}" width="${w}" height="${g}" rx="7"/>`; if (rnd() > .72) h += `<rect class="wi" x="${x + 16}" y="${y + 16}" width="20" height="20" rx="3"/>`; }
  world.innerHTML = `<defs><radialGradient id="gl"><stop offset="0" stop-color="#ffb703" stop-opacity=".85"/><stop offset="1" stop-color="#ffb703" stop-opacity="0"/></radialGradient></defs><path class="st" d="${ROUTE}"/>${h}<circle id="glow" cx="2080" cy="330" r="200" fill="url(#gl)"/><rect x="2036" y="262" width="104" height="92" rx="10" fill="#ffb703"/><path d="M2026 274h124l-12-30h-100z" fill="#fff"/><path id="trail" class="tr" pathLength="1" d="${ROUTE}"/><circle id="her" r="17" fill="#fff" stroke="#00b9f1" stroke-width="8"/>`; }
const trail = $('#trail'), len = trail.getTotalLength(); trail.removeAttribute('pathLength'); trail.style.strokeDasharray = len;

const falls = $$('#falls li'), wc = $$('#wcall p');
const scenes = {
  hero(p, el) {
    const o = $('#orb'), b = el.firstElementChild.getBoundingClientRect(), par = o.parentElement.getBoundingClientRect(), x = par.left - b.left + o.offsetLeft + o.offsetWidth / 2, y = par.top - b.top + o.offsetTop + o.offsetHeight / 2;
    const r = p < .04 ? 0 : o.offsetWidth / 2 + Math.pow(seg(p, .04, .92), 2.2) * Math.hypot(innerWidth, innerHeight) * 1.1;
    $('#flood').style.clipPath = `circle(${r.toFixed(1)}px at ${x}px ${y}px)`; $('.herot').style.transform = `translateY(${-p * 60}px)`;
  },
  num(p) {
    const k = seg(p, .02, .46); let day = k * YEAR; $('#nbig').textContent = k === 1 ? '₹647 crore' : '₹' + Math.floor(k * 647) + ' crore';
    mon.forEach((m, i) => { const f = cl(day / DAYS[i]); m.style.transform = `scaleX(${f})`; monT[i].style.color = f > .5 ? 'var(--ink)' : ''; day -= DAYS[i]; });
    const at = [0, .46, .6, .77]; caps.forEach((c, i) => { const a = i ? seg(p, at[i], at[i] + .04) : 1, z = i < 3 ? seg(p, at[i + 1] - .05, at[i + 1] - .01) : 0; c.style.opacity = a * (1 - z); c.style.transform = `translateY(${(1 - a) * 30 - z * 30}px)`; });
    $('.nleft').style.opacity = 1 - seg(p, .88, .95); people(p);
  },
  ex(p) {
    const track = $('#track'), w = track.scrollWidth, x = p * (w - innerWidth); track.style.transform = `translate3d(${-x}px,0,0)`;
    $('.thread').style.clipPath = `inset(0 ${(100 - cl((x + innerWidth * .72) / w) * 100).toFixed(2)}% 0 0)`;
    const at = q => { const e = $(q).closest('.hp'); return cl((innerWidth * .95 - e.getBoundingClientRect().left) / (innerWidth * .6)); };
    const a = at('.cring'); $('.cring').style.rotate = a < .95 ? Math.sin(a * 60) * 4 * (1 - a) + 'deg' : '0deg';
    const v = out(at('.cvid')); $('.cvid').style.transform = `scale(${.6 + v * .4})`; $('.cvid p').style.transform = `translateY(${(1 - seg(at('.cvid'), .4, .7)) * 100}%)`;
    const c = at('.cwarn'); $('.cw1').style.transform = `translateY(${(1 - out(seg(c, 0, .5))) * 60}px)`; const c2 = out(seg(c, .5, .9)); $('.cw2').style.transform = `scale(${c2}) rotate(${(1 - c2) * 20}deg)`; $('.cw2').style.transformOrigin = '100% 100%';
    const g = seg(at('.cgone'), .55, 1), big = $('#gone'); big.textContent = inr(48000 * (1 - ease(g))); big.style.fontVariationSettings = `'wdth' ${110 - g * 35}`;
    $('#arc').style.strokeDashoffset = 1 - out(seg(at('.chold'), .1, .9)); $('#cbox').style.transform = `scale(${.5 + out(at('#cbox')) * .5})`;
  },
  fall(p) {
    falls.forEach((l, i) => { const k = seg(p, .06 + i * .18, .16 + i * .18), f = ease(seg(p, .62 + i * .03, .76 + i * .03)); l.style.setProperty('--x', out(k)); l.lastElementChild.style.opacity = k; l.firstElementChild.style.opacity = 1 - k * .35; l.style.transform = `translateY(${f * 110}vh) rotate(${f * (i % 2 ? -14 : 16)}deg)`; });
    const k = out(seg(p, .74, .9)), e = $('#person'); e.style.opacity = k; e.firstElementChild.style.fontVariationSettings = `'wdth' ${75 + k * 22}`; e.style.transform = `translateY(${(1 - k) * 50}px)`;
  },
  walk(p) {
    const k = seg(p, .05, .78), q = trail.getPointAtLength(k * len), z = small() ? .75 : 1.15, vw = innerWidth, vh = innerHeight;
    world.setAttribute('transform', `translate(${vw * (small() ? .5 : .6) - q.x * z} ${vh * .52 - q.y * z}) scale(${z})`);
    trail.style.strokeDashoffset = len * (1 - k); $('#her').setAttribute('cx', q.x); $('#her').setAttribute('cy', q.y); $('#glow').setAttribute('r', 160 + k * 420);
    $('#wd').textContent = Math.round(120 * (1 - k)) + ' m';
    wc.forEach((c, i) => { const s = .02 + i * .18, a = seg(p, s, s + .03), e = seg(p, s + .13, s + .17); c.style.opacity = a * (1 - e); c.style.fontSize = [8.4, 6, 4, 2.4][i] * (small() ? 1.7 : 1) + 'vw'; });
    const b = $('#wend'), e = ease(seg(p, .8, .95)), sx = vw * (small() ? .5 : .6) + (2088 - q.x) * z, sy = vh * .52 + (308 - q.y) * z;
    b.style.clipPath = `circle(${e * Math.hypot(vw, vh)}px at ${sx}px ${sy}px)`;
  }
};
const list = $$('[data-scene]').map(el => ({ el, f: scenes[el.dataset.scene], p: -1 }));
const target = el => { const r = el.getBoundingClientRect(); return { on: r.bottom > -200 && r.top < innerHeight + 200, p: cl(-r.top / (r.height - innerHeight)) }; };
function paintAll(force) { let busy = false; list.forEach(s => { const t = target(s.el); if (!t.on && !force) { s.p = -1; return; } let n = s.p < 0 || calm || force ? t.p : s.p + (t.p - s.p) * .16; if (Math.abs(n - t.p) < .0004) n = t.p; if (n !== s.p || force) { s.p = n; s.f(n, s.el); } if (n !== t.p) busy = true; }); return busy; }
let raf = 0, lastY = scrollY; const loop = () => { raf = paintAll() ? requestAnimationFrame(loop) : 0; };
addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(loop); const d = scrollY - lastY; if (Math.abs(d) > 6) { root.classList.toggle('down', d > 0 && scrollY > 200); lastY = scrollY; } }, { passive: true });
$('.nav').addEventListener('focusin', () => root.classList.remove('down'));
addEventListener('resize', () => { size(); paintAll(true); }); paintAll(true); if (document.fonts) document.fonts.ready.then(() => paintAll(true));

/* ---------- live demo ---------- */
const PAY = { amount: 48000, known: false }; let lang = 'hi', mute = false, s = K.start(true), auto = 0;
$('.cwave').innerHTML = Array.from({ length: 24 }, (_, i) => `<i style="--i:${i};--h:${(.25 + .75 * Math.abs(Math.sin(i * 1.7))).toFixed(2)}"></i>`).join('');
const MONEY = { safe: 'is in Kamla’s account', held: 'is held. It hasn’t left her bank', gone: 'has gone to the scammer' };
const SHOP = { call: 'Nothing to do yet', held: 'Nothing to do yet', walk: 'A customer is on the way', ask: 'Customer needs a witness', stop: 'Customer needs a witness', clear: 'Customer needs a witness', cancelled: 'Finished. Thank you', sent: '–' };
function draw(talk) {
  $('#dphone').innerHTML = K.view(s, { lang, amount: '₹48,000' });
  const line = K.tr(K.CALLER[s.at], lang), en = K.tr(K.CALLER[s.at], 'en'), c = $('#dcall'), off = s.at === 'cancelled';
  c.className = 'dcall' + (off ? ' off' : s.at === 'clear' ? '' : ' talk') + (/^(held|walk|ask)$/.test(s.at) ? ' angry' : '');
  $('.cl').textContent = off ? 'Call ended' : `“${line}”`; $('.cs').textContent = off || lang === 'en' || line === '…' ? '' : en;
  const shop = s.via === 'shop', lit = shop && /^(walk|ask|stop|clear)$/.test(s.at), says = shop ? s.at === 'ask' ? K.tr('q' + s.ans.length, lang) : s.at === 'stop' || s.at === 'clear' ? K.tr(s.at + 'D', lang) : '' : '';
  $('#dshop').className = 'dshop' + (lit ? ' lit' : ''); $('.dsb .sbox').classList.toggle('talk', !!says);
  $('.sl').textContent = says ? `“${says}”` : s.via === 'family' ? 'Not needed. Priya is asking by phone.' : s.at === 'walk' ? 'The light comes on.' : '';
  $('#sr').textContent = s.via === 'family' ? '–' : SHOP[s.at];
  const m = $('#dmoney'); m.dataset.m = K.money(s); m.lastElementChild.textContent = MONEY[m.dataset.m];
  $$('[data-on]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.on === '1') === s.on)); $$('[data-l]').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === lang));
  if (talk) { const w = K.spoken(s, lang); if (w) K.speak(w, lang, { mute }); else K.speak(line, lang, { mute, pitch: .6, rate: 1.05 }); }
}
const stopAuto = () => { clearTimeout(auto); auto = 0; $('#auto').textContent = 'Play the story'; };
function fire(e) {
  if (e === 'pin') return pinPad();
  s = K.next(s, e, PAY); draw(e !== 'hour' && e !== 'reset');
}
function pinPad() {       // the demo PIN is asked for here too, so nothing leaves on a single tap
  const box = $('#dphone .sk'), g = box.querySelector('[data-s=pin]'); if (box.querySelector('.skpin')) return;
  g.insertAdjacentHTML('afterend', '<form class="skpin addbill"><label>Demo PIN: 1234<input inputmode="numeric" maxlength="4" autocomplete="off" aria-label="Demo PIN"></label></form>'); const i = box.querySelector('input'); i.focus({ preventScroll: true }); box.scrollTop = 1e4;
  i.addEventListener('input', () => { if (i.value === '1234') { s = K.next(s, 'pin', PAY); draw(true); } else if (i.value.length === 4) i.value = ''; });
}
$('#dphone').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) { stopAuto(); fire(b.dataset.s); } });
$('#dphone').addEventListener('submit', e => e.preventDefault());
$('#auto').addEventListener('click', () => {
  if (auto) { stopAuto(); K.speak('', lang); return; }
  const steps = s.on ? [['reset', 0], ['say', 6500], ['pay', 6500], ['shop', 4200], ['arrive', 5200], ['yes', 4800], ['yes', 7200], ['cancel', 0]] : [['reset', 0], ['say', 6500], ['pay', 0]]; let i = 0;
  $('#auto').textContent = 'Stop';
  const step = () => { const [e, wait] = steps[i++]; e === 'say' ? draw(true) : fire(e); auto = i < steps.length ? setTimeout(step, e === 'reset' ? 300 : wait) : 0; if (!auto) stopAuto(); }; step();
});
$$('[data-on]').forEach(b => b.addEventListener('click', () => { stopAuto(); s = K.start(b.dataset.on === '1'); K.speak('', lang); draw(); }));
$$('[data-l]').forEach(b => b.addEventListener('click', () => { lang = b.dataset.l; draw(); }));
$('#again').addEventListener('click', () => { stopAuto(); K.speak('', lang); fire('reset'); });
$('#mute').addEventListener('click', e => { mute = !mute; e.target.textContent = mute ? 'Sound off' : 'Sound on'; e.target.setAttribute('aria-pressed', mute); if (mute) K.speak('', lang); });
draw();
})();
