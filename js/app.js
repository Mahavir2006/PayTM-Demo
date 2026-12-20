/* The phone. A small state machine: screen name in, HTML out, one delegated click handler. */
(function () {
'use strict';
const E = window.Engine, D = window.Demo, STR = window.STR, $ = (q, r) => (r || document).querySelector(q);
const KEY = 'bol-balance', LI = { hi: 0, mr: 1, en: 2 }, BCP = { hi: 'hi-IN', mr: 'mr-IN', en: 'en-IN' };
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }, del() { try { localStorage.removeItem(KEY); } catch (e) {} } };
let s = store.get(); if (!s || s.v !== 1) s = D.fresh(Date.now());
s.learn = s.learn || {};
let scr = s.onboarded ? 'home' : 'lang', draft = {}, pin = '', tries = 3, view = {}, L = null, timers = [];
const screenEl = $('#screen'), listenEl = $('#listen'), capEl = $('#caption'), navEl = $('#nav');

/* ---------- helpers ---------- */
const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const t = (k, v) => { let x = STR[k][LI[s.lang]]; if (v) for (const q in v) x = x.split('{' + q + '}').join(v[q]); return x; };
const inr = n => (n < 0 ? '−₹' : '₹') + Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const nm = c => s.lang === 'en' ? c.name : c[s.lang] || c.name;
const amtW = n => { const r = Math.floor(n + 1e-9), p = Math.round((n - r) * 100); return E.words(r, s.lang) + ' ' + t('rs') + (p ? ' ' + E.words(p, s.lang) + ' ' + t('paise') : ''); };
const everyone = () => D.contacts.concat(D.billers, D.strangers, s.bills.filter(b => b.manual).map(billerOf));
const billerOf = b => D.billers.find(x => x.bill === b.id) || { id: 'b_' + b.id, bill: b.id, name: b.name, hi: b.name, mr: b.name, sub: '', biller: true, cat: 'bills', alias: [b.name] };
const byId = id => everyone().find(c => c.id === id) || { id, name: id, cat: 'people', alias: [] };
const whenIn = d => d <= 0 ? t('today') : t('inD', { d });
const save = () => store.set(s);
const later = (f, ms) => { const id = setTimeout(f, ms); timers.push(id); return id; };
const hue = { kirana: 'a', people: 'b', travel: 'c', health: 'd', bills: 'e' };
const IC = {
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>', home: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16"/>', purse: '<path d="M4 7h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 7l10-3v3M16 13h.01"/>',
  book: '<path d="M6 4h12v16H6zM9 8h6M9 12h6M9 16h3"/>', gear: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', back: '<path d="M15 5l-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  play: '<path d="M4 10v4h3l5 4V6L7 10zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', warn: '<path d="M12 4l9 16H3zM12 10v4M12 17h.01"/>', del: '<path d="M9 6h11v12H9l-6-6zM12 10l4 4M16 10l-4 4"/>',
  finger: '<path d="M6 10a6 6 0 0 1 12 0v3M9 20c-1-2-1-5-1-9a4 4 0 0 1 8 0c0 4 0 6-1 9M12 11c0 4 0 7-.5 10M5 15c0-2 0-3 .2-4M18.500 16c-.1 1-.2 2-.5 3"/>', shop: '<path d="M4 9l1.500-5h13L20 9M4 9a2.600 2.600 0 0 0 5.300 0 2.600 2.600 0 0 0 5.400 0A2.600 2.600 0 0 0 20 9M5.500 12v8h13v-8"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const first = w => { try { return [...new Intl.Segmenter(s.lang).segment(w)][0].segment; } catch (e) { return w[0]; } };
const av = (c, big) => `<span class="av av-${hue[c.cat] || 'b'} ${big ? 'big' : ''} ${c.reported ? 'bad' : ''}" aria-hidden="true">${c.reported ? ic('warn') : esc(first(nm(c)))}</span>`;
const top = (title, act) => `<header class="top"><button class="icon" data-a="${act || 'home'}" aria-label="${t('back')}">${ic('back')}</button><h3>${title}</h3></header>`;
const sw = (k, on, label, sub) => `<button class="switch" role="switch" aria-checked="${!!on}" data-a="toggle" data-k="${k}"><span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span><i></i></button>`;

// A picture of a QR, seeded by the payee. It looks like one; it does not encode anything.
function qr(seed) {
  let h = 7; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const N = 21, r = () => (h = (h * 1664525 + 1013904223) >>> 0) / 4294967296; let p = '';
  const eye = (x, y) => (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!eye(x, y) && r() > .52) p += `M${x} ${y}h1v1h-1z`;
  [[0, 0], [14, 0], [0, 14]].forEach(([x, y]) => { p += `M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5zM${x + 2} ${y + 2}h3v3h-3z`; });
  return `<svg viewBox="-1 -1 23 23" aria-hidden="true"><path d="${p}" fill="currentColor" fill-rule="evenodd"/></svg>`;
}

/* ---------- speaking ---------- */
let sayId = 0, utter = null, voices = [];
const synth = window.speechSynthesis;
const loadV = () => { voices = synth ? synth.getVoices() : []; }; loadV();
if (synth && synth.addEventListener) synth.addEventListener('voiceschanged', loadV);
// Rough Devanagari to Latin, used only when the device has no Hindi or Marathi voice
function roman(x) {
  const C = { क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', ळ: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h' };
  const M = { 'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'े': 'ay', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o', 'ॅ': 'a', 'ृ': 'ri', '्': '' };
  const V = { अ: 'a', आ: 'aa', इ: 'i', ई: 'ee', उ: 'u', ऊ: 'oo', ए: 'ay', ऐ: 'ai', ओ: 'o', औ: 'au', ऑ: 'o', 'ं': 'n', 'ँ': 'n', 'ः': '' };
  return x.normalize('NFD').replace(/\u093C/g, '').replace(/[\u0900-\u097F]+/g, w => { let o = ''; for (let i = 0; i < w.length; i++) { const c = w[i], n = w[i + 1]; if (C[c]) o += C[c] + (n && C[n] ? 'a' : n && (n === 'ं' || n === 'ँ') ? 'a' : ''); else o += M[c] != null ? M[c] : V[c] != null ? V[c] : c === '।' ? '.' : ''; } return o; });
}
function hush() { sayId++; if (synth) synth.cancel(); capEl.classList.remove('on'); document.body.classList.remove('speaking'); }
function say(text, done) {
  hush(); const id = sayId; let over = false;
  capEl.innerHTML = `<span class="eq"><i></i><i></i><i></i></span><span>${esc(text)}</span>`; capEl.classList.add('on'); document.body.classList.add('speaking');
  const fin = () => { if (over || id !== sayId) return; over = true; document.body.classList.remove('speaking'); setTimeout(() => id === sayId && capEl.classList.remove('on'), 900); done && done(); };
  const est = 900 + text.length * 55;
  if (!s.sound || !synth) return void setTimeout(fin, est * .7);
  if (!voices.length) loadV();
  const has = p => voices.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(p));
  const best = a => a.find(v => /google|natural|online/i.test(v.name)) || a[0];
  const v = s.lang === 'en' ? best(has('en-in')) || best(has('en')) : best(has(s.lang)) || best(has('hi'));
  const plain = text.replace(/₹\s?([\d,]+)/g, (m, d) => amtW(+d.replace(/,/g, '')));
  utter = new SpeechSynthesisUtterance(s.lang !== 'en' && !v && voices.length ? roman(plain) : plain);
  if (v) { utter.voice = v; utter.lang = v.lang; } else utter.lang = voices.length && s.lang !== 'en' ? 'en-IN' : BCP[s.lang];
  utter.rate = s.slow ? .72 : .95; utter.onend = fin; utter.onerror = () => setTimeout(fin, est * .5);
  synth.speak(utter); setTimeout(fin, est * (s.slow ? 2.6 : 1.9) + 1500);
}
let ac; function beep(f, at, len) { if (!s.sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + (at || 0); o.frequency.value = f; o.connect(g).connect(ac.destination); g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(.12, n + .02); g.gain.exponentialRampToValueAtTime(.0001, n + (len || .18)); o.start(n); o.stop(n + .3); } catch (e) {} }

