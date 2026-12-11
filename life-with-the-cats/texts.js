// Her phone: who texts her, what she can answer, and what each answer changes.
// Tanmay writes short and lower-case. Mum writes in full sentences. An answer of null means she does not reply.
import { clock, dow, JOBS, CATNAME, RENT } from './sim.js';
const cl = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v)), m = G => G.min % 1440, love = (G, v) => { G.love = cl(G.love + v); };
export const PEOPLE = {
  tanmay: { name: 'Tanmay', col: '#77703d' }, bethany: { name: 'Bethany', col: '#c96a8a' }, mum: { name: 'Mum', col: '#b0457a' }, landlord: { name: 'Mr Halloran', col: '#5c6b6e' },
  work: { name: G => ({ nurse: 'Ward office', baker: 'Marco, bakery', sports: 'Coach Reyes', tech: 'Priya, team lead' })[G.career], col: '#3f6fd1' } };
export const personName = (G, who) => { const n = PEOPLE[who].name; return typeof n === 'function' ? n(G) : n; };
const him = c => c === 'simba' || c === 'floppy' ? 'he' : 'she';

// A node: who sends it, what they say, and her options. opt = { say, then (next node), fx, if }.
const N = {
  morning1: { who: 'tanmay', msgs: ['good morning miss 🫡', 'chai at 4? i\'ll bring biscuits'], opts: [
    { say: 'hiiii sir. yes. the good biscuits', then: 'morning1a', fx: G => { G.mem.biscuits = G.day; love(G, 1); } },
    { say: 'only if you make it this time', then: 'morning1b', fx: G => { G.mem.tMakes = G.day; } },
    { say: null, then: 'morning1c' }] },
  morning1a: { who: 'tanmay', msgs: ['there are bad biscuits?', 'ok. the good ones'] },
  morning1b: { who: 'tanmay', msgs: ['in your kitchen. brave', 'deal. i make, you judge'] },
  morning1c: { who: 'tanmay', msgs: ['taking that as a yes'] },
  monday: { who: 'tanmay', msgs: ['how\'s monday treating you miss'], opts: [
    { say: 'long. my feet hurt', then: 'mondayA', fx: G => love(G, 1) },
    { say: 'good actually!! tell you at 4', then: 'mondayB', fx: G => { G.mem.promised4 = G.day; } },
    { say: 'ask me after food', then: 'mondayC' }, { say: null }] },
  mondayA: { who: 'tanmay', msgs: ['sit down. that\'s an order ma\'am 🫡', 'respectfully'] },
  mondayB: { who: 'tanmay', msgs: ['at 4 then. don\'t start without me'] },
  mondayC: { who: 'tanmay', msgs: ['eat first. wise'] },
  said4: { who: 'tanmay', msgs: ['you said 4 miss', 'the kettle and i waited'] },
  mumDinner: { who: 'mum', msgs: ['Did you eat a proper dinner?'], opts: [
    { say: 'yes mum, I cooked', then: 'mumA', if: G => G.d.cooked },
    { say: 'does toast count', then: 'mumB', fx: G => { G.mem.dal = true; } },
    { say: null, then: 'mumCalls' }] },
  mumCalls: { who: 'mum', msgs: ['I called twice. Ring me when you are up.'] },
  mumA: { who: 'mum', msgs: ['Good. Send me a photo next time.'] },
  mumB: { who: 'mum', msgs: ['It does not. I am sending you my dal recipe.', 'Soak the lentils first. Call me if it goes wrong.'] },
  hoodie: { who: 'tanmay', msgs: ['have you seen my grey hoodie', 'i think i left it at yours'], drop: G => G.d.caliFound, opts: [
    { say: 'i\'ll check the wardrobe', then: 'hoodieA' }, { say: 'it\'s mine now sir', then: 'hoodieB', fx: G => love(G, 1) }, { say: 'no hoodie here', then: 'hoodieC' }, { say: null }] },
  hoodieA: { who: 'tanmay', msgs: ['thank you ma\'am 🫡'] }, hoodieB: { who: 'tanmay', msgs: ['it was always going to be'] }, hoodieC: { who: 'tanmay', msgs: ['the hoodie says otherwise'] },
  caliFound: { who: 'tanmay', msgs: [], opts: [
    { say: 'CALI WAS IN THE WARDROBE', then: 'caliA', fx: G => love(G, 1) }, { say: 'found your hoodie. it has a cat in it', then: 'caliB', fx: G => love(G, 1) }, { say: null }] },
  caliA: { who: 'tanmay', msgs: ['since when??', 'and she didn\'t meow?'], opts: [{ say: 'not once. she just walked out past me', then: 'caliA1' }, { say: 'she never does', then: 'caliA2' }] },
  caliA1: { who: 'tanmay', msgs: ['that cat could rob a bank'] }, caliA2: { who: 'tanmay', msgs: ['hours in there and not a sound. respect'] },
  caliB: { who: 'tanmay', msgs: ['keep the hoodie. return the cat'] },
  caseOpen: { who: 'tanmay', msgs: [], opts: [
    { say: 'the treats are GONE. the whole bag', then: 'caseA' }, { say: 'something fell. there\'s a crime scene by the bookshelf', then: 'caseB' }, { say: null }] },
  caseA: { who: 'tanmay', msgs: ['macy.', 'sorry. allegedly macy'], opts: [{ say: 'macy can\'t jump that high', then: 'caseA1' }, { say: 'obviously macy', then: 'caseA2' }] },
  caseA1: { who: 'tanmay', msgs: ['then she had help'] }, caseA2: { who: 'tanmay', msgs: ['case closed then miss 🫡'] },
  caseB: { who: 'tanmay', msgs: ['touch nothing. write everything down', 'i want the full report at 4'] },
  caseFull: { who: 'tanmay', msgs: ['so cali did the climbing and macy did the eating', 'a two cat job'], opts: [{ say: 'i want that on a certificate', then: 'caseFull1' }, { say: null }] },
  caseFull1: { who: 'tanmay', msgs: ['i\'ll frame it'] },
  caseWrong: { who: 'tanmay', msgs: G => ['you told ' + CATNAME[G.case.answer[0]].toLowerCase() + ' off?', him(G.case.answer[0]) + ' was framed'], opts: [{ say: 'i know. i feel terrible', then: 'caseWrong1' }, { say: null }] },
  caseWrong1: { who: 'tanmay', msgs: ['buy treats. apologise properly'] },
  rent: { who: 'landlord', msgs: ['Rent is due Saturday night. $' + RENT + '.'], opts: [{ say: 'It will be there.', then: 'rentA' }, { say: null }] },
  rentA: { who: 'landlord', msgs: ['Thank you.'] },
  rentShort: { who: 'landlord', msgs: G => ['You have until tonight. It is $' + RENT + ' and I can\'t hold the flat.'] },
  saturday: { who: 'tanmay', msgs: ['saturday. you, me, the mexican place?'], opts: [
    { say: 'yesss. tacos', then: 'satA', fx: G => { G.mem.sat = 'out'; } }, { say: 'can\'t. rent is due that night', then: 'satB', fx: G => { G.mem.sat = 'in'; } }, { say: 'ask me friday', then: 'satC', fx: G => { G.mem.satAsk = true; } }, { say: null }] },
  satA: { who: 'tanmay', msgs: ['7. i\'ll drive', 'your half is about $22. worth it'] }, satB: { who: 'tanmay', msgs: ['then i cook. your kitchen, my dal', '7. bring an appetite'] }, satC: { who: 'tanmay', msgs: ['i will'] },
  friday: { who: 'tanmay', msgs: ['it\'s friday miss. saturday?'], opts: [{ say: 'yesss. tacos', then: 'satA', fx: G => { G.mem.sat = 'out'; } }, { say: 'stay in. you cook', then: 'satB', fx: G => { G.mem.sat = 'in'; } }, { say: null, fx: G => love(G, -1) }] },
  stoodUp: { who: 'tanmay', msgs: ['waited 20 minutes miss', 'going home'] },
  missedChai: { who: 'tanmay', msgs: ['came by at 4. nobody home', 'simba watched me through the glass'], opts: [
    { say: 'sorry sir. work', then: 'missedA', fx: G => love(G, 1) }, { say: 'text me before you come', then: 'missedB', fx: G => { G.mem.textFirst = true; } }, { say: null }] },
  missedA: { who: 'tanmay', msgs: ['i know. tomorrow'] }, missedB: { who: 'tanmay', msgs: ['fair. texting first from now on 🫡'] },
  onMyWay: { who: 'tanmay', msgs: ['on my way at 4. you home?'], patience: 28, opts: [{ say: 'yes come', then: 'onMyWayA', fx: G => { G.d.tYes = true; } }, { say: 'not today', then: 'onMyWayB' }, { say: null, then: 'onMyWayC' }] },
  onMyWayA: { who: 'tanmay', msgs: ['leaving now'] }, onMyWayB: { who: 'tanmay', msgs: ['ok. tomorrow'] }, onMyWayC: { who: 'tanmay', msgs: ['no answer. staying put miss'] },
  warn: { who: 'work', msgs: G => ['That is warning ' + G.warn + ' of 3 this week.'] },
  sleep: { who: 'tanmay', msgs: ['go to sleep miss'], opts: [{ say: '5 more minutes', then: 'sleepA' }, { say: 'going sir', then: 'sleepB', fx: G => love(G, 1) }, { say: null }] },
  sleepA: { who: 'tanmay', msgs: ['i\'ve heard that one'] }, sleepB: { who: 'tanmay', msgs: ['goodnight 🫡'] },
  meet: { who: 'tanmay', msgs: ['taurus wants to meet the cats', 'he told me himself'], opts: [{ say: 'bring him tomorrow at 11', then: 'meetA', fx: G => { G.mem.meetDay = G.day + 1; } }, { say: 'not yet sir', then: 'meetB' }, { say: null }] },
  meetA: { who: 'tanmay', msgs: ['he\'ll wear the good collar', 'be home at 11 miss'] }, meetB: { who: 'tanmay', msgs: ['he\'ll wait'] },
  oncall: { who: 'work', msgs: ['Something is down. Can you take a call at 6? Twenty minutes.'], patience: 60, opts: [{ say: 'On it.', then: 'oncallA', fx: G => { G.money += 20; G.ledger.push({ amt: 20, what: 'On call', day: G.day }); G.sleep = Math.max(0, G.sleep - 4); } }, { say: null, fx: G => { G.warn++; } }] }, oncallA: { who: 'work', msgs: ['Thanks. $20 on this week\'s pay.'] },
  // ---- his side: Bethany texts him ----
  h_morning: { who: 'bethany', msgs: ['hiiii', 'chai at 4? i\'m making it this time'], opts: [{ say: 'yes ma\'am 🫡. i\'ll bring biscuits', then: 'h_morningA', fx: G => love(G, 1) }, { say: 'is it safe', then: 'h_morningB' }, { say: null, then: 'h_morningC' }] },
  h_morningA: { who: 'bethany', msgs: ['the GOOD biscuits', 'you know which'] }, h_morningB: { who: 'bethany', msgs: ['hahaha rude', 'come and find out sir'] }, h_morningC: { who: 'bethany', msgs: ['sir???'] },
  h_monday: { who: 'bethany', msgs: ['how\'s monday sir'], opts: [{ say: 'long. the printer and i are not speaking', then: 'h_mondayA', fx: G => love(G, 1) }, { say: 'surviving. you?', then: 'h_mondayB' }, { say: null }] },
  h_mondayA: { who: 'bethany', msgs: ['hahahaha', 'tell me at 4'] }, h_mondayB: { who: 'bethany', msgs: ['my feet hurt. tell you at 4'] },
  h_dogs: { who: 'bethany', msgs: ['do tyson and taurus like cats', 'asking for five reasons'], opts: [{ say: 'they\'ve never met one', then: 'h_dogsA', fx: G => { G.mem.meet = 1; } }, { say: 'they like everyone i like', then: 'h_dogsB', fx: G => love(G, 1) }, { say: null }] },
  h_dogsA: { who: 'bethany', msgs: ['we should fix that', 'slowly. simba first'] }, h_dogsB: { who: 'bethany', msgs: ['smooth sir'] },
  h_sat: { who: 'bethany', msgs: ['saturday?? tacos???'], opts: [{ say: 'yesss. 7. i\'ll drive', then: 'h_satA', fx: G => { G.mem.sat = 'out'; } }, { say: 'i cook. your kitchen', then: 'h_satB', fx: G => { G.mem.sat = 'in'; } }, { say: null, fx: G => love(G, -1) }] },
  h_satA: { who: 'bethany', msgs: ['wearing the cardigan', 'don\'t be late sir'] }, h_satB: { who: 'bethany', msgs: ['you\'re washing up too'] },
  h_late: { who: 'bethany', msgs: ['it\'s 4:30', 'the chai is getting cold sir'], on: G => { G.mem.late = G.day; }, opts: [{ say: 'on my way', then: 'h_lateA' }, { say: 'stuck at work. sorry miss', then: 'h_lateB', fx: G => love(G, 1) }, { say: null }] },
  h_lateA: { who: 'bethany', msgs: ['run'] }, h_lateB: { who: 'bethany', msgs: ['tomorrow then'] },
  h_sleep: { who: 'bethany', msgs: ['are you still up'], opts: [{ say: 'no', then: 'h_sleepA', fx: G => love(G, 1) }, { say: null }] }, h_sleepA: { who: 'bethany', msgs: ['liar. goodnight sir'] },
};
// When each conversation starts. key: once (default), 'day' (once a day) or a function that makes the key.
const HER = G => G.who !== 'tanmay', HIS = G => G.who === 'tanmay';
const STARTS = [
  ['morning1', G => HER(G) && G.day === 1 && m(G) >= 630],
  ['monday', G => HER(G) && G.day === 2 && m(G) >= 760],
  ['said4', G => HER(G) && G.mem.promised4 === G.day && G.d.tMissed],
  ['mumDinner', G => HER(G) && G.day === 2 && m(G) >= 1200],
  ['hoodie', G => HER(G) && G.d.caliShut && !G.d.caliFound && m(G) >= 555],
  ['caliFound', G => HER(G) && G.d.caliFound],
  ['caseOpen', G => HER(G) && G.case && G.case.state === 'open' && G.case.obs.length > 0],
  ['caseFull', G => HER(G) && G.cases.treats === 'full' && G.case && G.day > G.case.day && m(G) >= 600],
  ['caseWrong', G => HER(G) && G.case && G.case.state === 'done' && G.case.answer && G.case.answer[0] !== 'cali' && G.day > G.case.day && m(G) >= 600],
  ['rent', G => G.day === 5 && m(G) >= 540],
  ['rentShort', G => dow(G.day) === 6 && m(G) >= 600 && G.money < RENT, 'day'],
  ['saturday', G => HER(G) && !G.mem.sat && !G.mem.satAsk && ((G.day === 5 && m(G) >= 1110) || (G.day === 6 && m(G) >= 600))],
  ['friday', G => HER(G) && G.day === 6 && m(G) >= 1080 && G.mem.satAsk && !G.mem.sat],
  ['missedChai', G => HER(G) && G.d.tMissed && !G.mem.textFirst && G.mem.promised4 !== G.day, 'day'],
  ['stoodUp', G => HER(G) && G.mem.stood === G.day, 'day'],
  ['onMyWay', G => HER(G) && G.mem.textFirst && m(G) >= 920 && m(G) < 950 && !G.d.tHere, 'day'],
  ['warn', G => G.warn > (G.mem.warnTold || 0), G => 'warn:' + G.day + ':' + G.warn],
  ['sleep', G => HER(G) && G.sleep < 20 && m(G) >= 1260 && G.day >= 2, G => 'sleep:' + Math.floor((G.day - 1) / 7)],
  ['meet', G => HER(G) && Math.min(G.dogs.tyson, G.dogs.taurus) >= 50 && G.love >= 50 && !G.met && m(G) >= 600],
  ['oncall', G => G.career === 'tech' && [1, 2, 3, 4, 5].includes(dow(G.day)) && G.day % 3 === 0 && m(G) >= 1050 && m(G) < 1110, 'day'],
  ['h_morning', G => HIS(G) && G.day === 1 && m(G) >= 630],
  ['h_monday', G => HIS(G) && G.day === 2 && m(G) >= 760],
  ['h_dogs', G => HIS(G) && G.day === 3 && m(G) >= 540],
  ['h_sat', G => HIS(G) && !G.mem.sat && ((G.day === 5 && m(G) >= 1110) || (G.day === 6 && m(G) >= 600))],
  ['h_late', G => HIS(G) && m(G) >= 990 && m(G) < 1080 && !G.d.withT && dow(G.day) !== 6, 'day'],
  ['h_sleep', G => HIS(G) && G.sleep < 20 && m(G) >= 1260 && G.day >= 2, G => 'h_sleep:' + Math.floor((G.day - 1) / 7)],
];
export const newPhone = () => ({ log: {}, wait: {}, sent: [], unread: {} });
function deliver(G, id) { const n = N[id], P = G.phone, msgs = typeof n.msgs === 'function' ? n.msgs(G) : n.msgs, log = P.log[n.who] = P.log[n.who] || [], out = [];
  for (const text of msgs) { const e = { text, day: G.day, min: G.min }; log.push(e); out.push(e); } if (msgs.length) P.unread[n.who] = (P.unread[n.who] || 0) + msgs.length;
  if (n.opts) { P.wait[n.who] = { id, at: G.min, day: G.day }; if (!msgs.length) P.unread[n.who] = (P.unread[n.who] || 0) + 1; } if (id === 'warn') G.mem.warnTold = G.warn; if (n.on) n.on(G); return out; }
