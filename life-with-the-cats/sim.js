// The rules of a day at home: the clock, her needs, money, the cats, Tanmay, work and rent.
// Nothing is drawn in here. Every function changes the game state G and returns the text to show.
import { HISTORY } from './history.js';
export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], DAYNAME = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const RENT = 360, CATS = ['simba', 'macy', 'saki', 'floppy', 'cali'];
export const CATNAME = { simba: 'Simba', macy: 'Macy', saki: 'Saki', floppy: 'Floppy', cali: 'Cali' };
// days: 0 = Sunday. The week runs Sunday to Saturday and rent is due on Saturday night.
export const JOBS = {
  nurse: { name: 'Nurse', days: [1, 2, 4], start: 420, end: 1140, pay: 200, tire: 72, wake: 345, did: 'Twelve hours on the ward.' },
  baker: { name: 'Baker', days: [1, 2, 3, 4, 5, 6], start: 240, end: 720, pay: 80, tire: 46, wake: 180, bread: 1, did: 'Eight hours at the ovens. You brought a loaf home.' },
  sports: { name: 'Sports player', days: [1, 2, 3, 4, 5], start: 480, end: 780, pay: 190, tire: 40, wake: 405, hungry: 1.3, did: 'Five hours of training.' },
  tech: { name: 'Tech', days: [1, 2, 3, 4, 5], start: 540, end: 1020, pay: 150, tire: 48, wake: 420, flex: 1, home: [3, 5], did: 'Eight hours at the office.' },
};
export const SHOP = [
  { id: 'meals', name: 'Groceries for three meals', add: 3, price: 18 },
  { id: 'catFood', name: 'Cat food, four feeds', add: 4, price: 14 },
  { id: 'chai', name: 'Milk and tea, four pots', add: 4, price: 6 },
  { id: 'treats', name: 'Cat treats, bag of six', add: 6, price: 5 },
  { id: 'ice', name: 'Vanilla ice cream, four scoops', add: 4, price: 6 },
  { id: 'dogTreats', name: 'Dog biscuits, box of eight', add: 8, price: 6 },
  { id: 'dogFood', name: 'Dog food, four feeds', add: 4, price: 16 },
  { id: 'onion', name: 'Onions, bag of four', add: 4, price: 3 }, { id: 'tomato', name: 'Tomatoes, four', add: 4, price: 4 }, { id: 'potato', name: 'Potatoes, bag of four', add: 4, price: 3 }, { id: 'eggs', name: 'Eggs, half a dozen', add: 6, price: 4 },
  { id: 'rice', name: 'Rice, four cups', add: 4, price: 5 }, { id: 'lentils', name: 'Lentils, four cups', add: 4, price: 5 }, { id: 'pasta', name: 'Pasta, four portions', add: 4, price: 4 }, { id: 'spices', name: 'Spice box, ten pinches', add: 10, price: 6 } ];
// ---- cooking from a recipe. Each dish needs things; whatever came out of the garden is used first; the rest comes from the shop. ----
export const FOODS = { onion: ['onion', 'onions'], tomato: ['tomato', 'tomatoes'], potato: ['potato', 'potatoes'], eggs: ['egg', 'eggs'], rice: ['cup of rice', 'cups of rice'], lentils: ['cup of lentils', 'cups of lentils'], pasta: ['portion of pasta', 'portions of pasta'], spices: ['pinch of spice', 'pinches of spice'], chilli: ['chilli', 'chillies'], herbs: ['sprig of coriander', 'sprigs of coriander'], mint: ['sprig of mint', 'sprigs of mint'], ginger: ['piece of ginger', 'pieces of ginger'] };
export const GROWN = ['tomato', 'onion', 'potato', 'chilli', 'herbs', 'mint', 'ginger'];   // what the garden can give
export const DISHES = {
  eggrice: { name: 'Egg fried rice', needs: { rice: 1, eggs: 2, onion: 1 }, t: 20, food: 58, text: 'Rice and two eggs in the big pan. The onion is cut too big.' },
  omelette: { name: 'Masala omelette', needs: { eggs: 2, onion: 1, chilli: 1 }, t: 15, food: 46, text: 'Two eggs with onion and green chilli. It folds on the second try.' },
  tomrice: { name: 'Tomato rice', needs: { rice: 1, tomato: 2, onion: 1, spices: 1 }, t: 35, food: 66, text: 'The tomatoes cook down into the rice. The pan will need soaking.' },
  aloo: { name: 'Potato curry', needs: { potato: 2, onion: 1, tomato: 1, spices: 1 }, t: 40, food: 70, text: 'Potatoes in a thin red gravy. You eat it with a spoon.' },
  pasta: { name: 'Tomato pasta', needs: { pasta: 1, tomato: 2, onion: 1 }, t: 25, food: 60, text: 'Pasta, with the tomatoes cooked soft. There is enough sauce left for bread tomorrow.' },
  khichdi: { name: 'Khichdi', needs: { rice: 1, lentils: 1, spices: 1, ginger: 1 }, t: 35, food: 72, health: 6, text: 'Rice and lentils in one pot, soft enough to eat when you are ill.', how: 'Borrow the cookbook from the library.', open: G => !!G.mem.cookbook },
  chillipot: { name: 'Chilli potatoes', needs: { potato: 2, chilli: 2, onion: 1, spices: 1 }, t: 30, food: 64, text: 'Potatoes fried until the edges catch, with more chilli than you meant.', how: 'Cook with Tanmay at his place once.', open: G => !!G.mem.cookedT },
  huevos: { name: 'Lupita\'s eggs and rice', needs: { rice: 1, eggs: 2, tomato: 1, chilli: 1 }, t: 25, food: 68, text: 'Rice, a fried egg on top and a tomato sauce that Lupita would call a first attempt.', how: 'Eat at Casa Lupita twice.', open: G => (G.mem.lupita || 0) >= 2 },
  biryani: { name: 'Vegetable biryani', needs: { rice: 2, onion: 2, tomato: 1, potato: 1, spices: 2, mint: 1 }, t: 60, food: 95, two: 2, text: 'It takes an hour and every pan you own. The rice comes out in two colours.', how: 'Get friendly with Farid at the market.', open: G => frStage((G.fr || {}).farid || 0) >= 2 } };
const nm = (k, n) => n + ' ' + FOODS[k][n === 1 ? 0 : 1];
// every dish, with what it needs and what is missing
export function dishList(G) { const st = G.stock, fr = G.fresh || {}; return Object.keys(DISHES).map(id => { const D = DISHES[id], open = !D.open || D.open(G), needs = Object.keys(D.needs).map(k => ({ k, need: D.needs[k], have: st[k] || 0, grown: Math.min(D.needs[k], fr[k] || 0), text: nm(k, D.needs[k]) })), missing = needs.filter(q => q.have < q.need).map(q => nm(q.k, q.need - q.have)); return { id, name: D.name, t: D.t, open, how: D.how || '', needs, missing, can: open && !missing.length }; }); }
export function cookDish(G, id, give) { const D = DISHES[id], L = dishList(G).find(q => q.id === id); if (!D || !L || !L.open) return { t: 0, text: 'You do not know how to make that yet.' }; if (L.missing.length) return { t: 0, text: 'For ' + D.name.toLowerCase() + ' you still need ' + L.missing.join(', ') + '. Banerjee\'s sells it, and so does the market.' };
  if (G.who !== 'tanmay' && !G.d.macyBeg && give === undefined) return { ask: 'macyBeg', dish: id, text: 'You start on the ' + D.name.toLowerCase() + '. Macy is standing on your foot with her front paws on the cupboard.' };
  G.fresh = G.fresh || {}; const grown = []; for (const k of Object.keys(D.needs)) { const n = D.needs[k], f = Math.min(n, G.fresh[k] || 0); G.stock[k] -= n; if (f) { G.fresh[k] -= f; grown.push(FOODS[k][1]); } }
  G.d.cooked = true; G.mem.dishes = G.mem.dishes || {}; const first = !G.mem.dishes[id]; G.mem.dishes[id] = (G.mem.dishes[id] || 0) + 1; G.hunger = cl(G.hunger + D.food + (grown.length ? 8 : 0)); if (D.health) G.health = cl(G.health + D.health); let text = D.text;
  if (give !== undefined) { G.d.macyBeg = true; note(G, 'macy:beg'); if (give) { gain(G, 'macy', 5); G.d.macyTreats++; text = 'You give Macy a piece first. ' + text; } else { gain(G, 'macy', -1); text = 'Macy keeps her paws on the cupboard the whole time. ' + text; } }
  if (grown.length) text += ' The ' + grown.join(' and the ') + ' came from the garden.'; const withT = G.who !== 'tanmay' && (G.d.tHere || G.liveT), withB = G.who === 'tanmay' && G.liveT;
  if (withT || withB) { G.d.withT += D.t; if (!G.d.dishT) { G.d.dishT = true; G.love = cl(G.love + (D.two || 1)); } text += withT ? ' Tanmay eats the other half and scrapes the pan.' : ' Bethany eats the other half.'; }
  if (first) text += ' That is the first time you have made it.'; return { t: D.t, text, dish: id }; }
const cl = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
// every change to her money goes through here, so the bank app can list it
export const newGarden = () => Array.from({ length: 6 }, () => ({ crop: null, g: 0, water: 0, weeds: false, dry: 0 }));
export function cash(G, amt, what) { G.money += amt; if (G.wk) { if (amt > 0) G.wk.earned += amt; else G.wk.spent -= amt; } (G.ledger = G.ledger || []).push({ amt, what, day: G.day }); if (G.ledger.length > 16) G.ledger.shift(); }
export const dow = day => (day - 1) % 7;
export function clock(min) { const m = ((Math.floor(min) % 1440) + 1440) % 1440, h = Math.floor(m / 60), mm = m % 60; return ((h + 11) % 12 + 1) + ':' + String(mm).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); }
const fresh = () => ({ fedAM: false, fedPM: false, worked: false, blocks: 0, chai: 0, withT: 0, talk: 0, sat: false, macyTreats: 0, macyBeg: false, simbaAsked: false, simbaOut: 0, simbaLeft: 0, tap: false, tHere: false, tCame: false, tMissed: false, tYes: false, tStay: false, cooked: false, dated: false, dog: {}, dogAM: false, dogPM: false, walked: false, caliShut: false, caliFound: false, rested: 0, cat: Object.fromEntries(CATS.map(c => [c, { n: 0, held: 0 }])) });
export function newGame(career, who = 'bethany') { const G = newGame0(career); G.who = who; if (who === 'tanmay') { G.trust = { simba: 35, macy: 45, saki: 30, floppy: 55, cali: 50 }; G.dogs = { tyson: 70, taurus: 70 }; G.stock.dogFood = 4; G.stock.dogTreats = 4; G.stock.treats = 2; } return G; }
function newGame0(career) {
  return { v: 3, career, notes: [], case: null, cases: {}, mem: {}, ledger: [], phone: { log: {}, wait: {}, sent: [], unread: {} }, day: 1, min: 480, money: 120, sleep: 95, hunger: 55, health: 90, love: 40, trust: { simba: 50, macy: 50, saki: 40, floppy: 60, cali: 55 },
    stock: { meals: 3, catFood: 4, chai: 2, treats: 3, ice: 0, dogTreats: 0, dogFood: 0, mint: 0, herbs: 0, chilli: 0, catnip: 0, flowers: 0, berries: 0, ginger: 0, onion: 2, tomato: 1, potato: 0, eggs: 2, rice: 2, lentils: 0, pasta: 1, spices: 4 }, fresh: {}, garden: newGarden(), wk: null, reports: [], dogs: { tyson: 0, taurus: 0 }, npc: {}, owned: null, seen: {}, warn: 0, injury: 0, rewinds: 0, macyDiet: 0, d: fresh() };
}
// home: today is a day worked from home. homeOk: the desk at home can be used today (for Tanmay that is any work day in a job that has home days).
export function workInfo(G) { const j = JOBS[G.career], dw = dow(G.day), on = j.days.includes(dw) && !G.injury, home = on && !!j.home && j.home.includes(dw); return { j, on, done: G.d.worked, home, homeOk: on && !!j.home && (home || G.who === 'tanmay') }; }
export function today(G) { const w = workInfo(G); if (G.injury) return 'Injured. No training today'; if (!w.on) return 'Day off'; if (w.done) return 'Work done for today';
  if (w.home || (w.homeOk && G.d.blocks)) return 'Working from home: ' + G.d.blocks * 2 + ' of 8 hours done at the desk'; if (w.homeOk) return 'Work today: the office by 11 am, or the desk at home'; if (w.j.flex) return 'Office today. Start any time from 7 to 11 am'; return 'Shift ' + clock(w.j.start) + ' to ' + clock(w.j.end); }

// time passes. Returns the things that happened on the way: 'tArrive', 'tLeave', 'simbaBack', 'slot', 'collapse'.
export function tick(G, mins, o = {}) { const ev = [], a = G.min, b = a + mins, j = JOBS[G.career]; G.min = b;
  if (!o.noDrain) { G.sleep = cl(G.sleep - mins * 0.083); G.hunger = cl(G.hunger - mins * 0.139 * (j.hungry || 1)); }
  G.health = cl(G.health + mins / 60 * (G.sleep < 15 || G.hunger < 15 ? -8 : 2));
  const cross = t => a < t && b >= t; if (cross(540) && G.mayor) cash(G, 8, 'Mayor\'s allowance');
  const his = G.who === 'tanmay';
  if (cross(950) && !his) { if (o.live) ev.push('tLive'); else if (o.withT) G.d.tStay = true; else if (G.mem.textFirst && !G.d.tYes) G.d.tStay = true; else if (o.away) G.d.tMissed = true; else { G.d.tHere = true; G.d.tCame = true; ev.push('tArrive'); if (G.mem.biscuits === G.day) { G.hunger = cl(G.hunger + 10); ev.push('biscuits'); } } }
  if (cross(1140) && dow(G.day) === 6 && G.mem.sat && !G.d.dated && !o.away) ev.push('date');
  if (cross(1080) && G.d.tHere) { G.d.tHere = false; ev.push('tLeave'); }
  if (G.d.simbaOut && b >= G.d.simbaOut && !o.away) { G.d.simbaOut = 0; ev.push('simbaBack'); }
  if (cross(870) && !his && G.day >= 4 && !G.case && !G.cases.treats && !G.d.caliShut) { G.case = { id: 'treats', day: G.day, state: 'open', obs: [], heard: !o.away, simbaAlibi: G.d.simbaOut > 0, simbaLeft: G.d.simbaLeft }; G.stock.treats = 0; ev.push('caseStart'); }
  if (cross(720) || cross(1020)) ev.push('slot');
  if (G.order && b >= G.order.at && !G.order.left) { if (o.away && !his) G.order.left = true; else { for (const k of Object.keys(G.order.cart)) G.stock[k] += G.order.cart[k] * SHOP.find(q => q.id === k).add; G.order = null; G.mem.box = Math.min(2, (G.mem.box || 0) + 1); ev.push('delivery'); } }
  if (b >= 1560) ev.push('collapse');
  return ev; }
const act = (G, who) => { const c = G.d.cat[who], k = c.n < 3 ? 1 : 0.34; c.n++; G.seen[who] = G.day; return k; };
const gain = (G, who, v, k = 1) => { G.trust[who] = cl(G.trust[who] + (v > 0 ? Math.max(1, Math.round(v * k * 0.6)) : v)); };