/* ---------- listening ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition; let rec = null;
function stopMic() { if (rec) { const r = rec; rec = null; r.onend = r.onerror = r.onresult = null; try { r.abort(); } catch (e) {} } }
function closeListen() { stopMic(); L = null; listenEl.classList.remove('on', 'hot', 'live'); listenEl.setAttribute('aria-hidden', 'true'); listenEl.inert = true; }
function listen(expect, prompt, noMic) {
  closeListen(); L = { expect: expect || 'any' }; const me = L;
  const ph = window.PHRASES[L.expect][s.lang].slice(0, 5);
  listenEl.innerHTML = `<button class="icon lx" data-a="unlisten" aria-label="${t('close')}">${ic('x')}</button>
    <p class="lt" id="lt">${esc(prompt || t('speakNow'))}</p><div class="wave" aria-hidden="true">${Array.from({ length: 27 }, (_, i) => `<i style="--i:${i};--h:${(.25 + .75 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * .33))).toFixed(2)}"></i>`).join('')}</div>
    <p class="lheard" id="lheard" aria-live="polite"></p><p class="lmsg" id="lmsg"></p>
    <div class="lchips"><small>${t('tapPhrase')}</small>${ph.map(p => `<button data-a="phrase" data-p="${esc(p)}">${esc(p)}</button>`).join('')}</div>
    <form class="ltype" id="ltype"><input name="q" autocomplete="off" placeholder="${t('typeHere')}" aria-label="${t('typeHere')}"><button class="icon" aria-label="${t('next')}">${ic('check')}</button></form>`;
  listenEl.inert = false; listenEl.setAttribute('aria-hidden', 'false'); listenEl.classList.add('on');
  stage(0); const go = () => L === me && startMic();
  prompt ? say(prompt, go) : noMic || go();
}
const lmsg = (x, retry) => { const e = $('#lmsg'); if (e) e.innerHTML = esc(x) + (retry ? ` <button data-a="remic">${t('retryMic')}</button>` : ''); };
function startMic() {
  if (!L) return;
  if (!s.consent.voice) return lmsg(t('micOff'));
  if (!SR) return lmsg(t('micBlocked'));
  stopMic(); hush(); const me = L, r = rec = new SR(); let final = '';
  r.lang = BCP[s.lang]; r.interimResults = true; r.maxAlternatives = 1;
  r.onstart = () => { if (L === me) { listenEl.classList.add('live'); $('#lt').textContent = t('listening'); lmsg(''); } };
  r.onresult = e => { if (L !== me) return; let x = ''; final = ''; for (const q of e.results) { x += q[0].transcript; if (q.isFinal) final += q[0].transcript; } listenEl.classList.add('hot'); heard(x); };
  r.onerror = e => { if (L !== me) return; rec = null; r.onend = null; listenEl.classList.remove('live', 'hot'); lmsg(e.error === 'no-speech' ? t('noHear') : t('micBlocked'), true); };
  r.onend = () => { if (L !== me) return; rec = null; listenEl.classList.remove('live', 'hot'); if (final) later(() => L === me && handle(final, me.expect), 350); else lmsg(t('noHear'), true); };
  try { r.start(); } catch (e) { lmsg(t('micBlocked'), true); }
}
// Digits after the word PIN are never drawn on screen
const mask = x => /(^|\s)(pin|पिन|otp|ओटीपी|password|पासवर्ड|cvv)/i.test(x) ? x.replace(/[\d०-९]/g, '•') : x;
function heard(x) { const e = $('#lheard'); if (e) e.textContent = mask(x); }
function play(text) {            // a tapped phrase runs through the same path as a spoken one
  if (!L) listen('any', null, true); stopMic(); hush(); const me = L, w = text.split(' '); let i = 0;
  listenEl.classList.add('live', 'hot', 'sim'); lmsg('');
  const step = () => { if (L !== me) return; heard(w.slice(0, ++i).join(' ')); if (i < w.length) later(step, 150); else later(() => { if (L === me) { listenEl.classList.remove('live', 'hot', 'sim'); handle(text, me.expect); } }, 520); };
  step();
}

/* ---------- deciding ---------- */
function handle(text, expect) {
  const r = E.understand(text, { contacts: everyone(), expect }); closeListen(); inspect(r);
  if (r.intent !== 'spoken_pin') stage(1);
  switch (r.intent) {
    case 'spoken_pin': beep(220, 0, .3); return expect === 'confirm' ? say(t('spokenPin')) : (go('home'), say(t('spokenPin')));
    case 'yes': if (expect === 'confirm') return confirmYes(); break;
    case 'no': cancelPay(); return;
    case 'again': return scr === 'read' ? readOut() : go('home');
    case 'change_amount': draft.amount = r.amount.value; return go('read');
    case 'language': s.lang = r.lang; s.learn.lang = true; save(); go('home'); return say(t('hello'));
    case 'balance': view.afford = null; return go('balance');
    case 'afford': view.afford = r.amount.value; return go('balance');
    case 'bills': return go('bills');
    case 'summary': return go('spend');
    case 'history': return go('book');
    case 'scan': return go('scan');
    case 'help': go('home'); return say(t('helpSay'));
    case 'amount_only': draft = { amount: r.amount.value, lure: r.lure }; view.msg = null; return go('who');
    case 'unknown_payee': draft = { amount: r.amount && r.amount.value, lure: r.lure }; view.msg = r.unknown; return go('who');
    case 'pay': {
      const keep = expect === 'amount' && draft.payee;
      if (!keep) { draft = { lure: r.lure }; }
      if (r.amount) draft.amount = r.amount.value;
      draft.lure = draft.lure || r.lure;
      if (keep) return next();
      if (r.payees.length > 1 || r.payees[0].score < 1) { draft.options = r.payees.map(p => p.c.id); draft.fuzzy = r.payees[0].score < 1; return go('which'); }
      return choose(r.payees[0].c);
    }
  }
  if (scr !== 'read') go('home'); say(t('notGot'));
}
function choose(c) {
  draft.payee = c;
  if (c.biller && !draft.amount) { const b = E.balanceView(s).bills.find(b => b.id === c.bill); if (b) draft.amount = b.amount; }
  next();
}
function next() { draft.payee && draft.amount ? go('read') : draft.payee ? (go('amount'), listen('amount', t('howMuch', { n: nm(draft.payee) }))) : go('who'); }
function account(amt) { return s.accounts.filter(a => a.on).find(a => a.bal >= amt); }
function confirmYes() {
  if (draft.risks.some(r => r.level === 'high') && !draft.accepted) return go('warn');
  go('approve');
}
function cancelPay() { const had = draft.payee || draft.amount; draft = {}; go('home'); stage(-1); if (had) say(t('cancelled')); }
function payDone() {
  const { payee: c, amount: a } = draft;
  if (!s.practice) {
    account(a).bal -= a; s.txns.unshift({ to: c.id, amt: a, at: Date.now(), name: c.name });
    if (c.biller) { const b = s.bills.find(b => b.id === c.bill); if (b) b.paid = true; }
    draft.tx = s.txns[0].at;
  } else s.learn.pay = true;
  save(); go('done');
}

