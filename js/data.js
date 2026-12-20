/* Hardcoded demo data. People, balances and bills are invented. */
(function (root) {
'use strict';
const DAY = 864e5;
const contacts = [
 { id: 'sharma', name: 'Sharma Kirana', hi: 'शर्मा किराना', mr: 'शर्मा किराणा', sub: 'sharmakirana@demo', usual: 260, merchant: true, cat: 'kirana', alias: ['sharma kirana', 'sharma ji', 'sharma', 'kirana', 'शर्मा किराना', 'शर्मा किराणा', 'शर्मा जी', 'शर्मा', 'किराना', 'किराणा'] },
 { id: 'ramesh1', name: 'Ramesh Patil', hi: 'रमेश पाटिल', mr: 'रमेश पाटील', sub: '98•••• 4410', usual: 500, cat: 'people', alias: ['ramesh', 'ramesh patil', 'रमेश', 'रमेश पाटिल', 'रमेश पाटील'] },
 { id: 'ramesh2', name: 'Ramesh Auto', hi: 'रमेश ऑटो', mr: 'रमेश ऑटो', sub: 'ramesh.auto@demo', usual: 80, merchant: true, cat: 'travel', alias: ['ramesh', 'ramesh auto', 'auto wale', 'auto', 'रमेश', 'रमेश ऑटो', 'ऑटो वाले', 'ऑटो'] },
 { id: 'mummy', name: 'Mummy', hi: 'मम्मी', mr: 'आई', sub: '97•••• 2087', usual: 2000, cat: 'people', alias: ['mummy', 'maa', 'mom', 'aai', 'मम्मी', 'माँ', 'आई'] },
 { id: 'medical', name: 'Asha Medical', hi: 'आशा मेडिकल', mr: 'आशा मेडिकल', sub: 'ashamedical@demo', usual: 340, merchant: true, cat: 'health', alias: ['asha medical', 'medical', 'asha', 'आशा मेडिकल', 'मेडिकल', 'आशा'] },
 { id: 'sunita', name: 'Sunita Vegetables', hi: 'सुनीता सब्ज़ी', mr: 'सुनीता भाजी', sub: 'sunita.sabzi@demo', usual: 90, merchant: true, cat: 'kirana', alias: ['sunita vegetables', 'sunita', 'sabzi wali', 'sabzi', 'सुनीता सब्ज़ी', 'सुनीता', 'सब्ज़ी वाली', 'सब्ज़ी', 'भाजीवाली'] }
];
const billers = [
 { id: 'b_power', bill: 'power', name: 'Electricity bill', hi: 'बिजली का बिल', mr: 'वीज बिल', sub: 'Consumer 1700••21', biller: true, cat: 'bills', alias: ['bijli', 'electricity', 'electricity bill', 'light bill', 'बिजली', 'बिजली का बिल', 'वीज', 'वीज बिल', 'लाइट बिल'] },
 { id: 'b_mobile', bill: 'mobile', name: 'Mobile recharge', hi: 'मोबाइल रिचार्ज', mr: 'मोबाइल रिचार्ज', sub: '98•••• 7712', biller: true, cat: 'bills', alias: ['recharge', 'mobile recharge', 'रिचार्ज', 'मोबाइल रिचार्ज'] },
 { id: 'b_gas', bill: 'gas', name: 'Gas cylinder', hi: 'गैस सिलेंडर', mr: 'गॅस सिलेंडर', sub: 'Refill booking', biller: true, cat: 'bills', alias: ['gas', 'gas cylinder', 'cylinder', 'गैस', 'गैस सिलेंडर', 'गॅस', 'गॅस सिलेंडर', 'सिलेंडर'] },
 { id: 'b_school', bill: 'school', name: 'School fees', hi: 'स्कूल की फ़ीस', mr: 'शाळेची फी', sub: 'Monthly fee', biller: true, cat: 'bills', alias: ['school', 'school fees', 'स्कूल', 'स्कूल की फ़ीस', 'फ़ीस', 'शाळेची फी', 'फी'] },
 { id: 'b_loan', bill: 'loan', name: 'Bike loan EMI', hi: 'बाइक की किस्त', mr: 'बाईकचा हप्ता', sub: 'Monthly EMI', biller: true, cat: 'bills', alias: ['bike loan', 'loan', 'emi', 'बाइक की किस्त', 'किस्त', 'हप्ता', 'बाईकचा हप्ता'] }
];
const strangers = [
 { id: 'chai', name: 'Ganesh Tea Stall', hi: 'गणेश टी स्टॉल', mr: 'गणेश टी स्टॉल', sub: 'ganeshtea@demo', merchant: true, cat: 'kirana', alias: ['ganesh', 'chai', 'गणेश', 'चाय', 'चहा'] },
 { id: 'kbc', name: 'KBC Refund Dept', hi: 'केबीसी रिफंड विभाग', mr: 'केबीसी रिफंड विभाग', sub: 'kbc.refund77@demo', reported: 214, lure: true, cat: 'people', alias: ['kbc', 'केबीसी'] }
];
const H = (...a) => a.map(([ago, amt]) => ({ ago, amt }));
function fresh(now) {
  return {
    v: 1, lang: 'hi', onboarded: false, slow: false, sound: true, biometric: false, practice: false, night: false,
    consent: { voice: false, balance: false, bank2: false },
    accounts: [{ id: 'a1', name: 'State Bank of India', tail: '4821', bal: 12480, on: true }, { id: 'a2', name: 'Bank of Maharashtra', tail: '0937', bal: 5960, on: false }],
    incomeIn: 17, incomeAmt: 14000, dailySpend: 180,
    bills: [
      { id: 'power', history: H([118, 1120], [87, 1310], [57, 1180], [26, 1245]) },
      { id: 'mobile', history: H([106, 299], [78, 299], [50, 299], [22, 299]) },
      { id: 'gas', history: H([111, 905], [81, 905], [51, 912], [21, 903]) },
      { id: 'school', history: H([109, 2500], [79, 2500], [48, 2500], [18, 2500]) },
      { id: 'loan', history: H([107, 3200], [77, 3200], [46, 3200], [16, 3200]) }
    ],
    txns: [
      { to: 'sunita', amt: 85, at: now - .3 * DAY }, { to: 'sharma', amt: 240, at: now - 1.1 * DAY }, { to: 'ramesh2', amt: 70, at: now - 1.4 * DAY },
      { to: 'medical', amt: 310, at: now - 3 * DAY }, { to: 'sharma', amt: 290, at: now - 4.2 * DAY }, { to: 'mummy', amt: 2000, at: now - 6 * DAY },
      { to: 'ramesh2', amt: 90, at: now - 8 * DAY }, { to: 'sunita', amt: 95, at: now - 9 * DAY }, { to: 'ramesh1', amt: 500, at: now - 12 * DAY }, { to: 'sharma', amt: 250, at: now - 13 * DAY }
    ]
  };
}
const D = { contacts, billers, strangers, qrs: [contacts[0], contacts[4], strangers[0], strangers[1]], fresh };
if (typeof module !== 'undefined' && module.exports) module.exports = D; else root.Demo = D;
})(typeof window !== 'undefined' ? window : globalThis);