// ---------- the cats ----------
const LINES = {
  pet: { t: 10,
    simba: [3, 'He pushes his head into your hand, then looks back at the door.'],
    macy: [3, 'You rub her belly. Her claws catch in your sleeve and she cannot get them out. You unhook her.'],
    saki: [3, 'You hold out a finger first. She sniffs it and lets you stroke her head. Her meow is very quiet.'],
    floppy: [4, 'He rolls over and goes limp. His eyes get big when you look at him.'],
    cali: [5, 'She comes to you and is purring before you touch her.'] },
  brush: { t: 15,
    simba: [1, 'He puts up with four strokes and walks off.'],
    macy: [2, 'She rolls onto her back, so you can only brush her belly.'],
    saki: [6, 'She turns to give you her other side. She could do this all day.'],
    floppy: [3, 'He lies there. You could brush him for an hour.'],
    cali: [3, 'She leans on the brush so hard she falls over.'] },
  hold: { t: 15,
    simba: [4, 'He lets you hold him against your shoulder. After a minute he stiffens, drops down and goes to the door.'],
    macy: [2, 'She is heavier than last month. She sniffs your pockets for food.'],
    saki: [-2, 'She goes stiff and looks away. You put her down and she washes the spot you touched.'],
    floppy: [5, 'You carry him around upside down. He does not care. He is purring.'],
    cali: [4, 'She tucks her head under your chin and stays there.'] },
  treat: { t: 5,
    simba: [3, 'He takes it from your hand and carries it to the door mat to eat.'],
    macy: [6, 'It is gone before your hand is open. She checks your other hand, then the floor.'],
    saki: [0, 'She sniffs it and leaves it on the floor. Macy has it within the minute.'],
    floppy: [3, 'He eats it lying down.'],
    cali: [3, 'She takes it up the cat tree, away from Macy.'] },
  wand: { t: 20,
    simba: [4, 'He chases the feather twice across the room and then runs it into the door.'],
    macy: [4, 'She catches the feather and cannot let go. Her claws are stuck in it.'],
    saki: [0, 'She watches the feather go past. She does not move.'],
    floppy: [3, 'He bats at it from where he is lying. He does not get up.'],
    cali: [5, 'She stalks it the way she stalks lizards, low, from behind the sofa.'] },
  tease: { t: 5,
    simba: [-1, 'You put your foot in front of the door. He walks around it and sits down again.'],
    macy: [1, 'You hide the treat bag behind your back. She goes round you to find it. Her tail is up the whole time.'],
    saki: [-5, 'You ruffle her fur the wrong way. She gets down and leaves the room.'],
    floppy: [1, 'You put a sock on his head. He leaves it there.'],
    cali: [-1, 'You meow at her. She looks at you for a long time.'] },
};
export const CAT_ACTS = [['pet', 'Pet', 10], ['brush', 'Brush', 15], ['hold', 'Pick up and hold', 15], ['treat', 'Give a treat', 5], ['wand', 'Wand toy', 20], ['tease', 'Tease', 5]];
export function catAct(G, who, a) {
  if (a === 'ice') { if (G.stock.ice < 1) return { text: 'There is no ice cream in the freezer.', t: 0 }; G.stock.ice--; note(G, 'saki:ice'); gain(G, 'saki', 6, act(G, 'saki')); return { text: 'She licks the spoon clean, slowly, then cleans her whiskers.', t: 5 }; }
  if (a === 'treat' && G.stock.treats < 1) return { text: 'The treat bag is empty.', t: 0 };
  if (G.trust[who] < 25 && a !== 'treat') return { text: CATNAME[who] + ' gets up and moves away before you reach ' + (who === 'simba' || who === 'floppy' ? 'him' : 'her') + '.', t: 2 };
  const L = LINES[a], k = act(G, who); let [v, text] = L[who], tn = ''; note(G, who + ':' + (a === 'pet' || a === 'brush' ? 'coat' : a));
  if (a === 'treat') { G.stock.treats--; if (who === 'macy' || who === 'saki') { G.d.macyTreats++; if (G.d.macyTreats >= 3) { text += ' That is her third today. The vet put her on a diet in the spring.'; tn = nudge(G, 'macy', -1); } } }
  if (a === 'hold' && who === 'simba') { if (G.d.cat.simba.held++) { v = -3; text = 'He twists out of your arms before you have him. He has had his minute for today.'; } }
  if (a === 'tease' && who === 'saki') { G.d.sakiLeft = true; tn = nudge(G, 'saki', -2); }
  if (a === 'hold' && who === 'saki') { if (traitLv(G, 'saki') === 1) { v = 3; text = 'She lets you lift her and stays for a slow count of ten before she wants down.'; } else tn = nudge(G, 'saki', -1); }
  if (a === 'wand' && who === 'cali') tn = nudge(G, 'cali', 1);
  gain(G, who, v, k); if (a === 'brush') (G.mem.brush = G.mem.brush || {})[who] = G.day; if ((a === 'wand' || a === 'tease') && G.min % 1440 >= 1080) G.mem.playedEve = G.day;
  if (v > 0 && SK_OF[a]) G.trust[who] = cl(G.trust[who] + Math.min(2, skillLv(G, SK_OF[a])));
  return { text: text + catGot(G, who, a) + skillUp(G, a) + tn, t: L.t, moved: a === 'tease' && who === 'saki' ? 'saki' : a === 'hold' && who === 'simba' ? 'simba' : null }; }
export function simbaDoor(G, yes, quiet) { if (yes) { gain(G, 'simba', 5); G.d.simbaOut = G.min + 140 + (G.day * 37) % 50; G.d.simbaLeft = G.min; G.npc.simbaOut = (G.npc.simbaOut || 0) + 1; G.d.cat.simba.n++; G.seen.simba = G.day; note(G, 'simba:out'); return { text: 'He is out before the door is fully open.' + (quiet ? '' : nudge(G, 'simba', 1)), t: 2 }; }
  let more = ''; if (!G.d.simbaAsked) { G.d.simbaAsked = true; gain(G, 'simba', -1); more = nudge(G, 'simba', -1); } return { text: 'He stays where he is and keeps looking at the handle.' + more, t: 1 }; }
export function feed(G) { const m = G.min % 1440, am = m < 720, pm = m >= 960;
  if (!am && !pm) return { text: G.d.fedAM ? 'They were fed this morning. The next feed is after four.' : 'It is past noon. The morning feed is missed, and the next one is after four.', t: 0 };
  if ((am && G.d.fedAM) || (pm && G.d.fedPM)) return { text: 'The bowls still have food in them.', t: 0 };
  if (G.stock.catFood < 1) return { text: 'The cat food bag is empty.', t: 0 };
  G.stock.catFood--; if (am) G.d.fedAM = true; else G.d.fedPM = true; const shut = G.d.caliShut && !G.d.caliFound;
  if (!G.d.fedPM || !G.d.fedAM) gain(G, 'macy', 1);
  return { t: 10, text: shut ? 'Four of them come. Cali\'s bowl stays full.' : am ? 'They are at the bowls before the bag is open. Macy finishes first and starts on Saki\'s.' : 'Macy has been sitting by her bowl since five. The others come when they hear the bag.' }; }
export function cook(G, quick, give) {
  if (G.stock.meals < 1) return { text: 'The fridge is empty. The corner shop is a short walk from the front door.', t: 0 };
  if (!quick && !G.d.macyBeg && give === undefined) return { ask: 'macyBeg', text: 'You start cooking. Macy is standing on your foot with her front paws on the cupboard.' };
  G.stock.meals--; if (!quick) G.d.cooked = true; let text = quick ? 'You eat standing at the fridge.' : 'You cook and eat at the counter.';
  if (!quick && give !== undefined) { G.d.macyBeg = true; note(G, 'macy:beg'); if (give) { gain(G, 'macy', 5); G.d.macyTreats++; text = 'You give her a piece. She eats it and stays for more. ' + text; } else { gain(G, 'macy', -1); text = 'She keeps her paws on the cupboard until the pan is empty. ' + text; } }
  if (!quick && G.stock.herbs > 0) { G.stock.herbs--; G.hunger = cl(G.hunger + 10); text += ' Coriander from the garden goes on top.'; }
  G.hunger = cl(G.hunger + (quick ? 30 : 60)); return { text, t: quick ? 10 : 40 }; }
export function cookDal(G) { if (G.stock.meals < 1) return { text: 'The fridge is empty.', t: 0 }; G.stock.meals--; G.d.cooked = true; G.hunger = cl(G.hunger + 80);
  if (G.d.tHere || G.liveT) { G.love = cl(G.love + 2); G.d.withT += 45; return { text: 'You make your mum\'s dal. Tanmay has two bowls and asks for the recipe. You tell him it is not yours to give.', t: 45 }; } return { text: 'You make your mum\'s dal. You soaked the lentils first, as told.', t: 45 }; }
export function dateNight(G) { const out = G.mem.sat === 'out'; G.d.dated = true; G.d.withT += 120; G.hunger = 100; G.mem.sat = null;
  if (G.who === 'tanmay') { if (!out) { G.love = cl(G.love + 5); return { text: 'You cook dal in her kitchen and use every pan she owns. She washes and you dry.', t: 110, fade: 'Saturday, seven o\'clock' }; } if (G.money >= 44) cash(G, -44, 'Dinner out'); G.love = cl(G.love + 6); return { text: 'Tacos at Casa Lupita. You order too much and she takes half of it home in a box.', t: 130, fade: 'Saturday, seven o\'clock' }; }
  if (!out) { G.love = cl(G.love + 5); return { text: 'He cooks dal in your kitchen and uses every pan you own. You wash up together.', t: 110, fade: 'Saturday, seven o\'clock' }; }
  if (G.money < 22) { G.love = cl(G.love + 3); return { text: 'At the Mexican place you count your money under the table. It does not cover your half. He pays and says nothing about it.', t: 130, fade: 'Saturday, seven o\'clock' }; }
  cash(G, -22, 'Dinner out'); G.love = cl(G.love + 6); return { text: 'Tacos at the Mexican place. He orders too much. You split it, $22 each.', t: 130, fade: 'Saturday, seven o\'clock' }; }
export function tap(G) { if (G.d.tap) return { text: 'Macy is still drying off from the last time.', t: 0 }; G.d.tap = true; gain(G, 'macy', 4, act(G, 'macy')); return { text: 'You run the tap. Macy gets under it and stands there with water running off her head.', t: 5 }; }

// ---------- the notebook: what she has seen each cat do. Facts only, no conclusions ----------
export const FACTS = {
  'simba:coat': 'Short orange coat.', 'simba:hold': 'Lets you hold him for about a minute, then wants the door.', 'simba:out': 'Goes out when the door opens and comes back two or three hours later.', 'simba:wand': 'Fast. Runs into the door at the end of a chase.',
  'macy:coat': 'Short white and grey coat.', 'macy:beg': 'Stands with her front paws on the cupboard for food. Does not jump up onto the counter.', 'macy:hold': 'The heaviest of the five.', 'macy:wand': 'Her claws get stuck in things and she cannot unhook them.', 'macy:treat': 'Eats anything, at once.',
  'saki:coat': 'Long black coat, always clean.', 'saki:hold': 'Does not like being picked up.', 'saki:treat': 'Leaves cat treats on the floor.', 'saki:ice': 'Likes ice cream.', 'saki:tease': 'Leaves the room when play gets rough.', 'saki:wand': 'Watches a toy and does not chase it.',
  'floppy:coat': 'Long orange coat.', 'floppy:hold': 'Lets you carry him any way up.', 'floppy:wand': 'Plays lying down. Does not climb.',
  'cali:coat': 'Short coat, black with orange patches.', 'cali:hold': 'The smallest of the five.', 'cali:wand': 'Stalks like a hunter, low, from behind furniture.', 'cali:treat': 'Takes food up the cat tree, away from Macy.', 'cali:shelf': 'Sits by the bookshelf in the afternoon, looking for lizards.' };
export function note(G, k) { if (FACTS[k] && !G.notes.includes(k)) { G.notes.push(k); G.noteNew = true; } }

// ---------- the first case: the treat bag ----------
const OBS = {
  bag: G => 'The treat bag is on the floor by the bookshelf, empty. One bottom corner is chewed through. ' + (G.case.night ? 'It went on the top shelf at ten past six. The robot logged a sound near the bookshelf at half past two in the night.' : 'It was on the top shelf ' + (G.case.heard ? 'until half past two. You heard it fall.' : 'when you left for work.')),
  top: () => 'The top shelf is dusty. There is one line of paw prints in the dust, small ones, and a few short hairs, black and orange.',
  behind: () => 'The books on the top shelf are pushed to one side. In the gap behind them is a lizard\'s tail, with no lizard.',
  lizard: () => 'A small brown lizard is flat against the wall above the bookshelf. It has no tail.',
  macy: () => 'A strip of pink foil is caught on one of her front claws. There are crumbs in her whiskers. She is not asking for food.',
  cali: () => 'There is grey dust on her front paws and her chest. She keeps looking at the wall above the bookshelf.',
  saki: () => 'Her coat is clean and shining. The cushion under her is warm.',
  floppy: () => 'He has a cobweb on one ear and long grey fluff on his back, the kind from under the bed.',
  simba: G => G.case.night ? 'His paws are clean and dry. He was indoors all night.' : G.case.simbaAlibi ? 'There is a leaf on his tail. You let him out at ' + clock(G.case.simbaLeft) + ' and he was still outside at half past two.' : 'His paws are clean and dry. He was indoors all afternoon.' };
export const OBS_PLACE = { bag: 'Floor by the bookshelf', top: 'Top shelf', behind: 'Behind the books', lizard: 'Wall above the bookshelf', macy: 'Macy', cali: 'Cali', saki: 'Saki', floppy: 'Floppy', simba: 'Simba' };
export function caseLook(G, k) { const c = G.case; if (!c || c.state !== 'open') return null; const text = OBS[k](G); if (!c.obs.find(o => o.k === k)) { c.obs.push({ k, day: G.day, min: G.min, text }); G.noteNew = true; } return { text, t: k === 'top' || k === 'behind' ? 5 : 2 }; }
export const CASE_Q = [['Who was up on the top shelf?', CATS.map(c => [c, CATNAME[c]])], ['Who ate the treats?', CATS.map(c => [c, CATNAME[c]])], ['Why did the first cat go up there?', [['treats', 'For the treats'], ['lizard', 'After a lizard'], ['warm', 'To sleep in the warm'], ['away', 'To get away from another cat']]]];
const TRUTH = 'Cali went up the bookshelf after a lizard and knocked the bag off the top. Macy opened it on the floor and ate everything in it.';
export function caseAnswer(G, a1, a2, a3) { const c = G.case, ok = [a1 === 'cali', a2 === 'macy', a3 === 'lizard'], score = ok.filter(Boolean).length, lines = [TRUTH];
  if (score === 3) { gain(G, 'cali', 6); G.treatSafe = true; lines.push('You had all three right. The next bag goes in the cupboard with a door, and you open the window until the lizard leaves.'); }
  else { if (!ok[0]) { gain(G, a1, -6); lines.push('You told ' + CATNAME[a1] + ' off for climbing. ' + CATNAME[a1] + ' kept away from you for the rest of the day.'); }
    if (!ok[1]) { if (a2 !== a1 || ok[0]) gain(G, a2, -4); G.macyDiet++; lines.push('You cut ' + CATNAME[a2] + '\'s food for a day. Macy, who had eaten a whole bag, got her full dinner.'); }
    if (!ok[2]) lines.push('You did not look for a lizard. It is still on the wall.'); lines.push('You had ' + score + ' of 3 right.'); }
  c.state = 'done'; c.answer = [a1, a2, a3]; c.score = score; G.cases.treats = score === 3 ? 'full' : score ? 'part' : 'wrong'; G.lizard = !ok[2]; return { score, lines }; }
function caseMissed(G, lines) { const c = G.case; c.state = 'done'; c.score = 0; G.cases.treats = 'missed'; G.lizard = true; cash(G, -25, 'New lamp'); G.macyDiet++; lines.push('You never worked out the treat bag. ' + TRUTH, 'In the night Cali went up after the lizard again and knocked the lamp off the shelf. A new one was $25.'); }