/* ---------- inspector beside the phone ---------- */
const INT = { pay: 'Pay someone', afford: 'Can I afford it', balance: 'What can I spend', bills: 'Show bills', summary: 'Spending summary', history: 'Passbook', language: 'Change language', scan: 'Scan a QR', yes: 'Yes', no: 'Cancel', again: 'Repeat', change_amount: 'Correct the amount', amount_only: 'Amount without a payee', unknown_payee: 'Payee not in contacts', spoken_pin: 'Secret spoken: erased', help: 'Help', unknown: 'Not understood, ask again' };
function inspect(r) {
  const secret = r.intent === 'spoken_pin';
  $('#i-heard').innerHTML = r.tokens.map((w, i) => `<span class="${secret ? '' : r.tags[i] ? 'tk-' + r.tags[i] : ''}">${esc(secret ? w.replace(/\d/g, '•') : w)}</span>`).join(' ');
  $('#i-intent').textContent = INT[r.intent];
  const p = r.payees; $('#i-payee').textContent = secret || !p.length ? (r.unknown ? r.unknown + ' (no match)' : draft.payee ? draft.payee.name : 'None') : p.map(x => x.c.name + (x.score < 1 ? ' (near match, will ask)' : '')).join(' or ');
  $('#i-amount').textContent = secret || !r.amount ? 'None' : inr(r.amount.value) + (r.amount.corrected ? ', after a spoken correction' : '');
}
function showRules(risks) { document.querySelectorAll('#i-rules li').forEach(li => { const r = (risks || []).find(x => x.id === li.dataset.r); li.className = r ? r.level : ''; }); }
function stage(n) { document.querySelectorAll('#i-stage li').forEach((li, i) => { li.classList.toggle('on', i <= n); li.classList.toggle('now', i === n); }); }

