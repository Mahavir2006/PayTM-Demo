/* Bol & Balance: rule engine. No ML, no network. Everything here is deterministic.
   Runs in the browser (window.Engine) and in Node (module.exports) for tests. */
(function (root) {
'use strict';

/* ---------- 1. Text normalisation ---------- */
const deva = /[\u0900-\u097F]/;
const DIG = '०१२३४५६७८९';
function normDeva(s) {
  return s.normalize('NFD').replace(/\u093C/g, '').replace(/\u0901/g, '\u0902').replace(/[\u200c\u200d]/g, '');
}
// Collapses the many ways people spell Hindi in Latin letters: paanch/panch, hazaar/hajar, bees/bis.
function phon(s) {
  return s.toLowerCase().replace(/z/g, 'j').replace(/w/g, 'v').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/(.)\1+/g, '$1');
}
const key = t => deva.test(t) ? normDeva(t) : phon(t);
function tokenize(text) {
  let s = String(text).toLowerCase().replace(/[०-९]/g, d => DIG.indexOf(d)).replace(/छः/g, 'छह');
  s = s.replace(/(\d),(?=\d)/g, '$1').replace(/₹|\brs\.?(?=\s|\d|$)|\binr\b/g, ' ₹ ');
  s = s.replace(/(\d)\.(\d)/g, '$1~$2').replace(/(\d)([a-z\u0900-\u097F])/g, '$1 $2');
  s = s.replace(/[.,!?;:।"'’‘“”()\-\/]/g, ' ').replace(/~/g, '.');
  return s.split(/\s+/).filter(Boolean);
}

/* ---------- 2. Number vocabulary, 0 to 99 in three languages ---------- */
const HI = 'शून्य एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस तैंतालीस चौवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उनासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे'.split(' ');
const MR = 'शून्य एक दोन तीन चार पाच सहा सात आठ नऊ दहा अकरा बारा तेरा चौदा पंधरा सोळा सतरा अठरा एकोणीस वीस एकवीस बावीस तेवीस चोवीस पंचवीस सव्वीस सत्तावीस अठ्ठावीस एकोणतीस तीस एकतीस बत्तीस तेहतीस चौतीस पस्तीस छत्तीस सदतीस अडतीस एकोणचाळीस चाळीस एक्केचाळीस बेचाळीस त्रेचाळीस चव्वेचाळीस पंचेचाळीस सेहेचाळीस सत्तेचाळीस अठ्ठेचाळीस एकोणपन्नास पन्नास एक्कावन्न बावन्न त्रेपन्न चोपन्न पंचावन्न छप्पन्न सत्तावन्न अठ्ठावन्न एकोणसाठ साठ एकसष्ट बासष्ट त्रेसष्ट चौसष्ट पासष्ट सहासष्ट सदुसष्ट अडुसष्ट एकोणसत्तर सत्तर एकाहत्तर बाहत्तर त्र्याहत्तर चौऱ्याहत्तर पंच्याहत्तर शहात्तर सत्याहत्तर अठ्ठ्याहत्तर एकोणऐंशी ऐंशी एक्क्याऐंशी ब्याऐंशी त्र्याऐंशी चौऱ्याऐंशी पंच्याऐंशी शहाऐंशी सत्त्याऐंशी अठ्ठ्याऐंशी एकोणनव्वद नव्वद एक्क्याण्णव ब्याण्णव त्र्याण्णव चौऱ्याण्णव पंच्याण्णव शहाण्णव सत्त्याण्णव अठ्ठ्याण्णव नव्व्याण्णव'.split(' ');
const ROM = 'shunya ek do teen chaar paanch chhe saat aath nau das gyarah barah terah chaudah pandrah solah satrah atharah unnis bees ikkis bais teis chaubis pachchis chhabbis sattais atthais untis tees ikattis battis taintis chauntis paintis chhattis saintis adtis untalis chalis iktalis bayalis taintalis chauvalis paintalis chhiyalis saintalis adtalis unchas pachas ikyavan bavan tirpan chauvan pachpan chhappan sattavan atthavan unsath saath_ iksath basath tirsath chaunsath painsath chhiyasath sadsath adsath unhattar sattar ikhattar bahattar tihattar chauhattar pachhattar chhihattar satahattar athhattar unasi assi ikyasi bayasi tirasi chaurasi pachasi chhiyasi sattasi atthasi navasi nabbe ikyanve banve tiranve chauranve pachanve chhiyanve sattanve atthanve ninyanve'.split(' ');
const EN1 = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const EN10 = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const NUM = new Map();
const add = (w, n) => { const k = key(w); if (!NUM.has(k)) NUM.set(k, n); };
HI.forEach(add); MR.forEach(add);
ROM.forEach((w, n) => w === 'saath_' ? NUM.set('sath', 60) : add(w, n));
EN1.forEach(add); EN10.forEach((w, i) => w && add(w, i * 10));
[['छै', 6], ['छे', 6], ['पंद्रा', 15], ['ग्यारा', 11], ['अठ्ठाईस', 28], ['पच्चास', 50], ['pach', 5], ['che', 6], ['cheh', 6], ['chah', 6], ['chhah', 6], ['saha', 6], ['ath', 8], ['nou', 9], ['dus', 10], ['gyara', 11], ['chauda', 14], ['pandra', 15], ['satra', 17], ['athara', 18], ['pachis', 25], ['don', 2], ['daha', 10], ['vis', 20], ['panchvis', 25], ['pannas', 50], ['navvad', 90], ['ainshi', 80], ['tis', 30], ['pandhra', 15]
].forEach(([w, n]) => add(w, n));
const MULT = new Map();
[['सौ', 100], ['शे', 100], ['शंभर', 100], ['sau', 100], ['sou', 100], ['shambhar', 100], ['hundred', 100],
 ['हज़ार', 1e3], ['hazar', 1e3], ['thousand', 1e3], ['लाख', 1e5], ['lakh', 1e5], ['lac', 1e5], ['lakhs', 1e5],
 ['करोड़', 1e7], ['कोटी', 1e7], ['crore', 1e7]].forEach(([w, n]) => MULT.set(key(w), n));
// Marathi fuses the hundreds: दोनशे, पाचशे, साडेतीनशे
[['एक', 1], ['दोन', 2], ['तीन', 3], ['चार', 4], ['पाच', 5], ['सहा', 6], ['सात', 7], ['आठ', 8], ['नऊ', 9]].forEach(([w, n]) => {
  NUM.set(key(w + 'शे'), n * 100); if (n > 2) NUM.set(key('साडे' + w + 'शे'), n * 100 + 50);
});
[['दीडशे', 150], ['अडीचशे', 250], ['ekshe', 100], ['donshe', 200], ['teenshe', 300], ['charshe', 400], ['pachshe', 500], ['sahashe', 600], ['satshe', 700], ['athshe', 800], ['naushe', 900], ['didshe', 150], ['adichshe', 250]].forEach(([w, n]) => NUM.set(key(w), n));
// Fractions people really say at a counter
const FRAC = new Map();
[['डेढ़', ['set', 1.5]], ['दीड', ['set', 1.5]], ['dedh', ['set', 1.5]],
 ['ढाई', ['set', 2.5]], ['अढ़ाई', ['set', 2.5]], ['अडीच', ['set', 2.5]], ['dhai', ['set', 2.5]], ['adhai', ['set', 2.5]], ['adich', ['set', 2.5]],
 ['साढ़े', ['add', .5]], ['साडे', ['add', .5]], ['sadhe', ['add', .5]], ['sade', ['add', .5]],
 ['सवा', ['add', .25]], ['सव्वा', ['add', .25]], ['sava', ['add', .25]],
 ['पौने', ['add', -.25]], ['पावणे', ['add', -.25]], ['paune', ['add', -.25]]].forEach(([w, v]) => FRAC.set(key(w), v));
const setOf = s => new Set(s.split(' ').map(key));
const CUR = setOf('₹ रुपये रुपए रुपया रुपयों रूपये rupaye rupay rupye rupe rupee rupees rupaiya rupaya rupiya rupiye rs bucks');
const AND = setOf('और आणि aur and ani');
const NEG = setOf('नहीं नही नाही nahi nahin nai no sorry सॉरी galat गलत balki बल्कि');
const FILLER = setOf('umm um uh hmm अरे are arre हाँ haan भैया bhaiya सुनो suno अच्छा accha acha');
const DO = new Set(['दो', 'do']);

/* ---------- 3. Amount parser ---------- */
const isDigits = t => /^\d+(\.\d+)?$/.test(t || '');
function parseAmount(tokens) {
  const runs = []; let cur = null;
  const has = (m, t) => t != null && m.has(key(t));
  const open = i => ({ start: i, end: i, total: 0, acc: 0, pend: 0, last: null });
  const close = () => { if (cur) { cur.value = cur.total + cur.acc; runs.push(cur); cur = null; } };
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i], k = key(t), nx = tokens[i + 1];
    let v = null, kind = null;
    if (isDigits(t)) { v = +t; kind = 'n'; }
    else if (FRAC.has(k)) kind = 'f';
    else if (MULT.has(k)) kind = 'm';
    else if (NUM.has(k)) { v = NUM.get(k); kind = 'n'; }
    // "do" is both 2 and "give". It is only 2 when a unit or a currency word follows.
    if (kind === 'n' && DO.has(t) && !has(MULT, nx) && !has(CUR, nx)) kind = null;
    // "ek baar", "one time": an article, not an amount
    if (kind === 'n' && /^(baar|bar|बार|time|minute|मिनट|din|दिन|days?)$/.test(nx || '')) kind = null;
    if (!kind) {
      if (cur && (FILLER.has(k) || (AND.has(k) && (isDigits(nx) || has(NUM, nx))))) continue;
      close(); continue;
    }
    // Two numbers side by side that do not combine are two separate amounts
    if (cur && kind === 'n' && (cur.last === 'digits' || (cur.last === 'unit' && !(cur.acc >= 100 && cur.acc % 100 === 0 && v < 100) && !(cur.acc % 10 === 0 && cur.acc % 100 >= 20 && v < 10)))) close();
    if (!cur) cur = open(i);
    cur.end = i;
    if (kind === 'n') { cur.acc += v + cur.pend; cur.pend = 0; cur.last = isDigits(t) ? 'digits' : 'unit'; }
    else if (kind === 'f') { const [op, x] = FRAC.get(k); if (op === 'set') cur.acc += x; else cur.pend = x; cur.last = 'f'; }
    else {
      const m = MULT.get(k), base = cur.pend ? 1 + cur.pend : (cur.acc || 1); cur.pend = 0;
      if (m === 100) cur.acc = base * 100; else { cur.total += base * m; cur.acc = 0; }
      cur.last = 'm';
    }
  }
  close();
  if (!runs.length) return null;
  runs.forEach(r => { r.currency = has(CUR, tokens[r.end + 1]) || has(CUR, tokens[r.start - 1]); });
  let pick = null, corrected = false;
  // "paanch sau, nahi, chhe sau": the number after the correction wins
  for (let i = tokens.length - 1; i >= 0; i--) if (NEG.has(key(tokens[i]))) {
    const after = runs.filter(r => r.start > i), before = runs.filter(r => r.end < i);
    if (after.length && before.length) { pick = after[0]; corrected = true; }
    break;
  }
  if (!pick) pick = runs.find(r => r.currency) || runs.slice().sort((a, b) => b.value - a.value)[0];
  const value = Math.round(pick.value * 100) / 100;
  return value > 0 ? { value, start: pick.start, end: pick.end, corrected } : null;
}

/* ---------- 4. Payee matcher ---------- */
function lev(a, b) {
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let p = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; }
  }
  return d[b.length];
}
const SUFFIX = /(ला|ना|को)$/;
function findPayees(tokens, contacts, skip) {
  const hits = [];
  contacts.forEach(c => {
    let best = null;
    c.alias.forEach(al => {
      const at = tokenize(al).map(key), n = at.length;
      for (let i = 0; i + n <= tokens.length; i++) {
        if (skip && i <= skip.end && i + n - 1 >= skip.start) continue;
        let score = 0;
        for (let j = 0; j < n; j++) {
          const raw = key(tokens[i + j]), st = raw.length > 3 ? raw.replace(SUFFIX, '') : raw, w = at[j];
          let s = raw === w || st === w ? 1 : 0;
          // A near miss is kept but scored low, so the app asks "did you mean" instead of assuming
          if (!s && w.length >= 5 && Math.min(lev(raw, w), lev(st, w)) === 1) s = .82;
          if (!s) { score = 0; break; }
          score += s;
        }
        score /= n;
        if (score && (!best || score + n > best.score + best.n)) best = { c, score, n, start: i, end: i + n - 1 };
      }
    });
    if (best) hits.push(best);
  });
  const top = Math.max(0, ...hits.map(h => h.n + h.score));
  return hits.filter(h => h.n + h.score === top);
}
function unknownName(tokens, amt) {
  const i = tokens.findIndex(t => /^(ko|को|ला|to)$/.test(t));
  let w;
  if (i < 0) { w = tokens.find(t => /^[\u0900-\u097F]{2,}ला$/.test(t)); w = w && w.replace(/ला$/, ''); }
  else { const j = tokens[i] === 'to' ? i + 1 : i - 1; w = tokens[j]; if (amt && j >= amt.start && j <= amt.end) w = null; }
  if (!w || isDigits(w) || /^(मुझे|mujhe|me|pay|send|मला|मुझ|किस|kis|कोणा)$/.test(w)) return null;
  return w.charAt(0).toUpperCase() + w.slice(1);
}