// ---------- Tanmay ----------
export function chai(G) { if (G.stock.chai < 1) return { text: 'There is no milk for chai.', t: 0 }; G.stock.chai--; G.hunger = cl(G.hunger + 6); G.sleep = cl(G.sleep + 5); G.d.chai++;
  if (!(G.d.tHere || G.liveT)) { if (G.stock.ginger > 0) { G.stock.ginger--; G.sleep = cl(G.sleep + 5); return { text: 'You make one cup with ginger from the garden and drink it by the window.', t: 20 }; } return { text: 'You make one cup and drink it by the window.', t: 20 }; }
  if (G.wk) G.wk.chai++; const mint = G.stock.mint > 0 && G.d.chai === 1; if (mint) { G.stock.mint--; G.love = cl(G.love + 1); }
  if (G.mem.tMakes === G.day && G.d.chai === 1) { G.love = cl(G.love + 4); G.d.withT += 20; G.mem.tMakes = 0; return { text: 'He makes it this time. It is too sweet. You drink all of it.', t: 20 }; }
  const m = G.min % 1440, four = m >= 930 && m <= 1020, first = G.d.chai === 1; G.love = cl(G.love + (first ? (four ? 3 : 1) : 0)); G.d.withT += 20;
  return { t: 20, text: (!first ? 'You make a second pot. He does not say no.' : four ? 'You make two cups. He drinks his standing by the window and tells you about his day.' : 'You make two cups. He looks at the clock first, then drinks it.') + (mint ? ' He notices the mint and asks where it came from.' : '') }; }
export function talk(G) { G.d.talk++; G.d.withT += 15; if (G.d.talk > 2) return { text: 'You have both run out of news.', t: 15 }; if (G.d.talk === 1) G.love = cl(G.love + 1);
  return { t: 15, text: G.d.talk === 1 ? 'You talk for a quarter of an hour. Most of it is about Macy\'s diet.' : 'He tells you about a call that ran an hour over. You tell him what Simba did to the door mat.' }; }
export function sitWith(G, his) { G.d.withT += 30; G.sleep = cl(G.sleep + 6); if (G.d.sat) return { text: 'You sit a while longer.', t: 30 }; G.d.sat = true; G.love = cl(G.love + 1); if (his) return { text: dogStage(Math.min(G.dogs.tyson, G.dogs.taurus)) === 'stranger' ? 'You sit on his sofa. The dogs watch you from their beds.' : 'You sit on his sofa. Taurus puts his head on your knee.', t: 30 }; gain(G, 'floppy', 1); return { text: 'You sit on the sofa together. Floppy lies across both of you.', t: 30 }; }

// ---------- rest, work, sleep ----------
export function rest(G) { G.d.rested++; const tired = G.sleep < 35; G.sleep = cl(G.sleep + (tired ? 12 : 8)); gain(G, 'saki', G.d.rested === 1 ? 2 : 0);
  if (tired && G.d.rested === 1) { gain(G, 'floppy', 3); return { text: 'You sit down. Floppy climbs onto your chest and stays there. Saki moves to the next cushion.', t: 30 }; }
  return { text: 'You sit for half an hour. Saki moves to the cushion next to you.', t: 30 }; }
export function nap(G) { G.sleep = cl(G.sleep + 14); return { text: 'You sleep for an hour.', t: 60, noDrain: true }; }
export function workBlock(G) { const w = workInfo(G); if (!w.homeOk || w.done) return { text: w.done ? 'Today\'s work is done. The screen is off.' : 'No work to do from home today.', t: 0 }; G.d.blocks++; G.sleep = cl(G.sleep - w.j.tire / 4 + 9.96);
  if (G.d.blocks >= 4) { G.d.worked = true; cash(G, w.j.pay, 'Pay'); return { text: 'Eight hours done at the desk. $' + w.j.pay + ' paid.', t: 120, desk: true }; }
  return { text: 'Two hours at the desk. ' + (8 - G.d.blocks * 2) + ' to go today.', t: 120, desk: true }; }
export function goWork(G, commute = 20) { const w = workInfo(G), j = w.j, lines = [];
  if (!w.on) return { ok: false, text: G.injury ? 'You are injured. No training today.' : 'No work today.' }; if (w.done) return { ok: false, text: 'You have already worked today.' }; if (w.homeOk && !w.home && G.d.blocks) return { ok: false, text: 'You started today at your desk. The rest of it is there too.' }; if (w.home) return { ok: false, text: 'You are working from home today. The laptop is on the sofa.' };
  const arrive = G.min + commute; let late = 0, end = j.end;
  if (j.flex) { if (arrive > 900) return { ok: false, text: 'It is too late to start a full day at the office.' }; late = Math.max(0, arrive - 660); end = Math.max(arrive, 420) + 480; }
  else { if (arrive > j.end - 120) return { ok: false, text: 'The shift is almost over. There is no point going in now.' }; late = Math.max(0, arrive - j.start); }
  let pct = 0, warned = false; G.d.workRes = late > 5 ? 'late' : 'ontime';
  if (late > 5) { pct += Math.min(50, Math.ceil(late / 15) * 10); lines.push('You were ' + late + ' minutes late.'); if (late >= 30) warned = true; }
  if (G.sleep < 25 || G.hunger < 20) { pct += 20; warned = true; lines.push(G.sleep < 25 ? 'You were too tired to do it well.' : 'You were too hungry to do it well.'); }
  let pay = Math.round(j.pay * (1 - pct / 100));
  if (G.career === 'sports' && G.sleep < 25) { G.injury = 3; pay = Math.round(j.pay / 2); lines.push('You pulled a muscle in the last drill. Two days off, unpaid.'); }
  lines.unshift(j.did); G.sleep = cl(G.sleep - j.tire); G.hunger = G.career === 'sports' ? 35 : 50; if (!j.bread) { cash(G, -8, 'Lunch at work'); lines.push('Lunch was $8.'); } else G.stock.meals++;
  const ev = tick(G, end + commute - G.min, { away: true, noDrain: true }); if (G.d.simbaOut) G.d.simbaOut = G.min + 4; cash(G, pay, 'Pay'); G.d.worked = true; if (warned) { G.warn++; if (G.wk) G.wk.warns++; }
  lines.push('$' + pay + ' paid' + (pct ? ', $' + (j.pay - pay) + ' docked' : '') + (warned ? ', and a warning.' : '.')); return { ok: true, lines, ev, pay }; }
export function shop(G, cart, t = 45, what = 'Corner shop') { let total = 0; for (const it of SHOP) total += (cart[it.id] || 0) * it.price; if (total > G.money) return { ok: false, text: 'That comes to $' + total + '. You have $' + G.money + '.' };
  for (const it of SHOP) G.stock[it.id] += (cart[it.id] || 0) * it.add; if (total) { cash(G, -total, what); G.d.shopped = true; } return { ok: true, t, text: total ? '$' + total + ' spent at Banerjee\'s.' : 'You buy nothing.' }; }
export function wardrobe(G) { if (G.d.caliShut && !G.d.caliFound) { G.d.caliFound = true; gain(G, 'cali', 8); return { found: true, text: 'Cali is sitting on your jumpers. She walks out past you without a sound.' }; } return { text: '' }; }
export const wakeTime = (G, day) => { const j = JOBS[G.career]; return j.days.includes(dow(day)) && !(G.injury > 1) ? j.wake : 420; };

// the day ends. Returns { lines, over } where over is set when the rent could not be paid.
function endDay(G, ill) { const j = JOBS[G.career], dw = dow(G.day), d = G.d, lines = [];
  if (ill) { lines.push('You were ill and stayed in bed all day.'); if (G.love >= 50) { d.fedAM = d.fedPM = true; lines.push('Tanmay came over and fed the cats.'); } }
  else if (j.days.includes(dw) && !G.injury && !d.worked) { if (d.blocks) { const pay = Math.round(j.pay * d.blocks / 4); cash(G, pay, 'Pay'); G.warn++; if (G.wk) G.wk.warns++; lines.push('You did ' + d.blocks * 2 + ' of 8 hours. $' + pay + ' paid, and a warning.'); } else { G.warn++; if (G.wk) G.wk.warns++; lines.push('You did not go to work. No pay, and a warning.'); } }
  gardenNight(G, lines);
  const miss = G.who === 'tanmay' ? 0 : (d.fedAM ? 0 : 1) + (d.fedPM ? 0 : 1); if (G.wk) G.wk.missed += miss; if (miss) { for (const c of CATS) gain(G, c, (c === 'macy' ? -8 : -5) * miss); lines.push(miss === 2 ? 'The cats were not fed all day.' : d.fedAM ? 'The cats got no evening feed.' : 'The cats got no morning feed.'); }
  if (!ill) { const left = CATS.filter(c => G.day - (G.seen[c] || 0) >= 2 && !(c === 'cali' && d.caliShut && !d.caliFound)); for (const c of left) gain(G, c, G.day - (G.seen[c] || 0) >= 4 ? -3 : -1); if (left.length) lines.push('Two days now without any time for ' + left.map(c => CATNAME[c]).join(', ').replace(/, ([^,]*)$/, ' or $1') + '.'); }
  if (G.who !== 'tanmay' && G.dogSeen && G.day - G.dogSeen >= 3 && (G.dogs.tyson > 0 || G.dogs.taurus > 0)) { for (const k of ['tyson', 'taurus']) G.dogs[k] = cl(G.dogs[k] - 4); lines.push('It is three days since Tyson and Taurus saw you.'); }
  if (d.caliShut && !d.caliFound) { gain(G, 'cali', -10); lines.push('Cali spent the night shut in the wardrobe. She did not make a sound.'); }
  const his = G.who === 'tanmay';
  if (his && !ill) { const m2 = (d.dogAM ? 0 : 1) + (d.dogPM ? 0 : 1); if (m2) { for (const k of ['tyson', 'taurus']) G.dogs[k] = cl(G.dogs[k] - 5 * m2); lines.push(m2 === 2 ? 'Tyson and Taurus were not fed all day.' : d.dogAM ? 'The dogs got no evening feed.' : 'The dogs got no morning feed.'); } if (!d.walked && !d.yard) { for (const k of ['tyson', 'taurus']) G.dogs[k] = cl(G.dogs[k] - 3); lines.push('The dogs did not get a walk or any time in the yard.'); }
    if (dw === 6 && G.mem.sat && !d.dated) { G.love = cl(G.love - 6); G.mem.sat = null; lines.push('You were meant to pick Bethany up at seven. You did not.'); } if (!d.withT) { G.love = cl(G.love - 2); lines.push(G.mem.late === G.day ? 'Bethany made chai at four. You did not come.' : 'You did not see Bethany today.'); } }
  if (dw === 6 && G.mem.sat && !d.dated && !ill && !his) { G.love = cl(G.love - 6); G.mem.stood = G.day + 1; G.mem.sat = null; lines.push('Tanmay came at seven for dinner. You were asleep.'); }
  if (his) { /* her side's lines do not apply */ }
  else if (d.tStay && !d.withT && !ill) { G.love = cl(G.love - 1); lines.push('Tanmay stayed home today.'); }
  else if (!d.withT && !ill) { G.love = cl(G.love - 2); lines.push(d.tMissed ? 'Tanmay came by at four. Nobody was home.' : d.tCame ? 'Tanmay came by at four. You did not sit down with him.' : 'You did not see Tanmay today.'); }
  if (d.macyTreats >= 3) { G.macyDiet++; lines.push('Macy had ' + d.macyTreats + ' extras today. She is meant to be on a diet.'); }
  if (G.case && G.case.state === 'open' && G.day > G.case.day) caseMissed(G, lines);
  if (G.warn >= 3) { cash(G, -j.pay, 'Docked: third warning'); G.warn = 0; lines.push('That was the third warning this week. A day\'s pay, $' + j.pay + ', was taken.'); }
  if (dw === 6) { if (G.money >= RENT) { cash(G, -RENT, 'Rent'); G.warn = 0; lines.push('Rent paid: $' + RENT + '. $' + G.money + ' left.'); if (G.wk) { const rep = weekReport(G); G.lastReport = rep.week; } } else return { lines, over: { had: G.money } }; }
  return { lines }; }
function startDay(G, wake, ill) { G.day++; G.min = wake; G.d = fresh(); if (G.nextCareer && dow(G.day) === 0) { G.career = G.nextCareer; G.nextCareer = null; G.warn = 0; G.injury = 0; G.changed = true; } if (dow(G.day) === 0 || !G.wk) weekStart(G); if (G.injury) G.injury--; if (G.who === 'tanmay') { G.d.fedAM = G.d.fedPM = true; } else if (G.day >= 3 && !G.caliDone && !ill) { G.d.caliShut = true; G.caliDone = true; } }
export function sleepNight(G, collapsed) { const out = [], bed = G.min, fin = G.day; (G.facts = G.facts || {})[G.day] = factCode(G, bed); let r = endDay(G, false); out.push(...r.lines); if (r.over) return { lines: out, over: r.over };
  const ill = G.health < 30; let wake = wakeTime(G, G.day + 1);
  const hours = Math.max(1, (1440 - bed + wake) / 60); G.sleep = cl((G.sleep * 0.3 + hours * 12.5) * (collapsed ? 0.85 : 1)); G.hunger = cl(G.hunger - hours * 3, 10); G.health = cl(G.health + hours * 2);
  if (collapsed) out.unshift('You fell asleep in your clothes at two in the morning.'); startDay(G, wake, ill);
  if (ill) { r = endDay(G, true); out.push(...r.lines); if (r.over) return { lines: out, over: r.over }; G.health = 65; G.sleep = 90; G.hunger = 45; startDay(G, wakeTime(G, G.day + 1)); }
  return { lines: out, hours: Math.round(hours * 10) / 10, ill, day: fin }; }

// ---------- the town ----------
export const HOURS = { grocery: [420, 1260], cafe: [420, 1080], clothes: [600, 1080], rest: [720, 1320], vet: [540, 1020] };
export const DOGNAME = { tyson: 'Tyson', taurus: 'Taurus' }, dogStage = v => v < 25 ? 'stranger' : v < 50 ? 'tolerated' : v < 75 ? 'friend' : 'family';
// Tanmay is at his own place early, in the evening and at weekends. He is out at work and when he comes to hers for chai.
export function tanmayHome(G) { const m = G.min % 1440, dw = dow(G.day); if (m < 420 || m >= 1380) return false; if (G.d.tStay) return dw === 0 || dw === 6 || m < 540 || m >= 930; if (m >= 935 && m < 1100) return false; return dw === 0 || dw === 6 || m < 540 || m >= 1100; }
export const DOG_ACTS = [['hand', 'Hold out your hand', 5], ['biscuit', 'Give a dog biscuit', 5], ['pet', 'Pet', 10], ['fetch', 'Throw the ball', 20], ['tug', 'Pull the rope', 10], ['belly', 'Belly rub', 10]];
export function dogAct(G, who, a) { const n = DOGNAME[who], st = dogStage(G.dogs[who]), d = G.d.dog[who] = (G.d.dog[who] || 0) + 1, k = d <= 3 ? 1 : 0.34, alone = !tanmayHome(G), up = v => { G.dogs[who] = cl(G.dogs[who] + (v > 0 ? Math.max(1, Math.round(v * k)) : v)); }; G.dogSeen = G.day;
  if (a === 'hand') { up(st === 'stranger' ? 4 : 1); return { t: 5, text: st === 'stranger' ? n + ' stretches his neck and sniffs your fingers. He does not come closer.' : n + ' pushes his nose into your palm.' }; }
  if (a === 'biscuit') { if (G.stock.dogTreats < 1) return { t: 0, text: 'You have no dog biscuits. Banerjee\'s sells them.' }; G.stock.dogTreats--; up(5); return { t: 5, text: st === 'stranger' ? n + ' takes the biscuit off the floor, not from your hand, and keeps his eyes on you.' : n + ' takes it from your hand and sits for another.' }; }
  if (a === 'pet') { if (st === 'stranger') { up(-5); return { t: 5, text: n + ' backs off and barks. ' + (alone ? 'You step back.' : 'Tanmay takes his collar.') }; } up(3); return { t: 10, text: n + ' leans his whole weight on your legs.' }; }
  if (a === 'fetch') { if (st === 'stranger' || st === 'tolerated') return { t: 5, text: n + ' watches the ball land and looks at ' + (alone ? 'the door.' : 'Tanmay.') }; up(5); return { t: 20, text: n + ' brings the ball back and will not let go of it.' }; }
  if (a === 'tug') { if (st === 'stranger' || st === 'tolerated') return { t: 2, text: n + ' takes the rope out of your hand and carries it to his bed.' }; up(3); return { t: 10, text: n + ' pulls you two steps across the floor and growls the whole time. His tail does not stop.' }; }
  if (st !== 'family') return { t: 2, text: n + ' stays on his feet.' }; up(2); if (d === 1) G.love = cl(G.love + 1); return { t: 10, text: n + ' rolls over before you ask. One back leg kicks while you rub.' }; }