/* ---------- screens ---------- */
const R = {
  lang: () => `<div class="pad center lang"><div class="lw" aria-hidden="true">बोल</div><h3>${t('pickLang')}</h3>${['hi', 'mr', 'en'].map((l, i) => `<button class="big-opt ${s.lang === l ? 'sel' : ''}" data-a="lang" data-k="${l}"><b>${STR.langName[i]}</b><small>${STR.hello[i]}</small></button>`).join('')}<button class="btn" data-a="consent">${t('next')}</button></div>`,
  consent: () => `<div class="pad"><h3 class="h">${t('consentT')}</h3><p class="lead">${t('consentSay')}</p>
    ${sw('voice', s.consent.voice, t('cVoice'), t('cVoiceD'))}${sw('balance', s.consent.balance, t('cBal'), t('cBalD'))}${sw('bank2', s.consent.bank2, t('cBank'), t('cBankD'))}
    <p class="note">${t('cFoot')}</p><button class="btn" data-a="onboard">${t('next')}</button></div>`,
  home: () => {
    const v = E.balanceView(s), wk = v.bills.filter(b => !b.paid && !b.skip && b.inDays <= 7), sum = wk.reduce((a, b) => a + b.amount, 0);
    return `<header class="hometop"><span>${t('hello')}</span><button class="icon" data-a="go" data-k="settings" aria-label="${t('settings')}">${ic('gear')}</button></header>
    ${s.practice ? `<div class="prac">${t('practiceOn')}<button data-a="endpractice">${t('stopPractice')}</button></div>` : ''}
    <div class="pad"><button class="hero-bol" data-a="mic"><span class="q">${t('askPay')}</span><span class="d">${t('askPayD')}</span><span class="m">${ic('mic')}</span></button>
    <button class="hero-bal" data-a="askbal"><span class="q">${t('askBal')}</span><span class="d">${t('askBalD')}</span></button>
    ${s.consent.balance ? `<button class="week" data-a="go" data-k="bills"><span><small>${t('week')}</small><b>${wk.length ? t('weekBills', { n: wk.length, a: inr(sum) }) : t('weekNone')}</b></span><em>${t('weekCta')}</em></button>` : ''}
    <h4>${t('people')}</h4><div class="people">${D.contacts.map(c => `<button data-a="person" data-k="${c.id}">${av(c)}<span>${esc(nm(c))}</span></button>`).join('')}</div>
    <button class="row" data-a="go" data-k="shop">${ic('shop')}<span><b>${t('shop')}</b><small>${t('shopD')}</small></span></button></div>`;
  },
  scan: () => `${top(t('scanT'))}<div class="cam"><div class="frame"><i></i></div><div class="qrs">${D.qrs.map((c, i) => `<button class="qr q${i}" data-a="qr" data-k="${c.id}">${qr(c.id)}<span>${esc(nm(c))}</span></button>`).join('')}</div><p>${t('scanD')}</p></div>`,
  which: () => { const o = draft.options.map(byId); return `${top(draft.fuzzy ? t('didMean') : t('which', { n: esc(nm(o[0]).split(' ')[0]) }))}<div class="pad">${o.map(c => `<button class="pick" data-a="pick" data-k="${c.id}">${av(c, 1)}<span><b>${esc(nm(c))}</b><small>${esc(c.sub)}</small></span></button>`).join('')}<button class="btn ghost" data-a="cancel">${t('cancel')}</button></div>`; },
  who: () => `${top(t('who'))}<div class="pad">${view.msg ? `<p class="alert">${t('noOne', { n: esc(view.msg) })}</p>` : ''}<button class="btn" data-a="rescan">${ic('scan')} ${t('scan')}</button>${D.contacts.map(c => `<button class="pick sm" data-a="pick" data-k="${c.id}">${av(c)}<span><b>${esc(nm(c))}</b><small>${esc(c.sub)}</small></span></button>`).join('')}</div>`,
  amount: () => `${top(t('howMuch', { n: esc(nm(draft.payee)) }))}<div class="pad center">${av(draft.payee, 1)}<h3>${esc(nm(draft.payee))}</h3><p class="lead">${esc(draft.payee.sub)}</p><button class="btn" data-a="micamt">${ic('mic')} ${t('bol')}</button></div>`,
  read: () => {
    const c = draft.payee, a = draft.amount, ac = account(a);
    return `${top(t('youPay'), 'cancel')}<div class="pad read"><div class="rb">${av(c, 1)}<div class="rn">${esc(nm(c))}</div><div class="ru">${esc(c.sub)}</div>
      <div class="ra">${inr(a)}</div><div class="rw">${amtW(a)}</div></div>
      ${draft.risks.map(r => `<p class="flag ${r.level}">${ic('warn')}<span>${riskText(r)}</span></p>`).join('')}
      <p class="from"><span>${t('from')}</span><b>${esc(ac.name)} ••${ac.tail}</b></p>
      <div class="two"><button class="btn soft" data-a="replay">${ic('play')} ${t('replay')}</button><button class="btn soft" data-a="changeamt">${t('change')}</button></div>
      <button class="btn yes wait" id="yes" data-a="yes" disabled><span>${t('hearFirst')}</span></button>
      <div class="two"><button class="btn ghost" data-a="micyes">${ic('mic')} ${t('answer')}</button><button class="btn ghost" data-a="cancel">${t('cancel')}</button></div></div>`;
  },
  warn: () => `<div class="warn"><div class="wi">${ic('warn')}</div><h3>${t('warnT')}</h3><p class="wa">${inr(draft.amount)} <span>${esc(nm(draft.payee))}</span></p>${draft.risks.map(r => `<p class="wr">${riskText(r)}</p>`).join('')}
    <button class="btn" data-a="cancel">${t('dontSend')}</button><button class="btn hold" data-hold="accept"><i></i><span>${t('holdGo')}</span></button></div>`,
  approve: () => {
    const bio = E.canUseBiometric(draft.amount, s) && !draft.forcePin;
    return `${top(bio ? t('sBio').split(',')[0] : t('pinT'), 'cancel')}<div class="pad center ap"><p class="wa">${inr(draft.amount)} <span>${esc(nm(draft.payee))}</span></p>
    ${bio ? `<button class="finger" data-hold="bio"><i></i>${ic('finger')}</button><p class="lead">${t('bioBtn')}</p><button class="btn ghost" data-a="forcepin">${t('usePin')}</button>`
      : `<div class="dots" id="dots">${[0, 1, 2, 3].map(i => `<i class="${i < pin.length ? 'f' : ''}"></i>`).join('')}</div><p class="note" id="pinmsg">${s.biometric && draft.amount > E.BIO_LIMIT ? t('bioHigh') + ' ' : ''}${t('pinD')}</p>
      <div class="pad9">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, 'x'].map(k => k === '' ? '<span></span>' : `<button data-a="key" data-k="${k}" ${k === 'x' ? `aria-label="${t('back')}"` : ''}>${k === 'x' ? ic('del') : k}</button>`).join('')}</div>`}</div>`;
  },
  done: () => {
    const c = draft.payee, v = E.balanceView(s);
    return `<div class="done"><div class="rings" aria-hidden="true"><i></i><i></i><i></i></div>${c.merchant ? `<div class="sbox" aria-hidden="true"><div class="grill"></div><b>${inr(draft.amount)}</b><span></span></div>` : `<div class="tick">${ic('check')}</div>`}
      <h3>${s.practice ? t('practiceOn').split(/[।.]/)[0] : t('paid')}</h3><p class="wa">${inr(draft.amount)} <span>${esc(nm(c))}</span></p>
      ${s.consent.balance && !s.practice ? `<p class="left">${t('leftNow', { a: inr(v.safe) })}</p>` : ''}
      <button class="btn" data-a="finish">${t('done')}</button>${s.practice ? '' : `<button class="btn ghost" data-a="report" data-k="${draft.tx}">${t('report')}</button>`}</div>`;
  },
  low: () => `${top(t('lowT'), 'cancel')}<div class="pad center"><div class="wi soft">${ic('purse')}</div><h3>${t('lowT')}</h3><p class="lead">${draft.amount > 1e5 ? t('maxD') : t('lowD', { a: inr(draft.amount) })}</p><button class="btn" data-a="changeamt">${t('change')}</button><button class="btn ghost" data-a="cancel">${t('cancel')}</button></div>`,
  balgate: () => `${top(t('balance'))}<div class="pad center"><div class="wi soft">${ic('purse')}</div><p class="lead big">${t('balGate')}</p><button class="btn" data-a="allowbal">${t('allow')}</button><button class="btn ghost" data-a="home">${t('notNow')}</button></div>`,
  balance: () => {
    const v = E.balanceView(s), pct = v.total ? Math.round(v.safe / v.total * 100) : 0, af = view.afford;
    return `${top(t('balance'))}<div class="pad bal"><div class="tank ${v.short ? 'short' : ''}" style="--p:${Math.max(10, pct)}%"><div class="liq"><svg viewBox="0 0 800 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 20q50-18 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0V40H0z"/></svg></div>
      <div class="tt"><small>${v.short ? t('shortT') : t('safeT')}</small><b data-count="${v.short || v.safe}">${inr(v.short || v.safe)}</b><span>${t('estimate', { d: v.until })}</span>${v.short ? '' : `<span>${t('perDay', { a: inr(v.perDay) })}</span>`}</div></div>
    ${af ? (() => { const ok = af <= v.safe && !v.short, l = Math.abs(v.safe - v.short - af); return `<div class="afford ${ok ? 'ok' : 'no'}">${ic(ok ? 'check' : 'warn')}<p><b>${ok ? t('yesS') : t('noS')}, ${inr(af)}</b>${(ok ? t('affordYes', { w: inr(af), l: inr(l) }) : t('affordNo', { l: inr(l) })).replace(/^[^।.]*[।.]\s*/, '')}</p></div>`; })() : ''}
    <button class="btn soft" data-a="mic">${ic('mic')} ${t('tryAsk')}</button>
    <dl class="sum"><div><dt>${t('inBanks')}</dt><dd>${inr(v.total)}</dd></div>${v.accounts.map(a => `<div class="sub"><dt>${esc(a.name)} ••${a.tail}</dt><dd>${inr(a.bal)}</dd></div>`).join('')}<div><dt>${t('forBills')}</dt><dd>−${inr(v.billTotal)}</dd></div><div><dt>${t('cushion')}</dt><dd>−${inr(v.cushion)}</dd></div></dl>
    ${chart()}<button class="row" data-a="go" data-k="bills">${ic('book')}<span><b>${t('bills')}</b><small>${v.due.length} · ${inr(v.billTotal)}</small></span></button><button class="row" data-a="go" data-k="spend">${ic('purse')}<span><b>${t('spendT')}</b><small>${t('last14')}</small></span></button></div>`;
  },
  bills: () => {
    const v = E.balanceView(s);
    return `${top(t('bills'), 'balance')}<div class="pad">${v.bills.map(b => {
      const c = billerOf(b), open = view.why === b.id, mx = b.history ? Math.max(...b.history.map(h => h.amt)) : 1;
      return `<div class="bill ${b.paid || b.skip ? 'off' : ''}"><div class="bh">${av(c)}<span><b>${esc(nm(c))}</b><small>${b.paid ? t('paidTag') : whenIn(b.inDays)} · ${b.confidence === 'fixed' ? t('fixed') : t('varies', { a: inr(b.lo), b: inr(b.hi) })}</small></span><strong>${inr(b.amount)}</strong></div>
      ${open && b.history ? `<div class="why"><div class="bars">${b.history.map(h => `<i style="height:${h.amt / mx * 46}px"><em>${inr(h.amt)}</em></i>`).join('')}</div><p>${t('whyD', { d: b.every, i: Math.max(0, b.inDays) })}</p></div>` : ''}
      ${b.paid ? '' : `<div class="ba">${b.skip ? '' : `<button data-a="paybill" data-k="${b.id}">${t('payNow')}</button>`}<button data-a="skip" data-k="${b.id}">${b.skip ? t('unskip') : t('skip')}</button>${b.history ? `<button data-a="why" data-k="${b.id}" aria-expanded="${open}">${t('why')}</button>` : ''}</div>`}</div>`;
    }).join('')}
    <form class="addbill" id="addbill"><h4>${t('addBill')}</h4><label>${t('billName')}<input name="n" required maxlength="24"></label><div class="two"><label>${t('billAmt')}<input name="a" type="number" min="1" max="100000" required></label><label>${t('billIn')}<input name="d" type="number" min="0" max="30" required></label></div><button class="btn soft">${t('save')}</button></form></div>`;
  },
  spend: () => { const g = spendBy(), mx = g.rows[0] ? g.rows[0][1] : 1; return `${top(t('spendT'), 'balance')}<div class="pad"><p class="tot"><small>${t('last14')}</small><b>${inr(g.total)}</b></p>${g.rows.map(([c, a]) => `<div class="cat"><span>${t('c_' + c)}</span><b>${inr(a)}</b><i><u style="width:${a / mx * 100}%"></u></i></div>`).join('')}<button class="btn soft" data-a="go" data-k="book">${t('book')}</button></div>`; },
  book: () => `${top(t('book'))}<div class="pad">${s.txns.map(x => { const c = byId(x.to), d = Math.floor((Date.now() - x.at) / 864e5), rp = (s.reports || {})[x.at]; return `<div class="tx">${av(c)}<span><b>${esc(nm(c))}</b><small>${Date.now() - x.at < 36e5 ? t('justNow') : d < 1 ? t('today') : t('ago', { d })}${rp ? ' · ' + t('reportedTag') : ''}</small></span><strong>${inr(x.amt)}</strong>${rp ? '' : `<button data-a="report" data-k="${x.at}">${t('report')}</button>`}</div>`; }).join('')}</div>`,
  report: () => `${top(t('report'), 'go" data-k="book')}<div class="pad">${['payee', 'amount', 'fraud'].map(k => `<button class="big-opt" data-a="sendreport" data-k="${k}"><b>${t('r_' + k)}</b></button>`).join('')}</div>`,
  settings: () => `${top(t('settings'))}<div class="pad"><h4>${t('sLang')}</h4><div class="seg">${['hi', 'mr', 'en'].map((l, i) => `<button data-a="lang" data-k="${l}" aria-pressed="${s.lang === l}">${STR.langName[i]}</button>`).join('')}</div>
    ${sw('sound', s.sound, t('sSound'))}${sw('slow', s.slow, t('sSlow'))}${sw('biometric', s.biometric, t('sBio'))}
    <h4>${t('sPriv')}</h4>${sw('voice', s.consent.voice, t('cVoice'), t('cVoiceD'))}${sw('balance', s.consent.balance, t('cBal'), t('cBalD'))}${sw('bank2', s.consent.bank2, t('cBank'), t('cBankD'))}
    <h4>${t('sDemo')}</h4>${sw('night', s.night, t('sNight'))}${view.erase ? `<p class="alert">${t('sEraseQ')}</p><div class="two"><button class="btn red" data-a="erase2">${t('sErase')}</button><button class="btn ghost" data-a="noerase">${t('notNow')}</button></div>` : `<button class="btn redtext" data-a="erase">${t('sErase')}</button>`}</div>`,
  shop: () => { const l = s.learn, all = l.lang && l.pay && l.bal; return `${top(t('shopT'))}<div class="pad"><p class="lead">${all ? t('stAll') : t('shopSay')}</p>${[['lang', 'st1'], ['pay', 'st2'], ['bal', 'st3']].map(([k, q], i) => `<button class="step ${l[k] ? 'ok' : ''}" data-a="learn" data-k="${k}"><i>${l[k] ? ic('check') : i + 1}</i><b>${t(q)}</b><em>${t('stGo')}</em></button>`).join('')}<p class="alert">${t('shopNote')}</p></div>`; }
};
const riskText = r => t('w_' + r.id, { n: r.n, u: inr(r.usual || 0), x: r.x, m: r.min, o: inr(r.over || 0) });
function spendBy() { const g = {}; let total = 0; s.txns.filter(x => Date.now() - x.at < 14 * 864e5).forEach(x => { const c = byId(x.to).cat; g[c] = (g[c] || 0) + x.amt; total += x.amt; }); return { total, rows: Object.entries(g).sort((a, b) => b[1] - a[1]) }; }
function chart() {
  const f = E.forecast(s, view.afford), W = 330, H = 132, mx = Math.max(1, ...f.pts.map(p => p.bal)), mn = Math.min(0, ...f.pts.map(p => p.bal));
  const X = d => 6 + d / 30 * (W - 12), Y = b => 10 + (mx - b) / (mx - mn) * (H - 22);
  const line = f.pts.map((p, i) => (i ? `H${X(p.d).toFixed(1)}V` : `M${X(0)} `) + Y(p.bal).toFixed(1)).join('');
  view.f = { f, X, Y };
  return `<figure class="fc"><figcaption><b>${t('next30')}</b><span id="fcout">${t('lowest', { a: inr(f.low.bal), d: whenIn(f.low.d) })}</span></figcaption>
  <svg id="fc" viewBox="0 0 ${W} ${H + 16}" role="img" aria-label="${t('next30')}: ${t('lowest', { a: inr(f.low.bal), d: whenIn(f.low.d) })}"><path class="area" d="${line}V${Y(0)}H${X(0)}z"/><line class="zero" x1="6" x2="${W - 6}" y1="${Y(0)}" y2="${Y(0)}"/><path class="ln" pathLength="1" d="${line}"/>
  ${f.pts.filter(p => p.ev.length).map(p => `<circle class="${p.ev[0].t}" cx="${X(p.d)}" cy="${Y(p.bal)}" r="4.5"/>`).join('')}<line id="fcx" y1="4" y2="${H - 8}" x1="-9" x2="-9"/><text x="6" y="${H + 12}">${t('today')}</text><text x="${W - 6}" y="${H + 12}" text-anchor="end">${t('inD', { d: 30 })}</text></svg></figure>`;
}
document.addEventListener('pointermove', e => {
  const g = e.target.closest && e.target.closest('#fc'); if (!g || !view.f) return;
  const b = g.getBoundingClientRect(), d = Math.max(0, Math.min(30, Math.round(((e.clientX - b.left) / b.width * 330 - 6) / 318 * 30))), p = view.f.f.pts[d], ev = p.ev[0];
  $('#fcx').setAttribute('x1', view.f.X(d)); $('#fcx').setAttribute('x2', view.f.X(d));
  $('#fcout').textContent = `${whenIn(d)}: ${inr(p.bal)}${ev ? ' · ' + (ev.t === 'bill' ? nm(billerOf(ev.b)) : t('income')) : ''}`;
});