// what she can say right now in a thread
export function options(G, who) { const w = G.phone.wait[who]; if (!w) return null; return N[w.id].opts.map((o, i) => ({ i, say: o.say, ok: !o.if || o.if(G) })).filter(o => o.ok); }
// she picks an option. Returns the messages that come back.
export function reply(G, who, i) { const P = G.phone, w = P.wait[who]; if (!w) return []; const o = N[w.id].opts[i]; delete P.wait[who];
  if (o.say) (P.log[who] = P.log[who] || []).push({ me: true, text: o.say, day: G.day, min: G.min }); if (o.fx) o.fx(G); return o.then ? deliver(G, o.then) : []; }
// called as time passes. Returns [{ who, text }] for each new message, for the banner.
export function poll(G) { const P = G.phone, news = []; if (G.warn < (G.mem.warnTold || 0)) G.mem.warnTold = G.warn;
  for (const who of Object.keys(P.wait)) { const w = P.wait[who], n = N[w.id]; if (n.drop && n.drop(G)) { delete P.wait[who]; continue; } if (w.day < G.day || G.min - w.at >= (n.patience || 240)) { const i = n.opts.findIndex(o => o.say === null); if (i >= 0) for (const e of reply(G, who, i)) news.push({ who, text: e.text }); else delete P.wait[who]; } }
  for (const [id, when, key] of STARTS) { if (G.liveNow && (N[id].who === 'tanmay' || N[id].who === 'bethany')) continue;   // the real one is playing: the game does not text for them
    const k = typeof key === 'function' ? key(G) : key === 'day' ? id + ':' + G.day : id; if (P.sent.includes(k) || !when(G)) continue; const who = N[id].who, w = P.wait[who];
    if (w) { const fresh = w.day === G.day && G.min - w.at < 20, mine = !(typeof N[id].msgs === 'function' || N[id].msgs.length); if (fresh || mine) continue; const i = N[w.id].opts.findIndex(o => o.say === null); if (i >= 0) for (const e of reply(G, who, i)) news.push({ who, text: e.text }); else delete P.wait[who]; }
    P.sent.push(k); const out = deliver(G, id); for (const e of out) news.push({ who: N[id].who, text: e.text }); if (!out.length) news.push({ who: N[id].who, text: null }); }
  return news; }