export function giveKey(G) { if (G.key || G.love < 55 || Math.min(G.dogs.tyson, G.dogs.taurus) < 25) return null; G.key = true; return 'Tanmay gives you a key to his place. Both dogs watch him do it.'; }
export function chaiHis(G) { const m = G.min % 1440, four = m >= 930 && m <= 1020, first = !G.d.chai; G.d.chai++; G.d.withT += 20; G.hunger = cl(G.hunger + 6); G.sleep = cl(G.sleep + 5); G.love = cl(G.love + (first ? (four ? 3 : 1) : 0)); return { t: 20, text: 'He makes the chai in his kitchen. The dogs sit in the doorway and get the biscuit crumbs.' }; }
export function cookTogether(G) { const first = !G.d.cookedT, mine = G.stock.chilli > 0; G.d.cookedT = true; G.mem.cookedT = true; G.d.cooked = true; G.d.withT += 60; G.hunger = 100; if (first) G.love = cl(G.love + 3); if (mine) { G.stock.chilli--; G.love = cl(G.love + 1); } return { t: 60, text: 'He chops and you stir. He puts in more chilli when he thinks you are not looking. You eat at the counter.' + (mine ? ' The chillies are yours, from the garden.' : '') }; }
const visit = (G, who) => { G.npc[who] = (G.npc[who] || 0) + 1; return G.npc[who]; };
export function cafe(G, what) { if (what === 'sit') { G.sleep = cl(G.sleep + 6); return { t: 30, text: 'You sit by the window for half an hour and watch the street.' }; } const price = what === 'pastry' ? 7 : 4; if (G.money < price) return { t: 0, text: 'That is $' + price + '. You have $' + G.money + '.' };
  cash(G, -price, 'Café Noor'); G.d.ateOut = true; G.sleep = cl(G.sleep + 12); if (what === 'pastry') G.hunger = cl(G.hunger + 25); const n = visit(G, 'noor'); return { t: what === 'pastry' ? 15 : 10, text: n >= 3 ? 'Noor starts your order before you reach the counter.' : n === 1 ? 'Noor asks your name for the cup and spells it right.' : 'Noor remembers the name and asks how the cats are.' }; }
export function eatOut(G, togo) { const price = togo ? 12 : 14; if (G.money < price) return { t: 0, text: 'That is $' + price + '. You have $' + G.money + '.' }; cash(G, -price, 'Casa Lupita'); G.d.ateOut = true; G.mem.lupita = (G.mem.lupita || 0) + 1; const n = visit(G, 'lupita');
  if (togo) { G.stock.meals++; return { t: 10, text: 'Lupita packs a box for you. It is still warm on the car seat.' }; } G.hunger = 100; return { t: 50, text: n === 1 ? 'Lupita gives you the table by the window. You eat too many chips before the food comes.' : 'Lupita brings the chips before you sit down.' }; }
export function vetAsk(G) { visit(G, 'osei'); return { t: 10, text: G.macyDiet >= 2 ? 'Dr Osei asks who has been feeding Macy extras. You look at the floor. He writes something down.' : G.macyDiet === 1 ? 'Dr Osei says one slip will not undo the diet. Two will show on the scale.' : 'Dr Osei checks his notes. Macy was 5.9 kilos in spring. He wants her under 5.5 at the next weigh-in.' }; }
export function npcTalk(G, who) { const n = visit(G, who + 'T');
  if (who === 'banerjee') return { t: 5, text: G.cases.treats === 'full' && !G.mem.toldB ? (G.mem.toldB = 1, 'You tell Mr Banerjee about Cali and the lizard. He says his own cat only steals socks.') : G.stock.ice < 1 && n > 1 ? 'Mr Banerjee has moved the vanilla to the front of the freezer. He says the last tub went fast.' : 'Mr Banerjee nods from behind the till and goes back to his crossword.' };
  if (who === 'imani') return { t: 5, text: n === 1 ? 'Imani holds the marigold cardigan up against you and says nothing. She puts it back at the front of the rail.' : 'Imani asks how the last thing you bought washes.' };
  if (who === 'alvarez') return { t: 5, text: (G.npc.simbaOut || 0) >= 2 ? 'Mrs Alvarez says the orange one has been sleeping in her tomato bed. She does not seem to mind.' : 'Mrs Alvarez is watering her tomatoes. She asks after the cats by name and gets Simba and Floppy the wrong way round.' };
  const co = { dana: 'Dana has saved you the good pen. She wants it back at seven.', marco: 'Marco hands you a roll that came out the wrong shape. It is still hot.', reyes: 'Coach Reyes looks at your eyes before he looks at his clipboard.', priya: 'Priya turns her screen so you can see the board. Your name is on four cards.' };
  return { t: 5, text: co[who] || '' }; }

// ---------- the garden ----------
// thirst: how much water a bed of it loses in a night. A bed grows while it holds 25 or more, and two dry nights in a row kill it.
export const CROPS = { mint: { name: 'Mint', days: 2, give: ['mint', 3], use: 'for chai', again: 1, thirst: 34, note: 'Gets by on little water. Left unpicked, it spreads into the next bed.' }, coriander: { name: 'Coriander', days: 2, give: ['herbs', 3], use: 'for cooking', again: 1, thirst: 50, note: 'Water it every other day.' }, tomato: { name: 'Tomatoes', days: 4, give: ['tomato', 4], use: 'for cooking', again: 1, thirst: 64, note: 'Thirsty. Water them every day.' }, onion: { name: 'Onions', days: 4, give: ['onion', 4], use: 'for cooking', thirst: 34, note: 'Get by on little water.' }, potato: { name: 'Potatoes', days: 5, give: ['potato', 5], use: 'for cooking', thirst: 44, note: 'Water them every other day.' },
  chilli: { name: 'Chillies', days: 3, give: ['chilli', 3], use: 'for cooking', thirst: 46, note: 'Water them every other day.' }, catnip: { name: 'Catnip', days: 3, give: ['catnip', 3], use: 'for the cats', thirst: 34, note: 'Gets by on little water. The cats roll in it.' }, marigold: { name: 'Marigolds', days: 3, give: ['flowers', 2], use: 'to give away', thirst: 40, note: 'Keep the weeds out of the beds on either side.' },
  strawberry: { name: 'Strawberries', days: 5, give: ['berries', 4], use: 'to eat, and for Saki', again: 1, thirst: 56, note: 'Water them most days.' }, ginger: { name: 'Ginger', days: 5, give: ['ginger', 3], use: 'for chai and for cooking', thirst: 72, note: 'The thirstiest thing in the garden. Water it every day.' } };
export const bedStage = b => !b.crop ? -1 : b.g >= CROPS[b.crop].days ? 2 : b.g >= CROPS[b.crop].days * 0.34 ? 1 : 0;
export function bedLook(b) { if (!b.crop) return 'An empty bed. The soil is dug over.'; const c = CROPS[b.crop], st = bedStage(b); return c.name + ', ' + ['just sown', 'about half grown', 'ready to pick'][st] + '. The soil is ' + (b.water >= 60 ? 'wet' : b.water >= 25 ? 'damp' : 'dry') + '. ' + (c.note || '') + (b.weeds ? ' Weeds are coming up round the edge.' : '') + (b.paws ? ' There are paw prints across it.' : ''); }
export function garden(G, i, a, crop) { const b = G.garden[i];
  if (a === 'plant') { Object.assign(b, { crop, g: 0, water: 40, weeds: false, dry: 0, told: false, paws: false }); return { t: 10, text: 'You sow ' + CROPS[crop].name.toLowerCase() + ' and firm the soil down with your hands.' }; }
  if (a === 'water') { b.water = 100; return { t: 5, text: 'You water it until the soil goes dark.' }; }
  if (a === 'waterAll') { let n = 0; for (const q of G.garden) if (q.crop) { q.water = 100; n++; } return n ? { t: 15, text: 'You fill the can three times and water every bed.' } : { t: 0, text: 'Nothing is planted yet.' }; }
  if (a === 'weed') { b.weeds = false; b.paws = false; return { t: 10, text: 'You pull the weeds and rake the soil level.' }; }
  if (a === 'dig') { Object.assign(b, { crop: null, g: 0, weeds: false }); return { t: 5, text: 'You dig the bed over.' }; }
  const c = CROPS[b.crop]; if (bedStage(b) < 2) return { t: 0, text: 'It is not ready yet.' }; G.stock[c.give[0]] = (G.stock[c.give[0]] || 0) + c.give[1]; if (GROWN.includes(c.give[0])) { G.fresh = G.fresh || {}; G.fresh[c.give[0]] = (G.fresh[c.give[0]] || 0) + c.give[1]; } if (c.again) { b.g = Math.max(0, c.days - 2); b.told = false; } else Object.assign(b, { crop: null, g: 0 });
  return { t: 10, text: 'You pick the ' + c.name.toLowerCase() + '. ' + (c.again ? 'It will grow back.' : 'The bed is empty again.') }; }
function gardenNight(G, lines) { G.garden.forEach((b, i) => { if (!b.crop) return; const c = CROPS[b.crop]; if (b.water >= 25) { b.g += (b.weeds ? 0.5 : 1) + (G.d.compost ? 0.25 : 0); b.dry = 0; } else if (++b.dry >= 2) { lines.push('The ' + c.name.toLowerCase() + ' dried out and died.'); Object.assign(b, { crop: null, g: 0, weeds: false }); return; }
    b.water = Math.max(0, b.water - (c.thirst || 50)); const guarded = [i - 1, i + 1].some(j => G.garden[j] && G.garden[j].crop === 'marigold'); if ((G.day * 7 + i * 3) % 5 === 0 && !guarded) b.weeds = true;
    if (b.crop === 'mint' && b.g >= c.days + 2) { const j = [i + 1, i - 1].find(k => G.garden[k] && !G.garden[k].crop); if (j !== undefined) { Object.assign(G.garden[j], { crop: 'mint', g: 0, water: 40, weeds: false, dry: 0, told: false, paws: false }); lines.push('The mint has spread into the next bed.'); } } if (b.g >= c.days && !b.told) { b.told = true; lines.push('The ' + c.name.toLowerCase() + ' in the garden ' + (c.name.endsWith('s') ? 'are' : 'is') + ' ready to pick.'); }
    if (b.crop === 'catnip' && G.d.simbaLeft && b.g > 0) { b.g = Math.max(0, b.g - 1); b.paws = true; b.told = false; lines.push('Something flattened the catnip while Simba was out. There are short orange hairs in it.'); } }); }
export function giveCatnip(G, who) { if (G.stock.catnip < 1) return { t: 0, text: 'You have no catnip.' }; G.stock.catnip--; const k = act(G, who); gain(G, who, { simba: 5, macy: 3, saki: 1, floppy: 4, cali: 4 }[who], k);
  return { t: 5, text: { simba: 'He rubs his face in it, then runs the length of the flat and back.', macy: 'She eats it.', saki: 'She sniffs it and sneezes.', floppy: 'He rolls in it once and falls asleep on top of it.', cali: 'She carries it up the cat tree and guards it.' }[who] }; }
export function giveFlowers(G) { if (G.stock.flowers < 1) return { t: 0, text: 'You have no flowers.' }; G.stock.flowers--; G.d.withT += 2; if (!G.d.flowers) { G.d.flowers = true; G.love = cl(G.love + 2); } return { t: 2, text: 'You give him marigolds from the garden. He puts them in a chai mug, because there is no vase.' }; }
export function berries(G, saki) { if (G.stock.berries < 1) return { t: 0, text: 'There are no strawberries.' }; G.stock.berries--; if (saki) { gain(G, 'saki', 3, act(G, 'saki')); return { t: 5, text: 'She takes the strawberry from your fingers, very carefully, and eats all of it.' }; } G.hunger = cl(G.hunger + 15); return { t: 5, text: 'You eat a bowl of strawberries standing at the fridge.' }; }

// ---------- the week report: what the Saturday snapshot says ----------
export function weekStart(G) { G.wk = { n: Math.floor((G.day - 1) / 7) + 1, love: G.love, trust: Object.assign({}, G.trust), dogs: Object.assign({}, G.dogs), money: G.money, earned: 0, spent: 0, chai: 0, missed: 0, warns: 0, rewinds: G.rewinds || 0 }; }
function weekReport(G) { const w = G.wk, L = [], d = (a, b) => Math.round(a) + ' to ' + Math.round(b), M = G.mem;
  L.push('Earned $' + w.earned + ', spent $' + w.spent + ' including rent. $' + G.money + ' left.'); L.push((G.who === 'tanmay' ? 'Bethany: ' : 'Tanmay: ') + d(w.love, G.love) + '. Chai together on ' + w.chai + ' of 7 days.');
  L.push('Cats: ' + CATS.map(c => CATNAME[c] + ' ' + d(w.trust[c], G.trust[c])).join(', ') + '.'); if (G.dogs.tyson || G.dogs.taurus) L.push('Dogs: Tyson ' + d(w.dogs.tyson, G.dogs.tyson) + ' (' + dogStage(G.dogs.tyson) + '), Taurus ' + d(w.dogs.taurus, G.dogs.taurus) + ' (' + dogStage(G.dogs.taurus) + ').');
  if (w.missed) L.push('Cat feeds missed: ' + w.missed + '.'); if (w.warns) L.push('Warnings at work: ' + w.warns + '.'); if (G.case && G.case.day > (w.n - 1) * 7) L.push('The treat bag: ' + (G.case.state === 'open' ? 'still open.' : G.cases.treats === 'missed' ? 'never answered.' : G.case.score + ' of 3 right.'));
  const ch = []; if (M.textFirst) ch.push('asked Tanmay to text before he comes'); if (M.dal) ch.push('got Mum\'s dal recipe'); if (G.d.dated) ch.push('had Saturday dinner with Tanmay'); if (M.stood) ch.push('slept through Saturday dinner'); if (G.key) ch.push('has a key to Tanmay\'s place'); if (G.macyDiet) ch.push('Macy\'s diet slipped ' + G.macyDiet + (G.macyDiet > 1 ? ' times' : ' time')); if (G.treatSafe) ch.push('treats now kept in the cupboard'); if (G.owned && G.owned.blazer) ch.push('bought the blazer');
  const grown = G.garden.filter(b => b.crop).map(b => CROPS[b.crop].name.toLowerCase()); if (grown.length) ch.push('growing ' + grown.join(', ')); if (ch.length) L.push('Also this week: ' + ch.join('; ') + '.');
  const rw = (G.rewinds || 0) - w.rewinds; L.push(rw ? 'Went back to an earlier morning ' + rw + (rw > 1 ? ' times.' : ' time.') : 'Never went back to an earlier morning.');
  const rep = { week: w.n, career: G.career, lines: L }; (G.reports = G.reports || []).push(rep); return rep; }

