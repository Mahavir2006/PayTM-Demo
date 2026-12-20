// node test.js : checks the rule engine without a browser
const E = require('./js/engine.js'), D = require('./js/data.js');
let bad = 0, n = 0;
const eq = (a, b, m) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { bad++; if (bad < 25) console.log('FAIL', m, '| got', a, '| want', b); } };
const amt = t => (E.parseAmount(E.tokenize(t)) || {}).value;

E.GATE.forEach(g => eq(amt(g.text), g.want, g.text));
// Round trip: every amount up to 20,000 spoken in words must parse back to itself
for (const [l, cur] of [['hi', 'रुपये'], ['mr', 'रुपये'], ['en', 'rupees']]) for (let i = 1; i <= 20000; i++) eq(amt(E.words(i, l) + ' ' + cur), i, l + ' ' + E.words(i, l));

const contacts = D.contacts.concat(D.billers);
const it = (t, intent, a, ids, c) => { const r = E.understand(t, { contacts, ...c }); eq([r.intent, r.amount ? r.amount.value : null, r.payees.map(p => p.c.id)], [intent, a, ids], t); };
it('रमेश को पाँच सौ रुपये भेजो', 'pay', 500, ['ramesh1', 'ramesh2']);
it('ramesh patil ko 500 bhejo', 'pay', 500, ['ramesh1']);
it('Pay Sharma Kirana two hundred and forty rupees', 'pay', 240, ['sharma']);
it('रमेशला पाचशे रुपये पाठव', 'pay', 500, ['ramesh1', 'ramesh2']);
it('आईला दोन हजार रुपये पाठव', 'pay', 2000, ['mummy']);
it('मम्मी को पैसे भेजो', 'pay', null, ['mummy']);
it('kitna bacha sakte hain?', 'balance', null, []);
it('कितना बचा सकते हैं?', 'balance', null, []);
it('किती खर्च करू शकतो?', 'balance', null, []);
it('How much can I spend?', 'balance', null, []);
it('Can I spend 2000?', 'afford', 2000, []);
it('क्या मैं दो हज़ार खर्च कर सकता हूँ?', 'afford', 2000, []);
it('मी दोन हजार खर्च करू शकतो का?', 'afford', 2000, []);
it('bijli ka bill bharo', 'pay', null, ['b_power']);
it('बिजली का बिल भरो', 'pay', null, ['b_power']);
it('वीज बिल भर', 'pay', null, ['b_power']);
it('बिल दिखाओ', 'bills', null, []);
it('show my bills', 'bills', null, []);
it('Where did my money go?', 'summary', null, []);
it('पैसा कहाँ खर्च हुआ?', 'summary', null, []);
it('पैसे कुठे खर्च झाले?', 'summary', null, []);
it('Suresh ko 500 rupaye bhejo', 'unknown_payee', 500, []);
it('सुरेशला 500 रुपये पाठव', 'unknown_payee', 500, []);
it('mera pin 1234 hai', 'spoken_pin', 1234, []);
it('haan sahi hai', 'yes', null, [], { expect: 'confirm' });
it('sahi nahi hai', 'no', null, [], { expect: 'confirm' });
it('नहीं', 'no', null, [], { expect: 'confirm' });
it('नहीं छह सौ', 'change_amount', 600, [], { expect: 'confirm' });
it('मराठी में बोलो', 'language', null, []);
it('500', 'pay', 500, [], { expect: 'amount' });
it('पाँच सौ रुपये दे दो', 'amount_only', 500, []);
it('rakesh ko 300 bhejo', 'pay', 300, ['ramesh1', 'ramesh2']);
eq(E.understand('rakesh ko 300 bhejo', { contacts }).payees[0].score < 1, true, 'near miss must be flagged, not assumed');

const s = D.fresh(Date.now()); s.accounts[1].on = true; s.consent.balance = true;
const v = E.balanceView(s);
eq(v.total - v.billTotal - v.cushion, v.safe, 'safe adds up');
const risk = (p, a, o) => E.checkRisk({ payee: p, amount: a, now: Date.now(), hour: 12, ...o }, s).map(r => r.id);
const by = id => [...contacts, ...D.strangers].find(c => c.id === id);
eq(risk(by('sharma'), 240), [], 'normal payment is quiet');
eq(risk(by('sharma'), 2400), ['unusual'], 'unusual');
eq(risk(by('kbc'), 5000), ['reported', 'lure', 'newbig'], 'scam QR');
eq(risk(by('mummy'), 2000, { hour: 1 }), ['late'], 'late night');
eq(risk(by('chai'), 20), ['new'], 'new payee');
eq(risk(by('mummy'), 12000), ['unusual', 'bills'], 'eats bill money');
s.txns.unshift({ to: 'sharma', amt: 240, at: Date.now() - 2 * 6e4 }); eq(risk(by('sharma'), 240), ['duplicate'], 'duplicate');
eq([E.canUseBiometric(10000, { biometric: true }), E.canUseBiometric(10001, { biometric: true }), E.canUseBiometric(5, {})], [true, false, false], 'biometric limit');
const pd = (complaints, week5) => E.pilotDecision({ complaints, controlComplaints: 4, week5 });
eq([pd(5, 40), pd(1, 19), pd(1, 25), pd(4, 30)], ['halt', 'kill', 'iterate', 'go'], 'pilot rule');

console.log('safe', v.safe, '= total', v.total, '- bills', v.billTotal, '- cushion', v.cushion, '|', v.due.map(b => [b.id, b.inDays + 'd', b.amount].join(' ')).join(', '), '| low', E.forecast(s).low);
[0, .3, .6, 1].forEach(l => { const g = E.runGate(l); console.log('gate noise', l, (g.rate * 100).toFixed(1) + '%', 'asked again', g.ask, 'wrong', g.wrong); });
console.log(bad ? bad + ' of ' + n + ' failed' : 'all ' + n + ' checks passed');
process.exit(bad ? 1 : 0);