/* ---------- 5. Intent rules, checked in order ---------- */
const rx = {
  pin: /(^|\s)(pin|पिन|otp|ओटीपी|password|पासवर्ड|cvv)(\s|$)/,
  yes: /^(haan|han|ha|haa|yes|yeah|yep|ok|okay|sahi|theek|thik|हाँ|हां|हा|सही|ठीक|हो|होय|बरोबर|ho|hoy|barobar|correct|right)(\s|$)/,
  no: /(^|\s)(nahi|nahin|nai|no|not|nope|cancel|galat|नहीं|नही|नाही|नको|गलत|ग़लत|चूक|रद्द|nako|stop|wrong)(\s|$)/,
  again: /(phir se|fir se|dobara|repeat|again|फिर से|दोबारा|पुन्हा|परत|punha)/,
  bal: /(bacha|bache|balance|\bsafe|\bleft|बचा|बचे|बचत|बैलेंस|शिल्लक|उरले|उरतील|बॅलन्स|shillak|urle|khate mein|खाते में|खात्यात)/,
  spend: /(kharch|\bspen|afford|खर्च|ख़र्च|kharid|खरीद|परवड)/,
  ask: /(\b(kya|kitna|kitne|kitni|can|how|much|sakta|sakte|sakti|kiti|shakto|shakte)\b|क्या|कितना|कितने|कितनी|किती|सकता|सकते|सकती|शकतो|शकते|का$)/,
  bills: /(\bbills?\b|बिल|किस्त|हप्ता|हप्ते|\bemi\b)/,
  spent: /(kahan|kidhar|where|कहाँ|कहां|कुठे|summary|hisab|हिसाब|kuthe)/,
  hist: /(history|last payment|pichla|पिछला|पिछले|मागचे|पासबुक|passbook)/,
  scan: /(\bscan|स्कैन|स्कॅन|\bqr\b)/,
  help: /(help|madad|मदद|kaise|कैसे|कसे)/,
  lure: /(refund|lottery|prize|\bkbc\b|jeeta|inaam|रिफंड|लॉटरी|इनाम|बक्षीस|केबीसी|\bkyc\b|केवाईसी)/
};
const LANGS = [[/(marathi|मराठी)/, 'mr'], [/(hindi|हिंदी|हिन्दी)/, 'hi'], [/(english|अंग्रेज़ी|अंग्रेजी|इंग्रजी|angrezi)/, 'en']];
function understand(text, ctx) {
  ctx = ctx || {};
  const tokens = tokenize(text), s = tokens.join(' ');
  const amount = parseAmount(tokens), payees = findPayees(tokens, ctx.contacts || [], amount);
  const r = { text, tokens, amount, payees, intent: 'unknown', lure: rx.lure.test(s) };
  r.tags = tokens.map((t, i) => amount && i >= amount.start && i <= amount.end ? 'amount' : payees.some(p => i >= p.start && i <= p.end) ? 'payee' : CUR.has(key(t)) ? 'currency' : null);
  const set = x => (r.intent = x, r);
  if (!tokens.length) return r;
  if (rx.pin.test(s)) return set('spoken_pin');
  if (ctx.expect === 'confirm') {
    if (amount) return set('change_amount');
    if (rx.no.test(s)) return set('no');
    if (rx.again.test(s)) return set('again');
    if (rx.yes.test(s)) return set('yes');
  }
  const lg = LANGS.find(l => l[0].test(s));
  if (lg && !amount) { r.lang = lg[1]; return set('language'); }
  if (payees.length && (amount || !rx.ask.test(s))) return set('pay');
  if (amount && rx.ask.test(s) && (rx.spend.test(s) || rx.bal.test(s))) return set('afford');
  if (rx.spent.test(s) && (rx.spend.test(s) || /(hisab|हिसाब|summary|paisa|पैसा|पैसे|money)/.test(s))) return set('summary');
  if (rx.bills.test(s)) return set('bills');
  if (rx.bal.test(s) || (rx.spend.test(s) && rx.ask.test(s))) return set('balance');
  if (rx.hist.test(s)) return set('history');
  if (rx.scan.test(s)) return set('scan');
  r.unknown = unknownName(tokens, amount);
  if (ctx.expect === 'amount' && amount) return set('pay');
  if (r.unknown) return set('unknown_payee');
  if (amount) return set('amount_only');
  if (rx.no.test(s)) return set('no');
  if (rx.yes.test(s)) return set('yes');
  if (rx.help.test(s)) return set('help');
  return r;
}