// ---------- Tanmay's side: his day, his dogs, and her flat seen from his side ----------
export function bethHome(G) { const m = G.min % 1440, dw = dow(G.day); if (m < 420 || m >= 1380) return false; return dw === 0 || dw === 6 ? m >= 480 : m >= 925; }
export const OWN_ACTS = [['pet', 'Pet', 5], ['fetch', 'Throw the ball', 20], ['tug', 'Pull the rope', 10], ['belly', 'Belly rub', 10], ['biscuit', 'Give a biscuit', 5]];
export function dogOwn(G, who, a) { const n = DOGNAME[who], d = G.d.dog[who] = (G.d.dog[who] || 0) + 1, k = d <= 3 ? 1 : 0.34, up = v => { G.dogs[who] = cl(G.dogs[who] + Math.max(1, Math.round(v * k))); };
  if (a === 'pet') { up(2); return { t: 5, text: n + ' leans his whole weight on your legs.' }; } if (a === 'fetch') { up(4); return { t: 20, text: n + ' brings the ball back and will not let go of it.' }; } if (a === 'belly') { up(3); return { t: 10, text: n + ' rolls over before you ask. One back leg kicks while you rub.' }; } if (a === 'tug') { up(3); return { t: 10, text: n + ' pulls you two steps across the floor and growls the whole time. His tail does not stop.' }; }
  if (G.stock.dogTreats < 1) return { t: 0, text: 'The biscuit box is empty. Banerjee\'s sells them.' }; G.stock.dogTreats--; up(3); return { t: 5, text: n + ' is sitting before you have the box open.' }; }
export function feedDogs(G) { const m = G.min % 1440, am = m < 720, pm = m >= 960; if (!am && !pm) return { t: 0, text: G.d.dogAM ? 'They were fed this morning. The next feed is after four.' : 'It is past noon. The morning feed is missed.' }; if ((am && G.d.dogAM) || (pm && G.d.dogPM)) return { t: 0, text: 'Both bowls still have food in them.' };
  if (G.stock.dogFood < 1) return { t: 0, text: 'The dog food bag is empty. Banerjee\'s sells it.' }; G.stock.dogFood--; const w = bothGot(G, 'food'); if (am) G.d.dogAM = true; else G.d.dogPM = true; return { t: 10, text: 'Both bowls are empty before you have put the bag away.' + w }; }
export function walkDogs(G) { const first = !G.d.walked, w = bothGot(G, 'walk'); G.d.walked = true; for (const k of ['tyson', 'taurus']) G.dogs[k] = cl(G.dogs[k] + (first ? 5 : 1)); return { t: 40, text: (first ? 'You walk them round the block. They stop at every lamp post.' : 'A second walk. They do not complain.') + w }; }
// ---- her backyard, beyond the beds: a swing, a fire pit, a hammock, a pond, a bird feeder, a run for the cats, a washing line, a compost heap ----
export const HOMEYARD = { swing: ['Sit on the swing', 30], fire: ['Light the fire', 45], hammock: ['Lie in the hammock', 60], fish: ['Feed the fish', 5], pondsit: ['Sit by the pond', 15], birds: ['Fill the bird feeder', 5], run: ['Let the cats into the run', 20], wash: ['Hang out the washing', 15], compost: ['Turn the compost', 10] };
export function homeYard(G, a) { const d = G.d, m = G.min % 1440, his = G.who === 'tanmay', withO = his ? !!G.liveT || bethHome(G) : !!(d.tHere || G.liveT), other = his ? 'Bethany' : 'Tanmay';
  if (a === 'swing') { G.sleep = cl(G.sleep + 8); if (withO) { d.withT += 30; if (!d.swing) { d.swing = true; G.love = cl(G.love + 1); } return { t: 30, ok: true, text: 'The two of you take the swing. It creaks on every third push. ' + other + ' keeps one foot on the ground.' }; } return { t: 30, ok: true, text: 'You sit on the swing with your feet up. The chain creaks on every third push.' }; }
  if (a === 'fire') { if (m < 1050) return { t: 0, text: 'It is too light for a fire. Try after half past five.' }; if (d.fire) { G.sleep = cl(G.sleep + 4); if (withO) d.withT += 30; return { t: 30, ok: true, text: 'You put another log on and stay a while longer.' }; } d.fire = true; G.sleep = cl(G.sleep + 6); if (withO) { d.withT += 45; G.love = cl(G.love + 2); return { t: 45, ok: true, text: 'The fire takes on the second match. ' + other + ' burns a marshmallow on purpose and eats it anyway.' }; } return { t: 45, ok: true, text: 'The fire takes on the second match. You watch it until the first log falls in.' }; }
  if (a === 'hammock') { G.sleep = cl(G.sleep + 16); return { t: 60, ok: true, noDrain: true, text: his ? 'You sleep for an hour in her hammock. There is a cat on your chest when you wake up.' : 'You sleep for an hour in the hammock. Floppy is on your stomach when you wake up.' }; }
  if (a === 'fish') { if (d.fish2) return { t: 0, text: 'The fish have been fed. They come up to look anyway.' }; d.fish2 = true; gain(G, 'cali', 1); return { t: 5, ok: true, text: 'Three orange fish come up for the flakes. Cali watches from the edge with one paw raised.' }; }
  if (a === 'pondsit') { G.sleep = cl(G.sleep + 4); return { t: 15, ok: true, text: 'You sit by the pond for a quarter of an hour. A dragonfly lands on the lily pad and leaves.' }; }
  if (a === 'birds') { if (d.birds) return { t: 0, text: 'The feeder is still full. Two sparrows are on it.' }; d.birds = true; for (const c of CATS) gain(G, c, 1); return { t: 5, ok: true, text: 'You fill the feeder with seed. All five cats are at the back window before you have the lid on.' }; }
  if (a === 'run') { if (d.run) return { t: 0, text: 'Simba and Cali are in the run already.' }; if (m < 360 || m > 1200) return { t: 0, text: 'It is too dark to let them out.' }; d.run = true; gain(G, 'simba', 3); gain(G, 'cali', 2); return { t: 20, ok: true, text: 'Simba is through the flap first. Cali takes the top shelf and watches the bird feeder.' }; }
  if (a === 'wash') { if (d.wash) return { t: 0, text: 'The line is full.' }; d.wash = true; G.health = cl(G.health + 1); return { t: 15, ok: true, text: 'You peg out a week of clothes. One sock goes missing between the basket and the line.' }; }
  if (d.compost) return { t: 0, text: 'The heap has been turned today.' }; d.compost = true; return { t: 10, ok: true, text: 'You turn the heap with a fork. It is warm in the middle. The beds will get some of it tonight.' }; }
// ---- what a dog wants right now. One thing at a time. Doing it is worth a little more than doing anything else. ----
export const WANTLOOK = { walk: 'He has his lead in his mouth.', food: 'He is standing over his bowl.', yard: 'He keeps going to the back door.', fetch: 'He has dropped the ball at your feet.', pet: 'He pushes his head under your hand.', tug: 'He is carrying the rope about.', belly: 'He keeps flopping onto his side.', water: 'He is licking the empty water bowl.', biscuit: 'He is looking at the biscuit box.', dig: 'He has sand on his nose.', pool: 'He is looking at the paddling pool.' };
export function dogWant(G, who) { const m = G.min % 1440, d = G.d, got = d.got || {}, his = G.who === 'tanmay', k = who === 'tyson' ? 0 : 3, list = []; if (m < 330 || m >= 1350) return null;   // asleep
  if (his && !d.walked && m < 600) list.push('walk'); if (his && ((m < 720 && !d.dogAM) || (m >= 960 && !d.dogPM))) list.push('food'); if (!d.yard && m >= 540 && m < 1140) list.push('yard');
  const cyc = ['fetch', 'pet', 'tug', 'belly', 'water', 'biscuit', 'dig', 'pool']; for (let i = 0; i < cyc.length; i++) list.push(cyc[(i + k + Math.floor(m / 90) + G.day) % cyc.length]); return list.find(w => !got[who + ':' + w]) || null; }
export function dogGot(G, who, what, ok = true) { if (!ok || dogWant(G, who) !== what) return ''; G.d.got = G.d.got || {}; G.d.got[who + ':' + what] = true; G.dogs[who] = cl(G.dogs[who] + 2); return ' It was what ' + DOGNAME[who] + ' wanted.'; }
export function bothGot(G, what) { const a = dogGot(G, 'tyson', what), b = dogGot(G, 'taurus', what); return a && b ? ' It was what they both wanted.' : a || b; }
// ---- the yard behind Tanmay's place: a ramp, a tunnel, a hoop, a paddling pool, a sandpit ----
export const YARD_ACTS = { course: ['Run them round the course', 20], fetch: ['Throw the ball down the lawn', 15], tug: ['Pull the rope with them', 10], pool: ['Fill the paddling pool', 10], dig: ['Let them dig in the sandpit', 10], water: ['Fill the water bowl', 2], step: ['Sit on the back step', 30] };
export function yardIn(G) { if (G.d.yard) return ''; const w = bothGot(G, 'yard'); G.d.yard = true; if (G.who !== 'tanmay') G.dogSeen = G.day; return 'Both dogs are through the door before it is open all the way.' + w; }
export function yardAct(G, a) { const his = G.who === 'tanmay', d = G.d, both = ['tyson', 'taurus'], low = !his && both.some(k => dogStage(G.dogs[k]) === 'stranger'), n = d.yardN = (d.yardN || 0) + 1, kf = n <= 4 ? 1 : 0.34, up = v => { for (const k of both) G.dogs[k] = cl(G.dogs[k] + Math.max(1, Math.round(v * kf))); }; if (!his) G.dogSeen = G.day;
  if (a === 'course') { if (low) return { t: 5, text: 'You point at the ramp. Both dogs look at the back door.' }; up(his ? 3 : 4); G.health = cl(G.health + 2); G.sleep = cl(G.sleep - 4); return { t: 20, ok: true, text: 'Tyson takes the ramp and the tunnel at a run. Taurus goes round the tunnel and meets him at the hoop.' }; }
  if (a === 'fetch') { if (low) return { t: 5, text: 'The ball lands by the fence. Nobody goes for it.' }; up(3); return { t: 15, ok: true, text: 'The ball goes the length of the lawn. Tyson gets there first and Taurus carries it back.' + bothGot(G, 'fetch') }; }
  if (a === 'tug') { if (low) return { t: 2, text: 'You hold out the rope. Taurus sniffs it and steps back.' }; up(2); G.sleep = cl(G.sleep - 2); return { t: 10, ok: true, text: 'Taurus takes one end of the rope. Tyson takes your sleeve by mistake.' + bothGot(G, 'tug') }; }
  if (a === 'pool') { d.pool = true; up(2); return { t: 10, ok: true, text: 'You fill the pool from the hose. Taurus stands in it. Tyson bites the water.' + bothGot(G, 'pool') }; }
  if (a === 'dig') { up(1); return { t: 10, ok: true, text: 'They dig at the same corner of the sandpit. A tennis ball comes up that nobody remembers burying.' + bothGot(G, 'dig') }; }
  if (a === 'water') { if (d.water) return { t: 0, text: 'The bowl is still full.' }; const w = bothGot(G, 'water'); d.water = true; up(1); return { t: 2, ok: true, text: 'You fill the steel bowl at the tap. Both of them drink at once.' + w }; }
  G.sleep = cl(G.sleep + 6); return { t: 30, text: 'You sit on the back step for half an hour. Tyson brings you the ball four times.' }; }
export function hisChai(G) { const m = G.min % 1440, four = m >= 930 && m <= 1020, first = !G.d.chai; G.d.chai++; G.d.withT += 20; G.hunger = cl(G.hunger + 6); G.sleep = cl(G.sleep + 5); if (first) { G.love = cl(G.love + (four ? 3 : 1)); if (G.wk) G.wk.chai++; }
  return { t: 20, text: !first ? 'A second pot. Neither of you mentions the time.' : four ? 'She makes the chai and you carry the cups. Saki has taken your place on the sofa by the time you are back.' : 'She puts the kettle on and looks at the clock, and then at you.' }; }
export function hisTalk(G) { G.d.talk++; G.d.withT += 15; if (G.d.talk > 2) return { t: 15, text: 'You have both run out of news.' }; if (G.d.talk === 1) G.love = cl(G.love + 1); return { t: 15, text: G.d.talk === 1 ? 'You talk for a quarter of an hour. She laughs at the part about the printer.' : 'She tells you what Macy did at breakfast. You have heard two versions of it already, by text.' }; }
export function hisSit(G) { G.d.withT += 30; G.sleep = cl(G.sleep + 6); if (G.d.sat) return { t: 30, text: 'You sit a while longer.' }; G.d.sat = true; G.love = cl(G.love + 1); gain(G, 'floppy', 1); return { t: 30, text: 'You sit on her sofa. Floppy lies across both of you.' }; }
export function hisCook(G) { const first = !G.d.cookedT; G.d.cookedT = true; G.d.cooked = true; G.d.withT += 60; G.hunger = 100; if (first) G.love = cl(G.love + 3); return { t: 60, text: 'You chop and she stirs. She takes the chilli jar out of your hand twice.' }; }
export function hisBowls(G) { if (G.d.helped) return { t: 0, text: 'The bowls still have food in them.' }; G.d.helped = true; G.love = cl(G.love + 1); for (const c of CATS) gain(G, c, 1); return { t: 10, text: 'You fill the bowls. Macy finishes first and starts on Saki\'s.' }; }
export function hisKey(G) { if (G.keyHers || G.love < 55) return null; G.keyHers = true; return 'Bethany gives you a key to her flat. Simba watches her do it.'; }

// ---------- a day in one line: seven facts, so one player's day can be compared with the other's guess ----------
export const FACT_TEXT = [['had the day off', 'was at work on time', 'was late for work', 'did not go to work'], ['had no chai together', 'had chai together'], ['did not cook', 'cooked a meal'], ['was in bed before ten', 'was in bed between ten and midnight', 'was up past midnight'], ['did no shopping', 'went to the grocery'], ['did not eat out', 'ate or drank out'], ['skipped a walk or a feed', 'looked after the animals']];
export function dayFacts(G, bed) { const w = workInfo(G), d = G.d, his = G.who === 'tanmay'; return [!w.on ? 0 : !d.worked ? 3 : d.workRes === 'late' ? 2 : 1, d.withT && d.chai ? 1 : 0, d.cooked ? 1 : 0, bed < 1320 ? 0 : bed < 1440 ? 1 : 2, d.shopped ? 1 : 0, d.ateOut ? 1 : 0, (his ? (d.walked || d.yard) && d.dogAM && d.dogPM : d.fedAM && d.fedPM) ? 1 : 0]; }
export const factCode = (G, bed) => (G.who === 'tanmay' ? 'T' : 'B') + G.day + '-' + dayFacts(G, bed).join('');
const parseCode = c => /^([TB])(\d+)-(\d{7})$/.exec(String(c || '').trim().toUpperCase());
export function codeLines(c) { const p = parseCode(c); return p ? [...p[3]].map((ch, i) => FACT_TEXT[i][+ch] || '?') : null; }
export function compareCodes(guess, real) { const a = parseCode(guess), b = parseCode(real); if (!a || !b || a[2] !== b[2] || b[1] !== 'T') return null; const same = [...a[3]].map((ch, i) => ch === b[3][i]); return { day: +a[2], same, score: same.filter(Boolean).length, real: codeLines(real), guess: codeLines(guess) }; }

// ---- delivery from the grocery, ordered on the phone ----
export function order(G, cart) { let total = 5; for (const it of SHOP) total += (cart[it.id] || 0) * it.price; if (total === 5) return { ok: false, text: 'Nothing is running low.' }; if (G.order) return { ok: false, text: 'An order is already on its way.' }; if (total > G.money) return { ok: false, text: 'That comes to $' + total + ' with delivery. You have $' + G.money + '.' };
  cash(G, -total, 'Banerjee\'s, delivered'); G.d.shopped = true; G.order = { at: G.min + 120, cart }; return { ok: true, text: 'Ordered. $' + total + ' with delivery. About two hours.' }; }
