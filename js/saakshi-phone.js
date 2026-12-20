/* phone.html only: puts Saakshi between the app's warning screen and the PIN, without editing app.js.
   When someone holds "continue anyway" on a payment Saakshi would hold, the witness screens take over. */
(function () {
'use strict';
const K = window.Saakshi, A = window.BolApp, $ = q => document.querySelector(q), ph = $('#phone'), layer = $('#witness');
let s = null, amount = '', pass = false;
const payment = () => {
  const w = $('#screen .warn .wa'); if (!w) return null;
  const name = w.querySelector('span').textContent, amt = w.firstChild.textContent.trim();
  const c = window.Demo.contacts.concat(window.Demo.billers, window.Demo.strangers).find(x => [x.name, x.hi, x.mr].includes(name)) || {};
  return { text: amt, amount: +amt.replace(/[^\d.]/g, ''), known: !!c.usual || !!c.biller, merchant: !!c.merchant };
};
function draw(talk) {
  layer.innerHTML = K.view(s, { lang: A.state.lang, amount, box: true });
  if (talk) K.speak(K.spoken(s, A.state.lang), A.state.lang, { mute: !A.state.sound, rate: A.state.slow ? .72 : .95 });
}
const close = () => { layer.hidden = true; layer.innerHTML = ''; s = null; K.speak(''); };
function intercept(e) {
  const b = e.target.closest && e.target.closest('[data-hold=accept]');
  if (!b || pass || (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ')) return;
  const p = payment(); if (!p || !K.shouldHold(p)) return;       // smaller warnings behave as before
  e.preventDefault(); e.stopPropagation();
  amount = p.text; s = K.next(K.start(true), 'pay', p); layer.hidden = false; draw(true);
  const f = layer.querySelector('button'); f && f.focus({ preventScroll: true });
}
ph.addEventListener('pointerdown', intercept, true); ph.addEventListener('keydown', intercept, true);
// While we hand over to the app's own PIN screen, a stray tap must not cancel the hold
window.addEventListener('pointerup', e => { if (pass) e.stopImmediatePropagation(); }, true);
layer.addEventListener('click', e => {
  const b = e.target.closest('[data-s]'); if (!b || pass) return; const ev = b.dataset.s;
  if (ev === 'reset') return close();
  if (ev === 'pin') {
    if (s.mins) return; pass = true; b.textContent = '…';
    $('#screen [data-hold=accept]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
    const t0 = Date.now(), wait = setInterval(() => { if (A.screen === 'approve' || Date.now() - t0 > 4000) { clearInterval(wait); pass = false; close(); } }, 60); return;
  }
  s = K.next(s, ev);
  if (s.at === 'cancelled') { const sound = A.state.sound; A.state.sound = false; $('#screen [data-a=cancel]').click(); A.state.sound = sound; }
  draw(ev !== 'hour');
});
$('#restart').addEventListener('click', () => { close(); A.reset(); });
$('#scam').addEventListener('click', () => {
  close(); A.run('balance');      // run() switches the permissions on and clears any open payment
  $('#nav [data-k=scan]').click(); $('#screen .q3').click();
  const t0 = Date.now(), w = setInterval(() => {            // once the app asks "how much?", answer it
    const f = $('#ltype'); if (A.screen === 'amount' && f) { clearInterval(w); f.elements.q.value = '12000'; f.requestSubmit(); } else if (Date.now() - t0 > 5000) clearInterval(w);
  }, 120);
});
})();