/* ---------- moving between screens ---------- */
function paint() { screenEl.innerHTML = R[scr](); }
function go(name, quiet) {
  timers.forEach(clearTimeout); timers = []; closeListen(); if (!quiet) hush();
  if (name === 'balance' || name === 'bills') if (!s.consent.balance) { view.after = name; name = 'balgate'; }
  if (name === 'read') {
    const a = draft.amount; if (!s.practice && (a > 1e5 || !account(a)) || a > 1e5) name = 'low';
    else { draft.risks = E.checkRisk({ payee: draft.payee, amount: a, lure: draft.lure, now: Date.now(), hour: s.night ? 1 : new Date().getHours() }, s).filter(r => !s.practice || r.level === 'high'); if (!account(a)) draft.nofund = true; draft.accepted = false; draft.forcePin = false; showRules(draft.risks); }
  }
  if (name === 'approve') { pin = ''; tries = 3; }
  if (name === 'home') { draft = {}; showRules(); }
  scr = name; screenEl.dataset.s = name; paint(); screenEl.scrollTop = 0;
  screenEl.classList.remove('in'); void screenEl.offsetWidth; screenEl.classList.add('in');
  navEl.hidden = /^(lang|consent|read|warn|approve|done|low)$/.test(name);
  navEl.querySelectorAll('button').forEach(b => { b.toggleAttribute('aria-current', b.dataset.k === name); const l = b.querySelector('span'); if (l) l.textContent = t(b.dataset.t); });
  if (enter[name]) enter[name]();
}
function readOut() {
  const b = $('#yes'); say(t(draft.payee.biller ? 'readSayBill' : 'readSay', { n: nm(draft.payee), w: amtW(draft.amount) }), () => { const y = $('#yes'); if (y && scr === 'read') { y.disabled = false; y.classList.remove('wait'); y.querySelector('span').textContent = t('yes'); } });
  return b;
}
const enter = {
  consent: () => say(t('consentSay')),
  read: () => { stage(2); $('#i-intent').textContent = INT.pay; $('#i-payee').textContent = draft.payee.name; $('#i-amount').textContent = inr(draft.amount); readOut(); },
  low: () => { stage(1); say(t('lowT')); },
  which: () => say(draft.fuzzy ? t('didMean') : t('which', { n: nm(byId(draft.options[0])).split(' ')[0] })),
  who: () => say(view.msg ? t('noOne', { n: view.msg }) : t('who')),
  warn: () => { stage(2); beep(300, 0, .25); beep(240, .22, .3); say(t('warnT') + '. ' + draft.risks.filter(r => r.level === 'high').map(riskText).slice(0, 2).join(' ')); },
  approve: () => { stage(3); },
  done: () => { stage(4); const c = draft.payee, w = amtW(draft.amount); beep(660); beep(880, .12); beep(1180, .24, .3); later(() => say(c.merchant ? t('soundbox', { w }) : c.biller ? t('billSay', { n: nm(c), w }) : t('sentSay', { n: nm(c), w })), 450); },
  balgate: () => say(t('balGate')),
  balance: () => {
    const v = E.balanceView(s), af = view.afford; s.learn.bal = true; save(); countUp();
    if (af) { const ok = af <= v.safe && !v.short, l = Math.abs(v.safe - v.short - af); say(ok ? t('affordYes', { w: amtW(af), l: amtW(l) }) : t('affordNo', { l: amtW(l) })); }
    else say(v.short ? t('shortSay', { w: amtW(v.short) }) : t('safeSay', { w: amtW(v.safe), b: amtW(v.billTotal) }));
  },
  bills: () => { const v = E.balanceView(s); say(t('billsSay', { n: s.lang === 'en' ? v.due.length : E.words(v.due.length, s.lang), w: amtW(v.billTotal) })); },
  spend: () => { const g = spendBy(); if (g.rows.length) say(t('spendSay', { w: amtW(g.total), c: t('c_' + g.rows[0][0]) })); },
  shop: () => say(s.learn.lang && s.learn.pay && s.learn.bal ? t('stAll') : t('shopSay'))
};
function countUp() {
  const e = $('[data-count]'); if (!e || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const to = +e.dataset.count, t0 = performance.now(), end = e.textContent;
  const f = n => { if (!e.isConnected) return; const k = Math.min(1, (n - t0) / 1100), q = 1 - Math.pow(1 - k, 4); e.textContent = k < 1 ? inr(Math.round(to * q)) : end; if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f);
}

/* ---------- actions ---------- */
function setToggle(k) {
  if (k in s.consent) { s.consent[k] = !s.consent[k]; if (k === 'bank2') s.accounts[1].on = s.consent.bank2; }
  else s[k] = !s[k];
  save(); const y = screenEl.scrollTop; paint(); screenEl.scrollTop = y;
}
const act = {
  home: () => go('home'), balance: () => { view.afford = null; go('balance'); }, go: k => { if (k === 'balance') view.afford = null; view.erase = false; go(k); },
  lang: k => { s.lang = k; s.learn.lang = true; save(); go(scr); say(t('hello')); }, consent: () => go('consent'), onboard: () => { s.onboarded = true; save(); go('home'); say(t('helpSay')); },
  toggle: setToggle, mic: () => listen('any'), micamt: () => listen('amount'), micyes: () => listen('confirm'), unlisten: () => { closeListen(); hush(); }, remic: startMic,
  phrase: (k, b) => play(b.dataset.p), askbal: () => { view.afford = null; go('balance'); }, allowbal: () => { s.consent.balance = true; save(); go(view.after || 'balance'); },
  person: k => { draft = { payee: byId(k) }; next(); }, pick: k => choose(byId(k)), rescan: () => { const a = draft.amount, l = draft.lure; go('scan'); draft = { amount: a, lure: l }; },
  qr: (k, b) => { const a = draft.amount, l = draft.lure; b.classList.add('hit'); $('.cam').classList.add('lock'); beep(990, 0, .1); beep(1320, .1, .14); later(() => { draft = { amount: a, lure: l }; choose(byId(k)); }, 850); },
  replay: readOut, yes: confirmYes, cancel: cancelPay, changeamt: () => { const p = draft; go('amount'); draft = p; listen('amount', t('howMuch', { n: nm(p.payee) })); },
  forcepin: () => { draft.forcePin = true; go('approve'); },
  key: k => {
    if (k === 'x') pin = pin.slice(0, -1); else if (pin.length < 4) { pin += k; beep(520, 0, .06); }
    $('#dots').querySelectorAll('i').forEach((i, n) => i.classList.toggle('f', n < pin.length));
    if (pin.length === 4) later(() => {
      if (pin === '1234') return payDone();
      pin = ''; tries--; beep(200, 0, .3);
      if (!tries) { draft = {}; go('home'); stage(-1); return say(t('pinLock')); }
      $('#dots').classList.add('shake'); $('#dots').querySelectorAll('i').forEach(i => i.classList.remove('f')); $('#pinmsg').textContent = t('pinBad', { n: tries }); later(() => $('#dots') && $('#dots').classList.remove('shake'), 500);
    }, 260);
  },
  finish: () => { const p = s.practice; go(p ? 'shop' : 'home'); if (p) { s.practice = false; save(); } stage(-1); },
  report: k => { view.rep = k; go('report'); },
  sendreport: k => { (s.reports = s.reports || {})[view.rep] = k; save(); go('book'); say(t('reported')); document.dispatchEvent(new CustomEvent('bb:complaint')); },
  paybill: k => { draft = {}; choose(billerOf(s.bills.find(b => b.id === k))); },
  skip: k => { const b = s.bills.find(b => b.id === k); b.skip = !b.skip; save(); const y = screenEl.scrollTop; paint(); screenEl.scrollTop = y; },
  why: k => { view.why = view.why === k ? null : k; const y = screenEl.scrollTop; paint(); screenEl.scrollTop = y; },
  erase: () => { view.erase = true; const y = screenEl.scrollTop; paint(); screenEl.scrollTop = y + 200; }, noerase: () => { view.erase = false; paint(); }, erase2: () => reset(),
  endpractice: () => { s.practice = false; save(); go('home'); },
  learn: k => { if (k === 'lang') { go('settings'); } else if (k === 'pay') { s.practice = true; save(); draft = { payee: byId('sharma'), amount: 1 }; go('read'); } else act.askbal(); }
};
function reset() { store.del(); const l = s.lang; s = D.fresh(Date.now()); s.lang = l; s.learn = {}; draft = {}; view = {}; go('lang'); showRules(); stage(-1); }
$('#phone').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) act[b.dataset.a](b.dataset.k, b); });
$('#phone').addEventListener('submit', e => {
  e.preventDefault(); const f = new FormData(e.target);
  if (e.target.id === 'ltype') { const q = String(f.get('q')).trim(); if (q) { heard(q); stopMic(); hush(); handle(q, L ? L.expect : 'any'); } }
  if (e.target.id === 'addbill') { const n = String(f.get('n')).trim(); if (!n) return; s.bills.push({ id: 'm' + Date.now(), manual: true, name: n, amount: Math.round(+f.get('a')), inDays: Math.round(+f.get('d')) }); save(); go('bills'); }
});
// Press and hold: pointer or keyboard
let hold = null;
const startHold = b => { if (hold) return; b.classList.add('holding'); hold = { b, id: setTimeout(() => { const k = b.dataset.hold; endHold(); if (k === 'accept') { draft.accepted = true; go('approve'); } else payDone(); }, b.dataset.hold === 'bio' ? 900 : 1600) }; };
const endHold = () => { if (hold) { clearTimeout(hold.id); hold.b.classList.remove('holding'); hold = null; } };
$('#phone').addEventListener('pointerdown', e => { const b = e.target.closest('[data-hold]'); if (b) { e.preventDefault(); startHold(b); } });
['pointerup', 'pointercancel'].forEach(x => document.addEventListener(x, endHold));
$('#phone').addEventListener('contextmenu', e => e.target.closest('[data-hold]') && e.preventDefault());
$('#phone').addEventListener('keydown', e => { const b = e.target.closest('[data-hold]'); if (b && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); startHold(b); } if (scr === 'approve' && !L && /^\d$/.test(e.key) && $('#dots')) act.key(e.key); if (e.key === 'Escape' && L) act.unlisten(); });
$('#phone').addEventListener('keyup', endHold);