export function collect(G) { if (!G.order || !G.order.left) return null; for (const k of Object.keys(G.order.cart)) G.stock[k] += G.order.cart[k] * SHOP.find(q => q.id === k).add; G.order = null; return 'Your order was left next door. Mrs Alvarez hands it over the fence.'; }
// ---- changing career: a week's notice, the new job starts on the next Sunday ----
export function giveNotice(G, career) { if (career === G.career) return 'That is the job you have.'; G.nextCareer = career; return 'You give a week\'s notice. The new job as ' + JOBS[career].name.toLowerCase() + ' starts on Sunday.'; }
// ---- something for a cat to wear, bought at the clothes shop ----
export function dressCat(G, who, col) { G.acc = G.acc || {}; const first = !G.acc[who]; G.acc[who] = col; if (first) gain(G, who, who === 'saki' ? 3 : who === 'simba' ? -1 : 1); return { simba: 'He has it off and under the sofa within the hour. You put it back on.', macy: 'She tries to eat the end of it.', saki: 'She holds her chin up while you tie it and goes to sit where everyone can see.', floppy: 'He lets you tie it and does not seem to know it is there.', cali: 'She walks backwards across the room to get away from it, then forgets.' }[who]; }

// ---- the weekly episode: what happened in it becomes a fact in the game ----
// ---------- the series: an episode's code makes what happened in it true in the game (the list itself is in history.js) ----------
const EP_DO = { ep4: G => { gain(G, 'cali', 3); },
  ep5: G => { gain(G, 'cali', 3); gain(G, 'saki', 2); G.robot = true;
    if (!G.case && !G.cases.treats) { G.case = { id: 'treats', day: G.day, state: 'open', obs: [], heard: false, night: true, simbaAlibi: false, simbaLeft: 0 }; G.stock.treats = 0; return ' The treat bag is on the floor by the bookshelf. Look round the shelf and at each cat, then answer in the notebook.'; }
    return G.case && G.case.state === 'open' ? ' The bag from the episode is the one on your floor now.' : ' You have already answered for that bag.'; } };
const epOf = k => HISTORY.find(h => h.code === k || (h.also || []).includes(k));
export const episodesIn = G => HISTORY.filter(h => (G.eps || []).some(k => epOf(k) === h));
export function episode(G, code) { const k = String(code || '').trim().toUpperCase(), h = epOf(k); if (!h) return 'That is not an episode code.'; G.eps = G.eps || []; if (episodesIn(G).includes(h)) return 'That episode is already in the game.';
  G.eps.push(h.code); const more = EP_DO[h.id] ? EP_DO[h.id](G) || '' : ''; return 'Episode ' + h.n + ' is in the game. ' + h.game.split(' If you have not')[0] + more; }

// ---- the TV ----
const SHOWS = [['lizards', 'a documentary about lizards', ' Cali sits a foot from the screen for all of it.'], ['cricket', 'the cricket highlights', ' Somebody is out. Neither of you saw how.'], ['cooking', 'a cooking contest', ' Macy watches the pan the whole time.'], ['space', 'an old space cartoon', ' The rocket is on strings. You can see them.'], ['mystery', 'a detective series', ' You guess the wrong person.']];
export function tv(G, withT) { const sh = SHOWS[(G.day * 2 + Math.floor((G.min % 1440) / 90)) % SHOWS.length]; if (!withT) { G.sleep = cl(G.sleep + 6); return { t: 30, show: sh[0], text: 'You watch half an hour of ' + sh[1] + ' with the sound low. Saki watches it too.' }; } G.d.withT += 45; G.sleep = cl(G.sleep + 4); if (!G.d.tv) { G.d.tv = true; G.love = cl(G.love + 2); } return { t: 45, show: sh[0], text: 'You watch ' + sh[1] + ' together. Floppy sleeps across both of you.' + sh[2] }; }
// ---- dates ----
export const DATES = { park: ['A walk in the park', 0], cinema: ['A film at the Rex', 16], icecream: ['Ice cream at Gio\'s', 7], cafe: ['Coffee at the café', 9], rest: ['Dinner at the restaurant', 32], hill: ['The view from Lookout Hill', 4], home: ['Chai at Bethany\'s flat', 0], tanmay: ['An evening at Tanmay\'s place', 0] };
const DATETEXT = { park: 'Twice round the lake. Gerald the duck follows you for most of it.', cinema: 'Row F, the seats with the good springs. The popcorn is gone before the film starts.', icecream: 'Two cones on the wall outside. Yours drips first.', cafe: 'You take the table by the window. The coffee goes cold while you talk.', rest: 'Lupita brings more than you ordered. You stay until the candle is low.', hill: 'Two paper cups from the van, and the bench at the top. The street lights come on while you are still talking.', hillDay: 'Two paper cups from the van, and the bench at the top. You count roofs until you find both of yours.', home: 'Chai on the sofa. Saki gives up the corner after a while.', tanmay: 'The dogs take the sofa. The two of you take the floor.' };
export function dateDone(G, place) { const D = DATES[place], pay = Math.min(G.money, D[1]); if (pay) cash(G, -pay, D[0]); const first = !G.d.dated2; G.d.dated2 = true; G.d.withT += 60; G.love = cl(G.love + (first ? 5 : 2)); if (place === 'rest') { G.hunger = cl(G.hunger + 60); G.d.ateOut = true; G.mem.lupita = (G.mem.lupita || 0) + 1; } else G.hunger = cl(G.hunger + 12); const dm = G.min % 1440; return { t: 60, text: DATETEXT[place === 'hill' && (dm < 990 || dm > 1260) ? 'hillDay' : place] + (pay ? ' It comes to $' + pay + '.' : '') }; }
export function dateMissed(G, n) { G.love = cl(G.love - n); }

// ================= the rest of the town: thirteen more places, the people in them, errands, odd jobs, standing =================
Object.assign(HOURS, { bakery: [360, 1020], library: [540, 1140], market: [420, 900], icecream: [660, 1260], park: [300, 1320], cinema: [720, 1380], arcade: [660, 1320], petshop: [540, 1080], gym: [360, 1320], police: [420, 1320], hill: [300, 1380], hall: [540, 1020] });   // the hospital never shuts
// each act: [key, label, minutes, price]
export const SPOTS = {
  bakery: { name: 'Okafor\'s Bakery', npc: 'okafor', about: 'Bread on the left, cake under glass. The ovens have been on since four.', acts: [['loaf', 'Buy a loaf', 5, 4], ['cake', 'Eat a slice of cake', 10, 5], ['box', 'Buy a box of pastries for two', 5, 7]] },
  library: { name: 'The Library', npc: 'lindqvist', about: 'Two floors and one radiator. The shelf on cats is by the window.', acts: [['read', 'Read for an hour', 60, 0], ['lizards', 'Look up lizards', 20, 0], ['cats', 'Borrow the book on cats', 10, 0], ['cook', 'Borrow the cookbook', 10, 0]] },
  market: { name: 'The Market', npc: 'farid', about: 'Six stalls. It packs up at three.', acts: [['veg', 'Buy vegetables', 10, 6], ['fish', 'Buy fish for the cats', 10, 5], ['flowers', 'Buy a bunch of flowers', 5, 4]] },
  icecream: { name: 'Gio\'s Ices', npc: 'gio', about: 'Twelve tubs in the counter. One of them is always pistachio.', acts: [['cone', 'Eat a cone', 10, 3], ['tub', 'Take a tub home for Saki', 5, 6]] },
  park: { name: 'The Park', npc: 'sam', about: 'A lake with ducks, a field, eleven benches.', acts: [['lake', 'Walk round the lake', 30, 0], ['ducks', 'Feed the ducks', 15, 0], ['bench', 'Sit on a bench', 30, 0], ['ball', 'Kick a ball about on the field', 30, 0]] },
  cinema: { name: 'The Rex Cinema', npc: 'wren', about: 'One screen. The film changes on Fridays.', acts: [['film', 'Watch the film', 120, 8], ['popcorn', 'Buy popcorn', 5, 3]] },
  arcade: { name: 'The Arcade', npc: 'jun', about: 'Nine machines, and a claw that has never paid out.', acts: [['game', 'Play a machine', 15, 2], ['claw', 'Try the claw', 5, 1]] },
  petshop: { name: 'Halima\'s Pets', npc: 'halima', about: 'Fish tanks at the back. The parrot is not for sale.', acts: [['toy', 'Buy a cat toy', 5, 6], ['dogb', 'Buy dog biscuits', 5, 5], ['treats', 'Buy cat treats', 5, 5], ['tank', 'Watch the fish', 15, 0]] },
  gym: { name: 'The Gym', npc: 'bo', about: 'Weights downstairs, and a pool the size of a bus.', acts: [['workout', 'Work out', 45, 5], ['swim', 'Swim lengths', 40, 5]] },
  hospital: { name: 'St Brigid\'s Hospital', npc: 'agnes', about: 'Three wards on two floors. The tea trolley comes round at three.', acts: [['doctor', 'See a doctor', 30, 15], ['blood', 'Give blood', 40, 0], ['ward', 'Read to somebody on ward three', 30, 0]] },
  police: { name: 'The Police Station', npc: 'malik', about: 'The desk faces a board of lost pets. Most of the photos are cats.', acts: [['board', 'Read the lost-pets board', 10, 0], ['search', 'Help look for a lost pet', 45, 0], ['round', 'Walk the evening round with the sergeant', 60, 0]] },
  hill: { name: 'Lookout Hill', npc: 'dunn', about: 'The path goes up past a tea van to one bench. You can see your own roof from it.', acts: [['climb', 'Walk up to the top', 30, 0], ['view', 'Sit and look at the town', 30, 0], ['tea', 'Buy tea from the van', 5, 2]] },
  hall: { name: 'The Town Hall', npc: 'petrov', about: 'The clock on the front runs four minutes fast. The meeting room has sixty chairs.', acts: [['notice', 'Read the notice board', 5, 0], ['meeting', 'Sit in on the town meeting', 60, 0], ['office', 'Hold the mayor\'s office hours', 60, 0]] } };
// the people: [name, where they are, colour on the map, what they pay for an hour's help, what the help is]
export const FOLK = { okafor: ['Mrs Okafor', 'bakery', '#e9c98a', 12, 'You carry trays from the oven to the shelves for an hour.'], lindqvist: ['Mr Lindqvist', 'library', '#b497d6', 10, 'You put a trolley of returns back in order.'], farid: ['Farid', 'market', '#e85d4a', 13, 'You weigh and bag at the stall while Farid shouts the prices.'], gio: ['Gio', 'icecream', '#ff9fb0', 11, 'You scoop while Gio does the till. Your wrist aches.'], sam: ['Old Sam', 'park', '#8a8f98', 8, 'You pick litter round the lake with a grabber Old Sam lends you.'], wren: ['Wren', 'cinema', '#566d9d', 11, 'You sweep popcorn out of rows A to K.'], jun: ['Jun', 'arcade', '#7fb7c9', 10, 'You count coins into bags of fifty.'], halima: ['Halima', 'petshop', '#58b583', 12, 'You clean four fish tanks. The parrot comments.'], bo: ['Bo', 'gym', '#5c6b6e', 11, 'You wipe down every machine and fold a hundred towels.'], agnes: ['Sister Agnes', 'hospital', '#c9566a', 12, 'You push the tea trolley round all three wards. Bed six wants two sugars.'], malik: ['Sergeant Malik', 'police', '#2f4a7a', 11, 'You file a drawer of parking tickets by street name.'], dunn: ['Mr Dunn', 'hill', '#b98556', 8, 'You wash cups in a bucket behind the van and carry water up the path.'], petrov: ['Ms Petrov', 'hall', '#b08d57', 10, 'You fold four hundred letters about the bin collection.'], pike: ['Mr Pike', null, '#3f6fd1', 0, ''], keiko: ['Keiko', null, '#f6953b', 0, ''], alvarez: ['Mrs Alvarez', null, '#d2552f', 0, ''] };
const TALK = { okafor: ['Mrs Okafor tells you the price and counts your change twice.', 'Mrs Okafor asks how many cats. You say five. She writes it on a paper bag.', 'Mrs Okafor has kept back the end of a seeded loaf for you. It would only go to the ducks, she says.', 'Mrs Okafor shows you a photo of her grandson on a tractor and asks after Macy\'s diet.'],
  lindqvist: ['Mr Lindqvist stamps your card and points at the sign about talking.', 'Mr Lindqvist whispers that the cat book has a chapter on the ones that will not go in a carrier.', 'Mr Lindqvist has put a book on lizards aside for you. A bus ticket marks the page.', 'Mr Lindqvist lets you take four books. The limit is three.'],
  farid: ['Farid weighs the tomatoes and adds one more.', 'Farid says the fish came in at five this morning. He says it every day.', 'Farid asks whether the orange cat still goes out at night. He has seen him on the stall roofs.', 'Farid will not take money for the coriander.'],
  gio: ['Gio asks cone or cup, and waits.', 'Gio remembers the tub was for a cat. He asks which flavour she left.', 'Gio gives you the broken wafers in a bag. For the grey one, he says.', 'Gio has named a flavour after Saki. It is vanilla.'],
  sam: ['Old Sam is feeding the ducks from a carrier bag. He does not look up.', 'Old Sam tells you the big white duck is called Gerald, and bites.', 'Old Sam moves along the bench to make room.', 'Old Sam has brought two bags of bread today. One is for you.'],
  wren: ['Wren tears your ticket and says screen one. There is only one screen.', 'Wren tells you which seats have the broken springs.', 'Wren says the film is bad and sells you the ticket anyway.', 'Wren lets you in after the trailers have started.'],
  jun: ['Jun gives you change in coins without looking away from a screen.', 'Jun says the claw grabs properly once in every forty goes.', 'Jun shows you the machine that gives a free credit if you hold both buttons.', 'Jun has put your initials at the top of the racing game. You did not earn them.'],
  halima: ['Halima asks what animals you have and listens to the whole list.', 'Halima says a cat on a diet should get her treats broken in half.', 'Halima asks after Tyson and Taurus by name.', 'Halima keeps the good dog biscuits under the counter for you.'],
  bo: ['Bo shows you where the towels are.', 'Bo moves the pin on your machine down two plates and says nothing.', 'Bo asks whether the dogs get enough exercise. You say they think so.', 'Bo has written you a programme on the back of a receipt.'],
  agnes: ['Sister Agnes asks whether you have an appointment, and writes down that you have not.', 'Sister Agnes says the man in bed six asks every visitor whether they follow the cricket.', 'Sister Agnes takes your pulse while you are talking, out of habit.', 'Sister Agnes keeps the chair by the window on ward three free when she sees your car.'],
  malik: ['Sergeant Malik looks up from a form and asks what has been lost.', 'Sergeant Malik says most of his week is bicycles, and once a goat.', 'Sergeant Malik asks whether the two shepherds at number twelve are as fierce as the postman says.', 'Sergeant Malik lets you read the lost-pets book behind the desk. Simba is in it four times.'],
  dunn: ['Mr Dunn asks milk or no milk and pours before you answer.', 'Mr Dunn says the van has been up here eleven years and has moved twice.', 'Mr Dunn points out your roof from here. It is the one with the orange cat on it.', 'Mr Dunn keeps a folding chair in the van with your name on masking tape.'],
  petrov: ['Ms Petrov gives you a numbered ticket. Nobody else is waiting.', 'Ms Petrov says the bins are Tuesdays now. She has said it to forty people today.', 'Ms Petrov shows you the drawer of complaints about the trumpet in the park.', 'Ms Petrov has put a star beside your name on the list for the next meeting.'],
  pike: ['Mr Pike touches his cap and keeps walking.', 'Mr Pike says number four gets more parcels of cat food than anywhere on his round.', 'Mr Pike says the two dogs at number twelve know his van from the end of the street.', 'Mr Pike hands you your post in the street, to save you waiting in.'],
  keiko: ['Keiko runs past with one hand up.', 'Keiko stops her watch to say hello, then starts it again.', 'Keiko says she saw an orange cat on the park wall at six this morning.', 'Keiko slows to a walk beside you for the length of the street.'] };
