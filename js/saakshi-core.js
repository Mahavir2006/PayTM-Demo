/* Saakshi: when a payment is held, who witnesses it, and what each side may do.
   Pure rules first (tested in Node), then the phone views shared by saakshi.html and phone.html. */
(function (root) {
'use strict';

/* ---------- rules ---------- */
const HOLD_FROM = 10000, HOLD_MIN = 60;      // both follow RBI's April 2026 proposal
// Held only if it is large AND goes to a person this customer has never paid. Shops are exempt.
const shouldHold = p => p.amount >= HOLD_FROM && !p.known && !p.merchant;
const verdict = answers => answers.some(Boolean) ? 'stop' : 'clear';
const start = on => ({ at: 'call', on: on !== false, via: null, ans: [], mins: HOLD_MIN });
const CAN_CANCEL = ['held', 'walk', 'ask', 'stop', 'clear'];
function next(s, e, payment) {
  const go = x => ({ ...s, ...x });
  if (e === 'reset') return start(s.on);
  if (e === 'cancel') return CAN_CANCEL.includes(s.at) ? go({ at: 'cancelled' }) : s;
  switch (s.at) {
    case 'call': return e === 'pay' ? go({ at: s.on && shouldHold(payment) ? 'held' : 'sent' }) : s;
    case 'held': return e === 'shop' ? go({ at: 'walk', via: 'shop' }) : e === 'family' ? go({ at: 'ask', via: 'family' }) : s;
    case 'walk': return e === 'arrive' ? go({ at: 'ask' }) : s;
    case 'ask': {
      if (e !== 'yes' && e !== 'no') return s;
      const ans = s.ans.concat(e === 'yes');
      return go({ ans, at: ans.length < 2 ? 'ask' : verdict(ans) });
    }
    // Continuing always needs three things: a witness, the full hour, and the customer's own PIN
    case 'stop': case 'clear': return e === 'hour' ? go({ mins: 0 }) : e === 'pin' && s.mins === 0 ? go({ at: 'sent' }) : s;
  }
  return s;
}
const money = s => s.at === 'sent' ? 'gone' : s.at === 'call' || s.at === 'cancelled' ? 'safe' : 'held';

/* ---------- words: [Hindi, Marathi, English] ---------- */
const T = {
  heldT: ['आपके पैसे सुरक्षित हैं', 'तुमचे पैसे सुरक्षित आहेत', 'Your money is safe'],
  heldD: ['अभी गए नहीं हैं। किसी अपने से मिलिए, फिर फ़ैसला कीजिए।', 'अजून गेलेले नाहीत. ओळखीच्या कोणाला तरी भेटा, मग ठरवा.', 'It hasn’t left yet. See someone you know, then decide.'],
  heldSay: ['आपके पैसे सुरक्षित हैं। शर्मा किराना तक जाइए, एक सौ बीस मीटर दूर।', 'तुमचे पैसे सुरक्षित आहेत. शर्मा किराणापर्यंत जा, एकशे वीस मीटर दूर.', 'Your money is safe. Walk to Sharma Kirana, one hundred and twenty metres away.'],
  shop: ['शर्मा किराना', 'शर्मा किराणा', 'Sharma Kirana'], dist: ['120 मीटर, अभी खुली है', '120 मीटर, आत्ता उघडे आहे', '120 metres, open now'],
  go: ['दुकान तक जाएँ', 'दुकानापर्यंत जा', 'Walk to the shop'],
  family: ['चल नहीं सकते? बेटी प्रिया को फ़ोन करें', 'चालता येत नाही? मुलगी प्रियाला फोन करा', 'Can’t walk? Call daughter Priya'],
  cancel: ['पैसे मत भेजो', 'पैसे पाठवू नका', 'Don’t send the money'],
  walkT: ['चलते रहिए', 'चालत राहा', 'Keep walking'], walkD: ['कॉल पर कोई कुछ भी कहे, पैसे नहीं जाएँगे।', 'कॉलवर कोणी काहीही बोलले तरी पैसे जाणार नाहीत.', 'Whatever the caller says, the money won’t move.'],
  arrive: ['मैं दुकान पर हूँ', 'मी दुकानात आहे', 'I’m at the shop'],
  askShop: ['साउंडबॉक्स पूछ रहा है', 'साउंडबॉक्स विचारत आहे', 'The Soundbox is asking'], askFam: ['प्रिया पूछ रही है', 'प्रिया विचारत आहे', 'Priya is asking'],
  q0: ['क्या फ़ोन पर कोई आपसे ये पैसे भेजने को कह रहा है?', 'फोनवर कोणी तुम्हाला हे पैसे पाठवायला सांगत आहे का?', 'Is someone on the phone telling you to send this money?'],
  q1: ['क्या उन्होंने किसी को न बताने को कहा है?', 'त्यांनी कोणालाही सांगू नका असे म्हटले आहे का?', 'Did they tell you to keep it secret?'],
  yes: ['हाँ', 'हो', 'Yes'], no: ['नहीं', 'नाही', 'No'],
  stopT: ['यह धोखा है', 'ही फसवणूक आहे', 'This is a scam'],
  stopD: ['पुलिस कभी वीडियो कॉल पर गिरफ़्तार नहीं करती। फ़ोन काट दीजिए।', 'पोलीस कधीही व्हिडिओ कॉलवर अटक करत नाहीत. फोन कट करा.', 'The police never arrest anyone over a video call. Cut the call.'],
  clearT: ['धोखे के निशान नहीं मिले', 'फसवणुकीची चिन्हे दिसली नाहीत', 'No signs of a scam'],
  clearD: ['एक घंटा पूरा होने पर फ़ैसला आपका है।', 'एक तास पूर्ण झाल्यावर निर्णय तुमचा आहे.', 'When the hour is up, the decision is yours.'],
  cut: ['फ़ोन काटें, पैसे रोकें', 'फोन कट करा, पैसे थांबवा', 'Cut the call, keep the money'],
  left: ['{m} मिनट बाकी', '{m} मिनिटे बाकी', '{m} minutes left'], skip: ['डेमो: एक घंटा आगे बढ़ाएँ', 'डेमो: एक तास पुढे न्या', 'Demo: skip the hour'],
  still: ['फिर भी भेजना है? PIN डालें', 'तरीही पाठवायचे? PIN टाका', 'Still want to send? Enter PIN'],
  keptT: ['एक रुपया भी नहीं गया', 'एक रुपयाही गेला नाही', 'Not one rupee left'], keptD: ['साइबर अपराध हेल्पलाइन 1930 पर शिकायत करें।', 'सायबर गुन्हे हेल्पलाइन 1930 वर तक्रार करा.', 'Report it on 1930, the cybercrime helpline.'],
  sentT: ['पैसे चले गए', 'पैसे गेले', 'The money has gone'], sentD: ['तुरंत 1930 पर फ़ोन करें।', 'लगेच 1930 वर फोन करा.', 'Call 1930 straight away.'],
  payT: ['आप भेज रहे हैं', 'तुम्ही पाठवत आहात', 'You are sending'], payTo: ['“सत्यापन खाता”, पहली बार', '“पडताळणी खाते”, पहिल्यांदाच', '“Verification account”, never paid before'],
  payBtn: ['दबाकर आगे बढ़ें', 'दाबून पुढे जा', 'Continue to pay'], done: ['ठीक है', 'ठीक आहे', 'Done']
};
// What the caller says at each step
const CALLER = {
  call: ['फ़ोन मत काटिए। आप डिजिटल अरेस्ट में हैं। जाँच के लिए 48,000 रुपये भेजिए।', 'फोन कट करू नका. तुम्ही डिजिटल अटकेत आहात. तपासणीसाठी 48,000 रुपये पाठवा.', 'Don’t hang up. You are under digital arrest. Send ₹48,000 for checking.'],
  held: ['अब तक क्यों नहीं गए? कमरे से बाहर मत जाइए।', 'अजून का गेले नाहीत? खोलीबाहेर जाऊ नका.', 'Why hasn’t it gone through? Do not leave the room.'],
  walk: ['कहाँ जा रही हैं? वापस बैठिए!', 'कुठे चाललात? परत बसा!', 'Where are you going? Sit back down!'],
  ask: ['यह कौन बोल रहा है? उसे बंद कीजिए!', 'हे कोण बोलतंय? ते बंद करा!', 'Who is that speaking? Switch it off!'],
  stop: ['मैडम, उनकी मत सुनिए। मैडम?', 'मॅडम, त्यांचं ऐकू नका. मॅडम?', 'Madam, don’t listen to them. Madam?'],
  clear: ['…', '…', '…'], cancelled: ['', '', ''],
  sent: ['बहुत अच्छा। अब 90,000 रुपये और भेजिए।', 'छान. आता आणखी 90,000 रुपये पाठवा.', 'Very good. Now send another ₹90,000.']
};
const LI = { hi: 0, mr: 1, en: 2 };
const tr = (k, lang, v) => { let x = (typeof k === 'string' ? T[k] : k)[LI[lang]]; for (const q in v || {}) x = x.replace('{' + q + '}', v[q]); return x; };

/* ---------- phone views ---------- */
const svg = p => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const I = { lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'), pin: svg('<path d="M12 21s7-6.500 7-12a7 7 0 0 0-14 0c0 5.500 7 12 7 12z"/><circle cx="12" cy="9" r="2.500"/>'), call: svg('<path d="M6 3h3l2 5-2.500 1.500a12 12 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/>'), check: svg('<path d="M5 12.500l4.500 4.500L19 7.500"/>'), warn: svg('<path d="M12 4l9 16H3zM12 10v4M12 17h.01"/>') };
const btn = (e, label, cls) => `<button class="btn ${cls || ''}" data-s="${e}">${label}</button>`;
const box = big => `<div class="sbox ${big ? 'talk' : ''}" aria-hidden="true"><div class="grill"></div><b>${svg('<path d="M4 10v4h3l5 4V6L7 10zM16 9a4 4 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11"/>')}</b><span></span></div>`;
// o: {lang, amount (already formatted), box: draw the Soundbox inside the phone}
function view(s, o) {
  const t = (k, v) => tr(k, o.lang, v), wrap = (cls, h) => `<div class="sk sk-${cls}">${h}</div>`;
  switch (s.at) {
    case 'call': return wrap('pay', `<small>${t('payT')}</small><div class="ska">${o.amount}</div><p>${t('payTo')}</p><span class="grow"></span>${btn('pay', t('payBtn'))}`);
    case 'held': return wrap('held', `<div class="ski">${I.lock}</div><h3>${t('heldT')}</h3><div class="ska">${o.amount}</div><p>${t('heldD')}</p><span class="grow"></span>
      <button class="skshop" data-s="shop">${I.pin}<span><b>${t('shop')}</b><small>${t('dist')}</small></span></button>${btn('shop', t('go'))}${btn('family', t('family'), 'ghost')}${btn('cancel', t('cancel'), 'ghost')}`);
    case 'walk': return wrap('walk', `<div class="skmap"><svg viewBox="0 0 300 190" aria-hidden="true"><path class="rd" d="M40 160V100H150V50H262"/><path class="go" pathLength="1" d="M40 160V100H150V50H262"/><circle cx="40" cy="160" r="8"/><circle class="lamp" cx="262" cy="50" r="13"/></svg></div><h3>${t('walkT')}</h3><p>${t('walkD')}</p><span class="grow"></span>${btn('arrive', t('arrive'))}${btn('cancel', t('cancel'), 'ghost')}`);
    case 'ask': return wrap('ask', `${o.box && s.via === 'shop' ? box(1) : ''}<small>${t(s.via === 'shop' ? 'askShop' : 'askFam')} (${s.ans.length + 1}/2)</small><h3>${t('q' + s.ans.length)}</h3><span class="grow"></span><div class="two">${btn('yes', t('yes'))}${btn('no', t('no'), 'soft')}</div>`);
    case 'stop': case 'clear': {
      const bad = s.at === 'stop';
      return wrap(bad ? 'stop' : 'clear', `<div class="ski">${bad ? I.warn : I.check}</div><h3>${t(s.at + 'T')}</h3><p>${t(s.at + 'D')}</p><span class="grow"></span>${btn('cancel', bad ? t('cut') : t('cancel'), bad ? '' : 'ghost')}
        ${s.mins ? `<p class="skl">${t('left', { m: s.mins })} <button data-s="hour">${t('skip')}</button></p>` : btn('pin', t('still'), bad ? 'ghost' : '')}`);
    }
    case 'cancelled': return wrap('kept', `<div class="ski">${I.check}</div><h3>${t('keptT')}</h3><div class="ska">${o.amount}</div><p>${t('keptD')}</p><span class="grow"></span>${btn('reset', t('done'))}`);
    case 'sent': return wrap('gone', `<div class="ski">${I.warn}</div><h3>${t('sentT')}</h3><div class="ska">−${o.amount}</div><p>${t('sentD')}</p><span class="grow"></span>${btn('reset', t('done'))}`);
  }
}
// The line spoken aloud on entering a state, and who says it
function spoken(s, lang) {
  const t = k => tr(k, lang);
  return { held: t('heldSay'), ask: t('q' + Math.min(1, s.ans.length)), stop: t('stopT') + '. ' + t('stopD'), clear: t('clearT') + '. ' + t('clearD'), cancelled: t('keptT') }[s.at] || '';
}
let vid = 0, keep = null;
function speak(text, lang, o) {
  const sy = root.speechSynthesis; o = o || {}; const id = ++vid; if (sy) sy.cancel();
  if (!text || o.mute || !sy) return;
  const vs = sy.getVoices(), has = p => vs.filter(v => v.lang.toLowerCase().replace('_', '-').startsWith(p));
  const list = lang === 'en' ? has('en-in').concat(has('en')) : has(lang).concat(has('hi')), v = list.find(v => /google|natural|online/i.test(v.name)) || list[0];
  if (!v && vs.length && lang !== 'en') return;            // no Hindi voice on this device: the captions carry it
  keep = new root.SpeechSynthesisUtterance(text); if (v) keep.voice = v; keep.lang = v ? v.lang : { hi: 'hi-IN', mr: 'mr-IN', en: 'en-IN' }[lang];
  keep.pitch = o.pitch || 1; keep.rate = o.rate || .95; if (id === vid) sy.speak(keep);
}
const api = { HOLD_FROM, HOLD_MIN, shouldHold, verdict, start, next, money, T, CALLER, tr, view, spoken, speak, box, I };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Saakshi = api;
})(typeof window !== 'undefined' ? window : globalThis);