/* ---------- scenario buttons outside the phone ---------- */
function ready() { s.onboarded = true; s.consent = { voice: true, balance: true, bank2: true }; s.accounts[1].on = true; s.practice = false; s.night = false; s.biometric = false; save(); go('home', true); stage(-1); $('#i-heard').innerHTML = '<em>Listening for a phrase</em>'; ['intent', 'payee', 'amount'].forEach(x => { $('#i-' + x).textContent = '–'; }); }
const say3 = (hi, mr, en) => ({ hi, mr, en })[s.lang];
const SC = {
  ramesh: () => play(window.PHRASES.any[s.lang][0]),
  scan: () => { go('scan'); $('#i-heard').innerHTML = '<em>QR scanned, nothing spoken yet</em>'; later(() => $('.q0').click(), 900); },
  scam: () => { go('scan'); $('#i-heard').innerHTML = '<em>QR scanned, amount filled in by the QR</em>'; later(() => { draft.amount = 5000; $('.q3').click(); }, 900); },
  ten: () => play(say3('सुनीता को नौ सौ रुपये भेजो', 'सुनीताला नऊशे रुपये पाठव', 'Pay Sunita nine hundred rupees')),
  balance: () => play(window.PHRASES.any[s.lang][1]),
  afford: () => play(say3('क्या मैं बारह हज़ार ख़र्च कर सकता हूँ?', 'मी बारा हजार खर्च करू शकतो का?', 'Can I spend twelve thousand?')),
  pin: () => play(say3('मेरा पिन 1234 है', 'माझा पिन 1234 आहे', 'My PIN is 1234')),
  bill: () => play(window.PHRASES.any[s.lang][4]),
  fix: () => play(say3('मम्मी को पाँच सौ नहीं छह सौ रुपये', 'आईला पाचशे नाही सहाशे रुपये', 'Pay Mummy five hundred, no, six hundred rupees')),
  finger: () => { s.biometric = true; save(); play(say3('आशा मेडिकल को तीन सौ रुपये', 'आशा मेडिकलला तीनशे रुपये', 'Three hundred rupees to Asha Medical')); },
  night: () => { s.night = true; save(); play(say3('मम्मी को दो हज़ार रुपये भेजो', 'आईला दोन हजार रुपये पाठव', 'Pay Mummy two thousand rupees')); },
  twice: () => { s.txns.unshift({ to: 'sharma', amt: 240, at: Date.now() - 2 * 6e4 }); save(); play(say3('शर्मा किराना को दो सौ चालीस रुपये', 'शर्मा किराणाला दोनशे चाळीस रुपये', 'Two hundred and forty rupees to Sharma Kirana')); },
  teach: () => go('shop')
};
window.BolApp = { run(k) { ready(); SC[k](); }, reset, lang(l) { s.lang = l; save(); go(scr); }, get state() { return s; }, get screen() { return scr; } };
go(scr, true);
})();