const ERR = { okafor: ['a warm loaf', 'lindqvist'], lindqvist: ['an umbrella somebody left', 'wren'], farid: ['a bag of fish heads', 'halima'], gio: ['a tub of lemon ice', 'bo'], halima: ['a bag of duck feed', 'sam'], wren: ['two free tickets', 'jun'], jun: ['a jar of coins', 'gio'], bo: ['a water bottle from lost property', 'okafor'], sam: ['a glove he found', 'farid'], agnes: ['a flask left on ward three', 'dunn'], malik: ['a purse handed in at the desk', 'petrov'], petrov: ['a parking permit', 'agnes'], dunn: ['a paper cup of tea', 'malik'] };
export const frStage = v => v < 8 ? 0 : v < 30 ? 1 : v < 65 ? 2 : 3, FRNAME = ['New to you', 'Knows you', 'Friendly', 'A friend'];
const fr = (G, who, n) => { G.fr = G.fr || {}; G.fr[who] = cl((G.fr[who] || 0) + n); return G.fr[who]; };
// how the town as a whole sees you: the average over everybody in FOLK
export const standing = G => { const f = G.fr || {}; return Math.round(Object.keys(FOLK).reduce((n, k) => n + (f[k] || 0), 0) / Object.keys(FOLK).length); };
export const TITLES = [[0, 'Newcomer'], [8, 'Neighbour'], [25, 'Regular'], [45, 'Trusted'], [70, 'Mayor']];
export const title = G => G.mayor ? 'Mayor' : TITLES.filter(t => standing(G) >= t[0] && t[1] !== 'Mayor').pop()[1];
function rise(G, out) { if (!G.mayor && standing(G) >= 70) { G.mayor = true; out.text += ' At the town meeting they put your name forward. Nobody stands against you. You are the mayor now, with an allowance of $8 a day and an office in the Town Hall.'; } return out; }
// talking to one of them. It can turn into an errand; carrying one to the right person finishes it.
export function folkTalk(G, who, take) { const F = FOLK[who]; if (!F) return null; G.d.met = G.d.met || {}; const first = !G.d.met[who]; G.d.met[who] = true; let v = fr(G, who, first ? 3 : 0), text = '';
  const e = G.errand; if (e && e.to === who) { G.errand = null; G.d.errands = (G.d.errands || 0) + 1; fr(G, who, 8); fr(G, e.from, 8); cash(G, 6, 'Errand'); return rise(G, { t: 5, text: F[0] + ' takes ' + e.what + ' and gives you $6 for the walk. ' + FOLK[e.from][0] + ' will hear that it arrived.' }); }
  if (take === true && ERR[who] && !G.errand) { G.errand = { from: who, to: ERR[who][1], what: ERR[who][0], day: G.day }; return { t: 2, text: 'You take ' + ERR[who][0] + '. It is for ' + FOLK[ERR[who][1]][0] + ', at ' + SPOTS[FOLK[ERR[who][1]][1]].name + '.' }; }
  if (take === false) return { t: 0, text: F[0] + ' says another day, then.' };
  text = who === 'alvarez' ? npcTalk(G, 'alvarez').text : TALK[who][frStage(v)];
  if (frStage(v) >= 1 && !G.d.gossip) { if (G.d.dated2) { G.d.gossip = true; G.love = cl(G.love + 1); text += ' ' + F[0] + ' adds that the two of you were seen at a table for an hour.'; } else if (G.plan && G.plan.state === 'missed' && G.plan.day === G.day) { G.d.gossip = true; G.love = cl(G.love - 1); text += ' ' + F[0] + ' has heard that somebody waited a long time today.'; } }
  if (ERR[who] && !G.errand && frStage(v) >= 1 && (G.d.errands || 0) < 2 && take === undefined && first) return { ask: 'errand', t: 5, text: text + ' ' + F[0] + ' asks whether you could take ' + ERR[who][0] + ' to ' + FOLK[ERR[who][1]][0] + '.' };
  return rise(G, { t: first ? 5 : 2, text }); }
// an hour of paid help. Two a day at most.
export function folkJob(G, who) { const F = FOLK[who]; if (!F || !F[3]) return null; if ((G.d.jobs || 0) >= 2) return { t: 0, text: 'Two odd jobs in a day is enough. Your back agrees.' }; if (frStage((G.fr || {})[who] || 0) < 1) return { t: 0, text: F[0] + ' does not know you well enough to hand you the keys yet.' }; G.d.jobs = (G.d.jobs || 0) + 1; cash(G, F[3], 'Odd job'); fr(G, who, 4); G.sleep = cl(G.sleep - 8); G.hunger = cl(G.hunger - 6); return rise(G, { t: 60, text: F[4] + ' ' + F[0] + ' pays you $' + F[3] + '.' }); }
export function spotAct(G, place, key) { const sp = SPOTS[place], a = sp && sp.acts.find(x => x[0] === key); if (!a) return null; const price = a[3]; if (G.money < price) return { t: 0, text: 'That is $' + price + '. You have $' + G.money + '.' }; if (price) cash(G, -price, sp.name); fr(G, sp.npc, 1); const st = G.stock, all = n => { for (const c of CATS) gain(G, c, n); }, m = G.min % 1440, known = (but, n) => { for (const k of Object.keys(FOLK)) if (k !== but && ((G.fr || {})[k] || 0) > 0) fr(G, k, n); }, PET = [['a grey rabbit', 'Clover'], ['a tortoise', 'Mr Finch'], ['a white budgie', 'Pip'], ['a ginger kitten', 'Biscuit']][G.day % 4]; let text = '', extra = {};
  switch (key) {
    case 'loaf': st.meals++; text = 'One loaf, still warm at one end. That is a meal.'; break;
    case 'cake': G.hunger = cl(G.hunger + 18); text = 'Lemon, with a crust of sugar. You eat it at the counter.'; break;
    case 'box': if (!G.d.box) { G.d.box = true; G.love = cl(G.love + 2); } text = 'Six pastries in a white box with string. It will be empty by ten to four.'; break;
    case 'read': G.sleep = cl(G.sleep + 8); G.health = cl(G.health + 2); text = 'You read forty pages by the radiator. Nobody talks to you.'; break;
    case 'lizards': G.mem.lizards = true; text = 'A lizard drops its tail when something grabs it. The tail goes on moving for a while. It grows back shorter.'; break;
    case 'cook': if (G.mem.cookbook) text = 'You have the cookbook at home, open at the page on rice.'; else { G.mem.cookbook = true; text = 'You borrow a cookbook with a stained cover. Page forty is khichdi, and somebody has written "more ginger" in pencil.'; } break;
    case 'cats': if (G.mem.catBook) text = 'You have it at home already, under Floppy.'; else { G.mem.catBook = true; all(2); text = 'You borrow the book on cats. Chapter two is about brushing. All five notice the difference.'; } break;
    case 'veg': st.tomato = (st.tomato || 0) + 3; st.onion = (st.onion || 0) + 3; st.potato = (st.potato || 0) + 2; text = 'A bag of tomatoes and onions, three of each, with two potatoes on top. Farid adds an aubergine nobody asked for.'; break;
    case 'fish': st.catFood++; if (!G.d.fish) { G.d.fish = true; all(1); } text = 'One fish in paper. The cats will know before you are through the door.'; break;
    case 'flowers': st.flowers = (st.flowers || 0) + 1; text = 'Marigolds, tied with string. They can go to somebody.'; break;
    case 'cone': G.hunger = cl(G.hunger + 8); G.sleep = cl(G.sleep + 3); text = 'One scoop of pistachio. It is gone by the corner.'; break;
    case 'tub': st.ice += 2; text = 'A tub of vanilla for the freezer. Saki gets two spoons out of it.'; break;
    case 'lake': G.health = cl(G.health + 4); G.sleep = cl(G.sleep + 4); text = 'Once round the lake. A duck walks behind you for the last stretch.'; break;
    case 'ducks': G.sleep = cl(G.sleep + 2); text = st.meals > 0 ? 'You tear up a crust from your bag. Gerald gets most of it.' : 'You have no bread. The ducks come over and then leave.'; break;
    case 'bench': G.sleep = cl(G.sleep + 8); text = 'Half an hour on the bench by the water. Somebody is learning the trumpet nearby.'; break;
    case 'ball': G.health = cl(G.health + 3); G.hunger = cl(G.hunger - 5); G.sleep = cl(G.sleep - 4); text = 'You kick a ball at the goal with no net. It goes in twice.'; break;
    case 'film': G.sleep = cl(G.sleep + 6); extra.show = SHOWS[(G.day + 1) % SHOWS.length][0]; text = 'You watch ' + SHOWS[(G.day + 1) % SHOWS.length][1] + ' on the big screen. The man behind you explains it to his wife.'; break;
    case 'popcorn': G.hunger = cl(G.hunger + 10); text = 'A paper cone of popcorn, salted. Most of it reaches your mouth.'; break;
    case 'game': G.sleep = cl(G.sleep + 2); G.tix = (G.tix || 0) + 1 + (G.day + G.min) % 3; text = 'You get to level ' + (2 + (G.day + G.min) % 5) + ' on the racing game. The machine pays out tickets. You have ' + G.tix + '.'; break;
    case 'claw': if ((G.day * 7 + Math.floor(G.min / 5)) % 6 === 0) { const c = CATS[(G.day + G.min) % 5]; gain(G, c, 3); text = 'The claw closes on a felt mouse and holds. Jun stares. It goes home to ' + CATNAME[c] + '.'; } else text = 'The claw touches a felt mouse and lets go.'; break;
    case 'toy': all(1); G.mem.toy = (G.mem.toy || 0) + 1; text = 'A feather on a spring. All five will want it. One will get it.'; break;
    case 'dogb': st.dogTreats += 3; text = 'A bag of dog biscuits. Three, the size of your palm.'; break;
    case 'treats': st.treats += 3; text = 'Cat treats, the fish ones. Three.'; break;
    case 'tank': G.sleep = cl(G.sleep + 4); text = 'You watch a blue fish do the same lap for a quarter of an hour. The parrot says a word you will not repeat.'; break;
    case 'workout': G.health = cl(G.health + 8); G.sleep = cl(G.sleep - 12); G.hunger = cl(G.hunger - 10); text = 'Forty-five minutes on the machines. The stairs down are the hard part.'; break;
    case 'swim': G.health = cl(G.health + 6); G.sleep = cl(G.sleep - 8); G.hunger = cl(G.hunger - 8); text = 'Twenty lengths of a pool the size of a bus. That is not far.'; break;
    case 'doctor': if (G.health < 50) { G.health = cl(G.health + 35); text = 'The doctor listens to your chest and writes a prescription. You feel better by the car park.'; } else { G.health = cl(G.health + 8); text = 'The doctor finds nothing wrong and tells you to sleep more.'; } break;
    case 'blood': if (G.day - (G.bloodDay == null ? -99 : G.bloodDay) < 7) { extra.t = 5; G.hunger = cl(G.hunger + 3); text = 'Sister Agnes checks the book. You gave this week. She sends you away with a biscuit.'; } else { G.bloodDay = G.day; fr(G, 'agnes', 6); G.hunger = cl(G.hunger - 8); G.sleep = cl(G.sleep - 6); text = 'They take a pint and give you a custard cream for it. Sister Agnes writes your name in the book.'; } break;
    case 'ward': fr(G, 'agnes', 2); G.sleep = cl(G.sleep - 3); text = 'You read the cricket pages to the man in bed six. He corrects two of the scores.'; break;
    case 'board': text = 'Top of the board today: ' + PET[0] + ' called ' + PET[1] + ', missing since yesterday. Reward $10. Lower down there is an old poster for an orange cat seen on roofs. It is Simba.'; break;
    case 'search': if (G.d.search) { extra.t = 2; text = 'Nothing else has gone missing today. Sergeant Malik says to try tomorrow.'; } else { G.d.search = true; cash(G, 10, 'Reward'); fr(G, 'malik', 4); G.sleep = cl(G.sleep - 6); text = 'You find ' + PET[1] + ' ' + ['under the bakery steps', 'in the library garden', 'on the cinema roof', 'behind the market bins'][(G.day + 1) % 4] + '. The owner pays the $10 reward in coins.'; } break;
    case 'round': if (m < 1020) { extra.t = 0; text = 'The round starts at five. Sergeant Malik is still on his forms.'; } else if (G.d.round) { extra.t = 0; text = 'The round is done for today. Every door was tried.'; } else { G.d.round = true; fr(G, 'malik', 5); known('malik', 1); G.health = cl(G.health + 3); G.sleep = cl(G.sleep - 6); text = 'You walk the twelve blocks with Sergeant Malik. He tries every shop door. Two were unlocked.'; } break;
    case 'climb': G.health = cl(G.health + 4); G.sleep = cl(G.sleep - 3); text = 'Up the path to the bench. You can hear the dogs at number twelve from here.'; break;
    case 'view': if (m >= 990 && m <= 1200) { G.sleep = cl(G.sleep + 10); text = 'The sun goes down behind the cinema. The street lights come on along your road first.'; } else { G.sleep = cl(G.sleep + 6); text = 'You find your own roof from the bench. A window has been left open.'; } break;
    case 'tea': G.hunger = cl(G.hunger + 4); G.sleep = cl(G.sleep + 3); text = 'Tea in a paper cup, too hot to hold for the first minute.'; break;
    case 'notice': { const s2 = standing(G), nx = TITLES.find(q => q[0] > s2); text = 'Bins are Tuesdays. There is a petition about the trumpet in the park. ' + (G.mayor ? 'Your name is on the door of the office upstairs.' : 'The list by the door has you down as ' + title(G) + ', standing ' + s2 + ' out of 100.' + (nx ? ' ' + nx[1] + ' starts at ' + nx[0] + '.' : '')); } break;
    case 'meeting': if (G.d.meeting) { extra.t = 2; text = 'Today\'s meeting is over. The chairs are stacked.'; } else { G.d.meeting = true; fr(G, 'petrov', 3); known('petrov', 1); G.sleep = cl(G.sleep - 5); text = 'An hour on the bin collection and the park trumpet. You put your hand up once. Ms Petrov writes it down.'; } break;
    case 'office': if (!G.mayor) { extra.t = 0; text = 'The mayor\'s office is locked. Ms Petrov has the key in her drawer.'; } else if (G.d.office) { extra.t = 0; text = 'You have held office hours today. The queue has gone home.'; } else { G.d.office = true; cash(G, 10, 'Office hours'); known('', 1); text = 'Four people come in about the bins and one about a goat. You sign things for an hour. The town pays you $10.'; } break; }
  return rise(G, Object.assign({ t: a[2], text }, extra)); }


// ---------- more life with the cats: what each one wants, more to do with them, tricks, and what you get better at ----------
const blockOf = G => Math.floor((G.min % 1440) / 120), brushedAgo = (G, c) => G.day - (((G.mem.brush || {})[c]) || 0), HE = c => c === 'simba' || c === 'floppy';
// what a thought bubble over a cat can show, in words (the board lists these)
export const CATWANT = { food: 'Food, in the hours before a feed', door: 'To be let out', play: 'A chase: the wand or the laser dot', birds: 'The window, to watch the birds', brush: 'A brush, after two days without one', blink: 'A slow blink from across the room', lap: 'A lap', box: 'The cardboard box from a delivery' };
// One want at a time, decided by who the cat is and the time of day. It goes away for two hours once it is met.
export function catWant(G, c) { const m = G.min % 1440; if (((G.d.cw || {})[c]) === blockOf(G) || G.trust[c] < 25) return null;
  if ((G.mem.box || 0) > 0 && (c === 'floppy' || c === 'cali')) return 'box';
  if (c === 'macy') return (m >= 360 && m < 720 && !G.d.fedAM) || (m >= 900 && !G.d.fedPM) ? 'food' : m >= 1080 ? 'lap' : null;
  if (c === 'simba') return m >= 1020 && !G.d.simbaLeft ? 'door' : m >= 420 && m < 660 ? 'play' : null;
  if (c === 'cali') return m >= 780 && m < 1020 ? 'birds' : m >= 420 && m < 600 ? 'play' : null;
  if (c === 'saki') return brushedAgo(G, c) >= 2 && m >= 600 && m < 900 ? 'brush' : m >= 1080 && !G.d.sakiLeft ? 'blink' : null;
  if (c === 'floppy') return brushedAgo(G, c) >= 2 && m >= 600 && m < 900 ? 'brush' : m >= (traitLv(G, c) === 3 ? 840 : 1020) ? 'lap' : null; return null; }
