// node test-saakshi.js : checks the hold and witness rules
const K = require('./js/saakshi-core.js'); let n = 0, bad = 0;
const eq = (a, b, m) => { n++; if (a !== b) { bad++; console.log('FAIL', m, a, 'want', b); } };
const P = { amount: 48000, known: false }, run = (evs, on, p) => evs.reduce((s, e) => K.next(s, e, p || P), K.start(on)).at;
eq(K.shouldHold({ amount: 10000 }), true, 'at the limit'); eq(K.shouldHold({ amount: 9999 }), false, 'below');
eq(K.shouldHold({ amount: 48000, known: true }), false, 'known payee'); eq(K.shouldHold({ amount: 48000, merchant: true }), false, 'shops exempt');
eq(run(['pay']), 'held', 'held'); eq(run(['pay'], false), 'sent', 'without Saakshi'); eq(run(['pay'], true, { amount: 500 }), 'sent', 'small');
eq(run(['pay', 'shop', 'arrive', 'yes', 'yes']), 'stop', 'scam'); eq(run(['pay', 'shop', 'arrive', 'no', 'yes']), 'stop', 'one yes is enough');
eq(run(['pay', 'family', 'no', 'no']), 'clear', 'family route'); eq(run(['pay', 'shop', 'arrive', 'yes', 'yes', 'cancel']), 'cancelled', 'cancel');
eq(run(['pay', 'pin']), 'held', 'PIN cannot skip the witness'); eq(run(['pay', 'hour', 'pin']), 'held', 'waiting alone is not enough');
eq(run(['pay', 'shop', 'arrive', 'no', 'no', 'pin']), 'clear', 'PIN cannot skip the hour');
eq(run(['pay', 'shop', 'arrive', 'no', 'no', 'hour', 'pin']), 'sent', 'customer keeps the final say'); eq(run(['pay', 'shop', 'arrive', 'yes', 'yes', 'hour', 'pin']), 'sent', 'even against advice');
// Nobody but the customer's own PIN can ever release money: try every event sequence up to length 7 without a PIN
const ev = ['pay', 'shop', 'family', 'arrive', 'yes', 'no', 'hour', 'cancel']; let seen = new Set(), q = [K.start(true)];
while (q.length) { const s = q.pop(), k = JSON.stringify(s); if (seen.has(k)) continue; seen.add(k); eq(s.at === 'sent', false, 'released without PIN ' + k); ev.forEach(e => q.push(K.next(s, e, P))); }
for (const k in K.T) eq(K.T[k].length === 3 && K.T[k].every(Boolean), true, 'strings ' + k);
['call', 'held', 'walk', 'ask', 'stop', 'clear', 'cancelled', 'sent'].forEach(at => ['hi', 'mr', 'en'].forEach(lang => eq(/undefined/.test(K.view({ ...K.start(), at, via: 'shop' }, { lang, amount: '₹1' })), false, at)));
// The figures used on the page
const day = 647e7 / 243; console.log('per day', day / 1e7, 'crore | per hour', day / 24 / 1e5, 'lakh | per complaint', 647e7 / 21900 / 1e5, 'lakh | per second', day / 86400);
console.log(bad ? bad + ' failed' : 'all ' + n + ' checks passed', '|', seen.size, 'states explored'); process.exit(bad ? 1 : 0);