export const unread = G => Object.values(G.phone.unread).reduce((a, b) => a + b, 0);
// the list app: what is running low at home
// what a delivery would bring: one of each thing that is running low
export function orderCart(G) { const s = G.stock, c = {}; if (s.meals < 2) c.meals = 1; if (G.who === 'tanmay') { if (s.dogFood < 2) c.dogFood = 1; if (s.dogTreats < 1) c.dogTreats = 1; } else { if (s.catFood < 2) c.catFood = 1; if (s.chai < 1) c.chai = 1; if (s.treats < 1 && !(G.case && G.case.state === 'open')) c.treats = 1; if (s.ice < 1) c.ice = 1; } return c; }
export function shopping(G) { const s = G.stock, out = []; if (G.who === 'tanmay') { if (s.meals < 2) out.push('Groceries. ' + s.meals + ' meals left'); if (s.dogFood < 2) out.push('Dog food. ' + s.dogFood + ' feeds left'); if (s.dogTreats < 1) out.push('Dog biscuits. None left'); return out; } if (s.meals < 2) out.push('Groceries. ' + s.meals + ' meals left'); if (s.catFood < 2) out.push('Cat food. ' + s.catFood + ' feeds left'); if (s.chai < 1) out.push('Milk and tea. None left'); if (s.treats < 1 && !(G.case && G.case.state === 'open')) out.push('Cat treats. None left'); if (s.ice < 1) out.push('Ice cream, for Saki. None left'); return out; }
// the calendar app: what today and the week hold
export function agenda(G) { const d = G.d, j = JOBS[G.career], dw = dow(G.day), out = [], mm = m(G);
  const on = j.days.includes(dw) && !G.injury; out.push([on ? (j.home && j.home.includes(dw) ? 'Work from home, 8 hours' : j.flex ? 'Office, 8 hours, start 7 to 11 am' : 'Work ' + clock(j.start) + ' to ' + clock(j.end)) : 'Day off', on ? (d.worked ? 'done' : '') : '']);
  if (G.who === 'tanmay') out.push(['Feed the dogs, morning', d.dogAM ? 'done' : mm < 720 ? '' : 'missed'], ['Walk the dogs', d.walked ? 'done' : ''], ['Chai at Bethany\'s, 4 pm', d.withT ? 'done' : ''], ['Feed the dogs, evening', d.dogPM ? 'done' : '']);
  else out.push(['Feed the cats, morning', d.fedAM ? 'done' : mm < 720 ? '' : 'missed'], ['Chai with Tanmay, 4 pm', d.withT ? 'done' : d.tMissed ? 'missed' : ''], ['Feed the cats, evening', d.fedPM ? 'done' : '']);
  if (G.case && G.case.state === 'open') out.push(['The treat bag: your answer', G.day > G.case.day ? 'tonight' : 'by tomorrow night']);
  if (G.mem.sat && dw <= 6) out.push([G.who === 'tanmay' ? (G.mem.sat === 'out' ? 'Tacos with Bethany, Saturday 7 pm. Be at her flat' : 'Cook at Bethany\'s, Saturday 7 pm. Be at her flat') : G.mem.sat === 'out' ? 'Dinner out with Tanmay, Saturday 7 pm' : 'Tanmay cooks at yours, Saturday 7 pm', dw === 6 ? 'tonight' : '']);
  out.push(['Rent, $' + RENT, dw === 6 ? 'tonight' : 'Saturday night']); return out; }