const WANT_BY = { wand: 'play', laser: 'play', tease: 'play', birds: 'birds', brush: 'brush', blink: 'blink', lap: 'lap', pet: 'lap' };
function catGot(G, c, a) { const w = catWant(G, c); if (!w || WANT_BY[a] !== w) return ''; (G.d.cw = G.d.cw || {})[c] = blockOf(G); G.trust[c] = cl(G.trust[c] + 3); return ' That was what ' + (HE(c) ? 'he' : 'she') + ' had been asking for.'; }
// three things you get better at by doing them. Each level adds a little to what that kind of action is worth.
export const SKILLS = { groom: 'Grooming', play: 'Play', train: 'Training' }, SKILL_LV = ['New to it', 'Getting the hang of it', 'Practised', 'Expert'], SKILL_FROM = { groom: 'brushing and trimming claws', play: 'the wand, the laser dot and teasing', train: 'trick lessons' };
const SK_OF = { brush: 'groom', nails: 'groom', wand: 'play', laser: 'play', tease: 'play', trick: 'train' };
export const skillLv = (G, k) => Math.min(3, Math.floor((((G.skill || {})[k]) || 0) / 6));
function skillUp(G, a) { const k = SK_OF[a]; if (!k) return ''; G.skill = G.skill || {}; const b = skillLv(G, k); G.skill[k] = (G.skill[k] || 0) + 1; const n = skillLv(G, k); return n > b ? ' Your ' + SKILLS[k].toLowerCase() + ' is better: ' + SKILL_LV[n].toLowerCase() + '.' : ''; }
Object.assign(FACTS, { 'simba:laser': 'Chases the laser dot flat out and cannot take a corner.', 'macy:nails': 'Her claws grow round into hooks unless they are trimmed.', 'saki:blink': 'Answers a slow blink with a slower one.', 'saki:lap': 'Sits beside you with one paw against your leg, never on you, until she knows you well.', 'floppy:lap': 'Goes slack across a lap and snores.', 'floppy:laser': 'Traps the laser dot under his paws and looks underneath for it.', 'cali:birds': 'Chatters at birds through the window, jaw going.', 'cali:laser': 'Waits until the dot stops moving before she jumps.' });
const MORE = {
  lap: { t: 30, simba: [2, 'He stands on your legs, turns round twice and leaves for the door.'], macy: [5, 'She fits on your lap with some left over on the cushion. Your legs go numb at about twenty minutes.'], saki: [6, 'She gets onto your lap, sits upright and stays like that. You do not move.'], floppy: [7, 'He goes slack across both knees and starts to snore.'], cali: [3, 'She stays four minutes, ears turning at every sound from the window, then goes.'] },
  laser: { t: 15, simba: [6, 'He goes after it flat out and slides into the skirting board on the turn.'], macy: [3, 'She follows it with her head from where she is lying. Once, she puts a paw out.'], saki: [1, 'She watches the dot, then looks at your hand.'], floppy: [4, 'He traps it under both paws and looks underneath. It is on top of his paw now.'], cali: [7, 'She waits behind the chair leg until it stops moving, then lands on it.'] },
  blink: { t: 2, simba: [0, 'He is looking at the door.'], macy: [1, 'She blinks, then looks at the cupboard.'], saki: [4, 'She blinks back, slower than you did.'], floppy: [1, 'His eyes were already closed.'], cali: [2, 'She holds your eye for a second, then goes back to watching the shelf.'] },
  nails: { t: 15, simba: [1, 'Two paws, and then he is at the door again. The other two can wait.'], macy: [4, 'Hers have grown round into hooks. With them short she stops catching on the rug.'], saki: [1, 'She lets you do the front ones and walks off with the back ones untouched.'], floppy: [3, 'He sleeps through all four paws.'], cali: [2, 'She watches the clippers the whole time and puts up with it.'] },
  birds: { t: 20, simba: [3, 'He watches a pigeon for a minute and then looks at the door instead.'], macy: [2, 'She gets her front half onto the sill and watches from there.'], saki: [4, 'She sits upright at the far end of the sill and does not move for the whole twenty minutes.'], floppy: [2, 'He lies on the sill with his back to the glass.'], cali: [6, 'She chatters at a sparrow, jaw going, tail flat on the sill.'] } };
// the extra things to do with a cat, with how long each takes (the panel and the board both read this)
export const CAT_MORE = [['lap', 'Lap time on the sofa', 30], ['laser', 'Laser dot', 15], ['blink', 'Slow blink', 2], ['nails', 'Trim claws', 15], ['birds', 'Watch the birds together', 20], ['trick', 'Trick lesson', 15]];
export function catMore(G, who, a) { const he = HE(who), m = G.min % 1440;
  if (a === 'trick') return trick(G, who);
  if (G.trust[who] < 25 && a !== 'blink') return { text: CATNAME[who] + ' gets up and moves away before you reach ' + (he ? 'him' : 'her') + '.', t: 2 };
  if (a === 'birds' && (m < 390 || m >= 1050)) return { text: 'It is dark out. There is nothing at the window to watch.', t: 0 };
  if (a === 'blink') { G.d.blink = G.d.blink || {}; if (G.d.blink[who]) return { text: CATNAME[who] + ' looks at you, then away. Once a day is plenty.', t: 2 }; G.d.blink[who] = true; }
  if (a === 'nails') { G.mem.trim = G.mem.trim || {}; if (G.day - (G.mem.trim[who] || -9) < 6) return { text: (he ? 'His' : 'Her') + ' claws are still short from last time.', t: 0 };
    if (G.trust[who] < 45 && skillLv(G, 'groom') < 2) { gain(G, who, -2); return { text: (he ? 'He' : 'She') + ' pulls the paw back every time the clippers come near. You get one claw done.' + skillUp(G, 'nails'), t: 10, show: 'shy' }; } G.mem.trim[who] = G.day; }
  let [v, text] = MORE[a][who], show; const k = act(G, who);
  if (a === 'lap' && who === 'saki' && G.trust.saki < 70) { v = 2; show = 'beside'; text = 'She sits beside you, not on you, with one paw against your leg.'; }
  if (a === 'lap') G.sleep = cl(G.sleep + 3); if (a === 'laser' && m >= 1080) G.mem.playedEve = G.day;
  let tn = ''; if (a === 'blink' && who === 'saki') tn = nudge(G, 'saki', 1); if (a === 'laser' && who === 'cali') tn = nudge(G, 'cali', 1); if (a === 'lap' && who === 'floppy') { if (traitLv(G, 'floppy') === 3) v += 2; tn = nudge(G, 'floppy', -1); }
  note(G, who + ':' + a); gain(G, who, v, k); if (v > 0 && SK_OF[a]) G.trust[who] = cl(G.trust[who] + Math.min(2, skillLv(G, SK_OF[a])));
  return { text: text + catGot(G, who, a) + skillUp(G, a) + tn, t: MORE[a].t, show }; }
// the box that comes with a delivery: one go, and most of them get something out of it
export function catBox(G) { if (!((G.mem.box || 0) > 0)) return { text: 'There is no box. One comes with every grocery delivery.', t: 0 }; G.mem.box--;
  for (const [c, v] of [['floppy', 5], ['cali', 3], ['macy', 2], ['simba', 1]]) { gain(G, c, v); G.seen[c] = G.day; (G.d.cw = G.d.cw || {})[c] = blockOf(G); }
  return { text: 'Floppy is in it before it is flat on the floor. Cali sits on one flap. Macy tries to get in beside him and the side folds. Saki watches from the armchair.', t: 5 }; }
// one trick each, the one that suits the cat. A lesson a day, paid in treats (Saki is paid in ice cream).
export const TRICKS = { cali: ['Up', 'jumps to the top of the cat tree when you point', 3], simba: ['Come', 'comes when you call his name, even from the garden', 4], macy: ['Sit', 'sits and waits before her bowl goes down', 3], floppy: ['Flop', 'falls onto his side when you say the word', 2], saki: ['Touch', 'touches your hand with her nose', 5] };
const LESSON = { cali: ['You tap the top platform. She looks at your finger, then at the treat, and climbs up the long way.', 'She goes up in two jumps when you point, and waits there with the treat hand in view.'],
  simba: ['You call him from the kitchen with a treat. He comes for the treat.', 'You call from the bedroom, out of sight. He arrives at a run and overshoots the door.', 'You call him from the garden step. He comes in off the fence.'],
  macy: ['You hold the treat above her nose. She stands up on her back legs for it instead.', 'Her back end goes down for about a second. She gets the treat in that second.'],
  floppy: ['You say "flop". He was already lying down.'],
  saki: ['You hold out two fingers, with the spoon behind them. She looks at the spoon.', 'She leans in and stops a whisker short of your hand.', 'Her nose touches your knuckle, once, cold. She takes a step back afterwards.', 'She touches your fingers and waits for the spoon.'] };
const LEARNED = { cali: 'You point, and she is on the top platform before your arm is down. She knows it now.', simba: 'You call once from the front door and he comes in from next door\'s garden. He knows it now.', macy: 'She sits, shaking slightly, eyes on the treat, until you say so. She knows it now.', floppy: 'You say it while he is standing, and he tips onto his side like a dropped cushion. He knows it now.', saki: 'You hold out your hand from across the room and she walks over and puts her nose on it. She knows it now.' };
const SHOW = { cali: 'You point. Cali is at the top of the tree, looking down at Macy.', simba: 'You say his name. He trots over, checks your hand and goes back to the door.', macy: 'Macy sits before the treat is out of the bag.', floppy: 'You say the word. Floppy falls over and stays there.', saki: 'You hold out two fingers. Saki crosses the room to touch them.' };
export const trickOf = (G, c) => { const n = ((G.tricks || {})[c]) || 0, need = TRICKS[c][2]; return { name: TRICKS[c][0], n: Math.min(n, need), need, done: n >= need }; };
export function trick(G, who) { const st = trickOf(G, who), he = HE(who); G.d.trick = G.d.trick || {};
  if (G.trust[who] < 40) return { text: CATNAME[who] + ' is not ready to take lessons from you yet.', t: 0 };
  if (st.done) { if (G.d.trick[who]) return { text: CATNAME[who] + ' has shown it once today and will not do it twice.', t: 0 }; G.d.trick[who] = true; gain(G, who, 2, act(G, who)); return { text: SHOW[who], t: 5, show: 'show' }; }
  if (G.d.trick[who]) return { text: CATNAME[who] + ' has had a lesson today. ' + (he ? 'He' : 'She') + ' walks off when you start again.', t: 0 };
  if (who === 'saki') { if (G.stock.ice < 1) return { text: 'Saki does not work for cat treats, and there is no ice cream in the freezer.', t: 0 }; G.stock.ice--; }
  else { if (G.stock.treats < 1) return { text: 'The treat bag is empty, and a lesson needs one.', t: 0 }; G.stock.treats--; }
  G.d.trick[who] = true; G.tricks = G.tricks || {}; G.tricks[who] = Math.min(st.need, (G.tricks[who] || 0) + (skillLv(G, 'train') >= 2 ? 2 : 1)); const now = trickOf(G, who); gain(G, who, 2, act(G, who));
  return { text: (now.done ? LEARNED[who] : LESSON[who][Math.min(LESSON[who].length - 1, now.n - 1)] + ' Lesson ' + now.n + ' of ' + now.need + '.') + skillUp(G, 'trick') + (who === 'macy' ? nudge(G, 'macy', 1) : ''), t: 15, show: now.done ? 'learned' : 'lesson' }; }


// ---------- traits: two per cat, written in the notebook. The first one eases or grows with how that cat is treated. ----------
export const TRAITS = { roamer: ['Roamer', 'Wants to be on the other side of every door.'], bold: ['Bold', 'Goes towards whatever is new or loud.'], food: ['Food-driven', 'Will do nearly anything where food is involved.'], clumsy: ['Clumsy', 'Misjudges jumps and gets her claws caught.'],
  wary: ['Wary', 'Keeps her distance until she has decided about something.'], particular: ['Particular', 'Has rules about what she eats and how she is touched.'], lap: ['Lap cat', 'Would rather be on someone than near them.'], placid: ['Placid', 'Very little bothers him.'], hunter: ['Hunter', 'Stalks, waits and pounces, on toys and on what is on the counter.'], climber: ['Climber', 'Goes up: the shelf, the tree, the counter.'] };
export const CAT_TRAITS = { simba: ['roamer', 'bold'], macy: ['food', 'clumsy'], saki: ['wary', 'particular'], floppy: ['lap', 'placid'], cali: ['hunter', 'climber'] };
// what eases and what grows each cat's first trait, and what that changes (the board lists these; each line matches a rule in this file or in stories.js)
export const TRAIT_MOVES = { simba: ['Letting him out when he asks at the door', 'Telling him "not now"'], macy: ['Trick lessons, and taking back food she has grabbed', 'A third treat in a day, and food she is allowed to keep off the floor'], saki: ['Slow blinks, and stepping back to give her room', 'Teasing her, picking her up, pulling her out from under the bed'], floppy: ['Nothing eases it', 'Lap time'], cali: ['The wand toy and the laser dot', 'Being left to hunt under the cooker'] };
export const TRAIT_EFFECT = { simba: ['He stops bolting out of the front door, and stays on the sofa when the doorbell goes', 'He bolts every other evening and goes out through any gap in the door'], macy: ['Nothing changes yet', 'Food she has grabbed is swallowed before you can take it'], saki: ['She lets you pick her up, takes food from your hand and stays in sight of a visitor', 'She waits until you have left the room, and stays at the back under the bed'], floppy: ['It does not ease', 'He asks for a lap from 2 pm, and lap time is worth more'], cali: ['No more cups pushed off the counter, and she gives up on what is under the cooker', 'A cup goes off the counter every other day'] };
const SHIFT = { roamer: ['wants out less than he did', 'wants out more than he did'], food: ['is a little less ruled by food than she was', 'is more ruled by food than she was'], wary: ['is less wary of you than she was', 'is more wary of you than she was'], lap: ['looks for a lap less than he did', 'looks for a lap more than he did'], hunter: ['hunts round the flat less than she did', 'hunts round the flat more than she did'] };
// 1 eased, 2 as she or he came, 3 stronger
export const traitLv = (G, c) => { const n = ((G.tc || {})[c]) || 0; return n >= 4 ? 1 : n <= -4 ? 3 : 2; };
export const traitLine = (G, c) => { const [a, b] = CAT_TRAITS[c], lv = traitLv(G, c); return TRAITS[a][0] + (lv === 1 ? ' (easing)' : lv === 3 ? ' (stronger)' : '') + ', ' + TRAITS[b][0].toLowerCase(); };
// d above zero eases the trait, below zero feeds it. Says so in a sentence when the level changes.
export function nudge(G, c, d) { G.tc = G.tc || {}; const b = traitLv(G, c); G.tc[c] = Math.max(-8, Math.min(8, (G.tc[c] || 0) + d)); const n = traitLv(G, c); return n === b ? '' : ' ' + CATNAME[c] + ' ' + SHIFT[CAT_TRAITS[c][0]][n < b ? 0 : 1] + '.'; }