/* ---------- 6. Numbers to words ---------- */
function words(n, lang) {
  n = Math.round(n); if (n === 0) return lang === 'en' ? 'zero' : 'शून्य';
  const out = [], L = lang === 'mr' ? MR : HI;
  const two = x => lang !== 'en' ? L[x] : x < 20 ? EN1[x] : EN10[x / 10 | 0] + (x % 10 ? ' ' + EN1[x % 10] : '');
  const big = { en: ['crore', 'lakh', 'thousand'], hi: ['करोड़', 'लाख', 'हज़ार'], mr: ['कोटी', 'लाख', 'हजार'] }[lang];
  [1e7, 1e5, 1e3].forEach((m, i) => { const q = Math.floor(n / m); if (q) { out.push(q > 99 ? words(q, lang) : two(q), big[i]); n %= m; } });
  const h = n / 100 | 0, rest = n % 100;
  if (h) lang === 'mr' ? out.push(h === 1 && !rest ? 'शंभर' : L[h] + 'शे') : out.push(two(h), lang === 'en' ? 'hundred' : 'सौ');
  if (rest) out.push(two(rest));
  return out.join(' ');
}

/* ---------- 7. Bill prediction, safe-to-spend, forecast ---------- */
const median = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// history: [{ago: days ago, amt}], oldest first. Needs 3 payments before it predicts anything.
function predictBill(b) {
  if (b.manual) return { ...b, lo: b.amount, hi: b.amount, confidence: 'fixed', every: null };
  const h = b.history; if (h.length < 3) return null;
  const every = Math.round(median(h.slice(1).map((x, i) => h[i].ago - x.ago)));
  const last3 = h.slice(-3).map(x => x.amt), amount = Math.round(last3.reduce((a, c) => a + c, 0) / 3);
  const hi = Math.max(amount, ...last3), lo = Math.min(amount, ...last3);
  return { ...b, every, amount, lo, hi, inDays: every - h[h.length - 1].ago, confidence: (hi - lo) / amount < .02 ? 'fixed' : 'varies' };
}
function balanceView(s) {
  const accounts = s.accounts.filter(a => a.on), total = accounts.reduce((a, c) => a + c.bal, 0);
  const bills = s.bills.map(predictBill).filter(Boolean).sort((a, b) => a.inDays - b.inDays);
  const due = bills.filter(b => !b.paid && !b.skip && b.inDays <= s.incomeIn);
  const billTotal = due.reduce((a, b) => a + b.amount, 0);
  const cushion = due.reduce((a, b) => a + (b.hi - b.amount), 0);   // room for bills that run high
  const safe = Math.max(0, total - billTotal - cushion), short = Math.max(0, billTotal + cushion - total);
  return { accounts, total, bills, due, billTotal, cushion, safe, short, until: s.incomeIn, perDay: Math.floor(safe / Math.max(1, s.incomeIn)) };
}
function forecast(s, extra) {
  const v = balanceView(s), pts = []; let bal = v.total - (extra || 0);
  for (let d = 0; d <= 30; d++) {
    const ev = [];
    if (d) bal -= s.dailySpend;
    v.bills.filter(b => !b.paid && !b.skip && Math.max(0, b.inDays) === d).forEach(b => { bal -= b.amount; ev.push({ t: 'bill', b }); });
    if (d === s.incomeIn) { bal += s.incomeAmt; ev.push({ t: 'income', amt: s.incomeAmt }); }
    pts.push({ d, bal: Math.round(bal), ev });
  }
  const low = pts.filter(p => p.d < s.incomeIn).reduce((a, b) => b.bal < a.bal ? b : a);
  return { pts, low };
}

/* ---------- 8. Unusual-payment rules ---------- */
const RISK_RULES = ['reported', 'lure', 'unusual', 'newbig', 'new', 'duplicate', 'late', 'bills'];
function checkRisk(p, s) {
  const out = [], c = p.payee, amt = p.amount, v = balanceView(s);
  if (c.reported) out.push({ id: 'reported', level: 'high', n: c.reported });
  if (p.lure || c.lure) out.push({ id: 'lure', level: 'high' });
  if (c.usual && amt >= c.usual * 3) out.push({ id: 'unusual', level: 'high', usual: c.usual, x: Math.round(amt / c.usual) });
  if (!c.usual && !c.biller) out.push(amt >= 2000 ? { id: 'newbig', level: 'high' } : { id: 'new', level: 'note' });
  const dup = s.txns.find(t => t.to === c.id && t.amt === amt && p.now - t.at < 10 * 6e4);
  if (dup) out.push({ id: 'duplicate', level: 'high', min: Math.max(1, Math.round((p.now - dup.at) / 6e4)) });
  if ((p.hour >= 23 || p.hour < 5) && amt >= 1000) out.push({ id: 'late', level: 'high' });
  if (!c.biller && s.consent.balance && amt > v.safe && amt <= v.total) out.push({ id: 'bills', level: 'note', over: amt - v.safe });
  return out;
}
const BIO_LIMIT = 10000;
const canUseBiometric = (amt, s) => !!s.biometric && amt <= BIO_LIMIT;

/* ---------- 9. Launch-gate test set ---------- */
const GATE = [
 ['hi', 'रमेश को पाँच सौ रुपये भेजो', 500], ['hi', 'शर्मा किराना को दो सौ चालीस रुपये दे दो', 240], ['hi', 'मम्मी को दो हज़ार रुपये भेज दो', 2000], ['hi', 'डेढ़ सौ रुपये दे दो', 150], ['hi', 'ढाई सौ रुपये', 250], ['hi', 'साढ़े तीन सौ रुपये भेजो', 350], ['hi', 'सवा सौ रुपये', 125], ['hi', 'पौने दो सौ रुपये', 175], ['hi', 'ढाई हज़ार रुपये भेजो', 2500], ['hi', 'एक हज़ार एक सौ एक रुपये', 1101], ['hi', 'निन्यानवे रुपये', 99], ['hi', 'सात सौ पचहत्तर रुपये दो', 775], ['hi', 'तीन सौ पैंसठ रुपये', 365], ['hi', '₹1,250 भेजो', 1250], ['hi', 'पाँच सौ नहीं छह सौ रुपये', 600], ['hi', 'साढ़े चार हज़ार रुपये', 4500],
 ['hi', 'ramesh ko paanch sau rupaye bhejo', 500], ['hi', 'sharma kirana ko dhai sau de do', 250], ['hi', 'dedh hazaar rupaye bhej do', 1500], ['hi', 'sadhe paanch sau rupaye', 550], ['hi', 'chaar sau bees rupaye de do', 420], ['hi', 'mummy ko do hazar bhejo', 2000], ['hi', 'nabbe rupaye auto wale ko', 90], ['hi', 'pachpan rupaye de do', 55],
 ['mr', 'रमेशला पाचशे रुपये पाठव', 500], ['mr', 'शंभर रुपये द्या', 100], ['mr', 'दीडशे रुपये पाठवा', 150], ['mr', 'अडीचशे रुपये द्या', 250], ['mr', 'आईला दोन हजार रुपये पाठव', 2000], ['mr', 'साडेतीनशे रुपये', 350], ['mr', 'एकशे वीस रुपये', 120], ['mr', 'सातशे पंच्याहत्तर रुपये', 775], ['mr', 'नव्व्याण्णव रुपये', 99], ['mr', 'साडे चार हजार रुपये', 4500], ['mr', 'तीनशे पासष्ट रुपये द्या', 365], ['mr', 'पाचशे नाही सहाशे रुपये', 600], ['mr', 'दोनशे चाळीस रुपये', 240], ['mr', 'एक हजार दोनशे पन्नास रुपये', 1250], ['mr', 'ramesh la pachshe rupaye pathav', 500], ['mr', 'donshe rupaye dya', 200]
].map(([lang, text, want]) => ({ lang, text, want }));
function rng(seed) { return () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296; }
const CHATTER = ['अरे', 'हाँ', 'भैया', 'सुनो', 'umm', 'अच्छा'];
// Simulates a noisy transcript: filler words thrown in, real words dropped.
function noisy(text, level, rand) {
  const out = [];
  text.split(' ').forEach(w => {
    if (rand() < level * .35) out.push(CHATTER[rand() * CHATTER.length | 0]);
    if (rand() >= level * .08) out.push(w);
  });
  return out.join(' ');
}
function runGate(level, seed) {
  const rand = rng(seed || 7), rows = [];
  for (let k = 0; k < 5; k++) GATE.forEach(g => {
    const heard = noisy(g.text, level, rand), a = parseAmount(tokenize(heard));
    rows.push({ ...g, heard, got: a ? a.value : null, res: !a ? 'ask' : a.value === g.want ? 'ok' : 'wrong' });
  });
  const c = x => rows.filter(r => r.res === x).length;
  return { rows, ok: c('ok'), ask: c('ask'), wrong: c('wrong'), n: rows.length, rate: c('ok') / rows.length };
}

/* ---------- 10. Pilot decision rule, straight from the plan ---------- */
function pilotDecision(p) {
  if (p.complaints > p.controlComplaints) return 'halt';
  if (p.week5 < 20) return 'kill';
  return p.week5 >= 30 ? 'go' : 'iterate';
}

const api = { tokenize, parseAmount, understand, words, predictBill, balanceView, forecast, checkRisk, RISK_RULES, canUseBiometric, BIO_LIMIT, runGate, GATE, pilotDecision, key };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Engine = api;
})(typeof window !== 'undefined' ? window : globalThis);
