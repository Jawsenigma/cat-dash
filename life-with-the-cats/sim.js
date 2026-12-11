// The rules of a day at home: the clock, her needs, money, the cats, Tanmay, work and rent.
// Nothing is drawn in here. Every function changes the game state G and returns the text to show.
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
  { id: 'dogFood', name: 'Dog food, four feeds', add: 4, price: 16 } ];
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
    stock: { meals: 3, catFood: 4, chai: 2, treats: 3, ice: 0, dogTreats: 0, dogFood: 0, mint: 0, herbs: 0, chilli: 0, catnip: 0, flowers: 0, berries: 0, ginger: 0 }, garden: newGarden(), wk: null, reports: [], dogs: { tyson: 0, taurus: 0 }, npc: {}, owned: null, seen: {}, warn: 0, injury: 0, rewinds: 0, macyDiet: 0, d: fresh() };
}
export function workInfo(G) { const j = JOBS[G.career], dw = dow(G.day), on = j.days.includes(dw) && !G.injury; return { j, on, done: G.d.worked, home: on && !!j.home && j.home.includes(dw) }; }
export function today(G) { const w = workInfo(G); if (G.injury) return 'Injured. No training today'; if (!w.on) return 'Day off'; if (w.done) return 'Work done for today';
  if (w.home) return 'Working from home: ' + G.d.blocks * 2 + ' of 8 hours done'; if (w.j.flex) return 'Office today. Start any time from 7 to 11 am'; return 'Shift ' + clock(w.j.start) + ' to ' + clock(w.j.end); }

// time passes. Returns the things that happened on the way: 'tArrive', 'tLeave', 'simbaBack', 'slot', 'collapse'.
export function tick(G, mins, o = {}) { const ev = [], a = G.min, b = a + mins, j = JOBS[G.career]; G.min = b;
  if (!o.noDrain) { G.sleep = cl(G.sleep - mins * 0.083); G.hunger = cl(G.hunger - mins * 0.139 * (j.hungry || 1)); }
  G.health = cl(G.health + mins / 60 * (G.sleep < 15 || G.hunger < 15 ? -8 : 2));
  const cross = t => a < t && b >= t;
  const his = G.who === 'tanmay';
  if (cross(950) && !his) { if (o.live) ev.push('tLive'); else if (o.withT) G.d.tStay = true; else if (G.mem.textFirst && !G.d.tYes) G.d.tStay = true; else if (o.away) G.d.tMissed = true; else { G.d.tHere = true; G.d.tCame = true; ev.push('tArrive'); if (G.mem.biscuits === G.day) { G.hunger = cl(G.hunger + 10); ev.push('biscuits'); } } }
  if (cross(1140) && dow(G.day) === 6 && G.mem.sat && !G.d.dated && !o.away) ev.push('date');
  if (cross(1080) && G.d.tHere) { G.d.tHere = false; ev.push('tLeave'); }
  if (G.d.simbaOut && b >= G.d.simbaOut && !o.away) { G.d.simbaOut = 0; ev.push('simbaBack'); }
  if (cross(870) && !his && G.day >= 4 && !G.case && !G.cases.treats && !G.d.caliShut) { G.case = { id: 'treats', day: G.day, state: 'open', obs: [], heard: !o.away, simbaAlibi: G.d.simbaOut > 0, simbaLeft: G.d.simbaLeft }; G.stock.treats = 0; ev.push('caseStart'); }
  if (cross(720) || cross(1020)) ev.push('slot');
  if (G.order && b >= G.order.at && !G.order.left) { if (o.away && !his) G.order.left = true; else { for (const k of Object.keys(G.order.cart)) G.stock[k] += G.order.cart[k] * SHOP.find(q => q.id === k).add; G.order = null; ev.push('delivery'); } }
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
  const L = LINES[a], k = act(G, who); let [v, text] = L[who]; note(G, who + ':' + (a === 'pet' || a === 'brush' ? 'coat' : a));
  if (a === 'treat') { G.stock.treats--; if (who === 'macy' || who === 'saki') { G.d.macyTreats++; if (G.d.macyTreats >= 3) text += ' That is her third today. The vet put her on a diet in the spring.'; } }
  if (a === 'hold' && who === 'simba') { if (G.d.cat.simba.held++) { v = -3; text = 'He twists out of your arms before you have him. He has had his minute for today.'; } }
  if (a === 'tease' && who === 'saki') G.d.sakiLeft = true;
  gain(G, who, v, k); return { text, t: L.t, moved: a === 'tease' && who === 'saki' ? 'saki' : a === 'hold' && who === 'simba' ? 'simba' : null }; }
export function simbaDoor(G, yes) { if (yes) { gain(G, 'simba', 5); G.d.simbaOut = G.min + 140 + (G.day * 37) % 50; G.d.simbaLeft = G.min; G.npc.simbaOut = (G.npc.simbaOut || 0) + 1; G.d.cat.simba.n++; G.seen.simba = G.day; note(G, 'simba:out'); return { text: 'He is out before the door is fully open.', t: 2 }; }
  if (!G.d.simbaAsked) { G.d.simbaAsked = true; gain(G, 'simba', -1); } return { text: 'He stays where he is and keeps looking at the handle.', t: 1 }; }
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
  bag: G => 'The treat bag is on the floor by the bookshelf, empty. One bottom corner is chewed through. It was on the top shelf ' + (G.case.heard ? 'until half past two. You heard it fall.' : 'when you left for work.'),
  top: () => 'The top shelf is dusty. There is one line of paw prints in the dust, small ones, and a few short hairs, black and orange.',
  behind: () => 'The books on the top shelf are pushed to one side. In the gap behind them is a lizard\'s tail, with no lizard.',
  lizard: () => 'A small brown lizard is flat against the wall above the bookshelf. It has no tail.',
  macy: () => 'A strip of pink foil is caught on one of her front claws. There are crumbs in her whiskers. She is not asking for food.',
  cali: () => 'There is grey dust on her front paws and her chest. She keeps looking at the wall above the bookshelf.',
  saki: () => 'Her coat is clean and shining. The cushion under her is warm.',
  floppy: () => 'He has a cobweb on one ear and long grey fluff on his back, the kind from under the bed.',
  simba: G => G.case.simbaAlibi ? 'There is a leaf on his tail. You let him out at ' + clock(G.case.simbaLeft) + ' and he was still outside at half past two.' : 'His paws are clean and dry. He was indoors all afternoon.' };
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
export function workBlock(G) { const w = workInfo(G); if (!w.home || w.done) return { text: 'No work to do from home today.', t: 0 }; G.d.blocks++; G.sleep = cl(G.sleep - w.j.tire / 4 + 9.96);
  if (G.d.blocks >= 4) { G.d.worked = true; cash(G, w.j.pay, 'Pay'); return { text: 'Eight hours done from the sofa. $' + w.j.pay + ' paid.', t: 120 }; }
  return { text: 'Two hours at the laptop. ' + (8 - G.d.blocks * 2) + ' to go today.', t: 120 }; }
export function goWork(G, commute = 20) { const w = workInfo(G), j = w.j, lines = [];
  if (!w.on) return { ok: false, text: G.injury ? 'You are injured. No training today.' : 'No work today.' }; if (w.done) return { ok: false, text: 'You have already worked today.' }; if (w.home) return { ok: false, text: 'You are working from home today. The laptop is on the sofa.' };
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
  if (his && !ill) { const m2 = (d.dogAM ? 0 : 1) + (d.dogPM ? 0 : 1); if (m2) { for (const k of ['tyson', 'taurus']) G.dogs[k] = cl(G.dogs[k] - 5 * m2); lines.push(m2 === 2 ? 'Tyson and Taurus were not fed all day.' : d.dogAM ? 'The dogs got no evening feed.' : 'The dogs got no morning feed.'); } if (!d.walked) { for (const k of ['tyson', 'taurus']) G.dogs[k] = cl(G.dogs[k] - 3); lines.push('The dogs did not get a walk.'); }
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
export const DOG_ACTS = [['hand', 'Hold out your hand', 5], ['biscuit', 'Give a dog biscuit', 5], ['pet', 'Pet', 10], ['fetch', 'Throw the ball', 20], ['belly', 'Belly rub', 10]];
export function dogAct(G, who, a) { const n = DOGNAME[who], st = dogStage(G.dogs[who]), d = G.d.dog[who] = (G.d.dog[who] || 0) + 1, k = d <= 3 ? 1 : 0.34, alone = !tanmayHome(G), up = v => { G.dogs[who] = cl(G.dogs[who] + (v > 0 ? Math.max(1, Math.round(v * k)) : v)); }; G.dogSeen = G.day;
  if (a === 'hand') { up(st === 'stranger' ? 4 : 1); return { t: 5, text: st === 'stranger' ? n + ' stretches his neck and sniffs your fingers. He does not come closer.' : n + ' pushes his nose into your palm.' }; }
  if (a === 'biscuit') { if (G.stock.dogTreats < 1) return { t: 0, text: 'You have no dog biscuits. Banerjee\'s sells them.' }; G.stock.dogTreats--; up(5); return { t: 5, text: st === 'stranger' ? n + ' takes the biscuit off the floor, not from your hand, and keeps his eyes on you.' : n + ' takes it from your hand and sits for another.' }; }
  if (a === 'pet') { if (st === 'stranger') { up(-5); return { t: 5, text: n + ' backs off and barks. ' + (alone ? 'You step back.' : 'Tanmay takes his collar.') }; } up(3); return { t: 10, text: n + ' leans his whole weight on your legs.' }; }
  if (a === 'fetch') { if (st === 'stranger' || st === 'tolerated') return { t: 5, text: n + ' watches the ball land and looks at ' + (alone ? 'the door.' : 'Tanmay.') }; up(5); return { t: 20, text: n + ' brings the ball back and will not let go of it.' }; }
  if (st !== 'family') return { t: 2, text: n + ' stays on his feet.' }; up(2); if (d === 1) G.love = cl(G.love + 1); return { t: 10, text: n + ' rolls over before you ask. One back leg kicks while you rub.' }; }
export function giveKey(G) { if (G.key || G.love < 55 || Math.min(G.dogs.tyson, G.dogs.taurus) < 25) return null; G.key = true; return 'Tanmay gives you a key to his place. Both dogs watch him do it.'; }
export function chaiHis(G) { const m = G.min % 1440, four = m >= 930 && m <= 1020, first = !G.d.chai; G.d.chai++; G.d.withT += 20; G.hunger = cl(G.hunger + 6); G.sleep = cl(G.sleep + 5); G.love = cl(G.love + (first ? (four ? 3 : 1) : 0)); return { t: 20, text: 'He makes the chai in his kitchen. The dogs sit in the doorway and get the biscuit crumbs.' }; }
export function cookTogether(G) { const first = !G.d.cookedT, mine = G.stock.chilli > 0; G.d.cookedT = true; G.d.cooked = true; G.d.withT += 60; G.hunger = 100; if (first) G.love = cl(G.love + 3); if (mine) { G.stock.chilli--; G.love = cl(G.love + 1); } return { t: 60, text: 'He chops and you stir. He puts in more chilli when he thinks you are not looking. You eat at the counter.' + (mine ? ' The chillies are yours, from the garden.' : '') }; }
const visit = (G, who) => { G.npc[who] = (G.npc[who] || 0) + 1; return G.npc[who]; };
export function cafe(G, what) { if (what === 'sit') { G.sleep = cl(G.sleep + 6); return { t: 30, text: 'You sit by the window for half an hour and watch the street.' }; } const price = what === 'pastry' ? 7 : 4; if (G.money < price) return { t: 0, text: 'That is $' + price + '. You have $' + G.money + '.' };
  cash(G, -price, 'Café Noor'); G.d.ateOut = true; G.sleep = cl(G.sleep + 12); if (what === 'pastry') G.hunger = cl(G.hunger + 25); const n = visit(G, 'noor'); return { t: what === 'pastry' ? 15 : 10, text: n >= 3 ? 'Noor starts your order before you reach the counter.' : n === 1 ? 'Noor asks your name for the cup and spells it right.' : 'Noor remembers the name and asks how the cats are.' }; }
export function eatOut(G, togo) { const price = togo ? 12 : 14; if (G.money < price) return { t: 0, text: 'That is $' + price + '. You have $' + G.money + '.' }; cash(G, -price, 'Casa Lupita'); G.d.ateOut = true; const n = visit(G, 'lupita');
  if (togo) { G.stock.meals++; return { t: 10, text: 'Lupita packs a box for you. It is still warm on the car seat.' }; } G.hunger = 100; return { t: 50, text: n === 1 ? 'Lupita gives you the table by the window. You eat too many chips before the food comes.' : 'Lupita brings the chips before you sit down.' }; }
export function vetAsk(G) { visit(G, 'osei'); return { t: 10, text: G.macyDiet >= 2 ? 'Dr Osei asks who has been feeding Macy extras. You look at the floor. He writes something down.' : G.macyDiet === 1 ? 'Dr Osei says one slip will not undo the diet. Two will show on the scale.' : 'Dr Osei checks his notes. Macy was 5.9 kilos in spring. He wants her under 5.5 at the next weigh-in.' }; }
export function npcTalk(G, who) { const n = visit(G, who + 'T');
  if (who === 'banerjee') return { t: 5, text: G.cases.treats === 'full' && !G.mem.toldB ? (G.mem.toldB = 1, 'You tell Mr Banerjee about Cali and the lizard. He says his own cat only steals socks.') : G.stock.ice < 1 && n > 1 ? 'Mr Banerjee has moved the vanilla to the front of the freezer. He says the last tub went fast.' : 'Mr Banerjee nods from behind the till and goes back to his crossword.' };
  if (who === 'imani') return { t: 5, text: n === 1 ? 'Imani holds the marigold cardigan up against you and says nothing. She puts it back at the front of the rail.' : 'Imani asks how the last thing you bought washes.' };
  if (who === 'alvarez') return { t: 5, text: (G.npc.simbaOut || 0) >= 2 ? 'Mrs Alvarez says the orange one has been sleeping in her tomato bed. She does not seem to mind.' : 'Mrs Alvarez is watering her tomatoes. She asks after the cats by name and gets Simba and Floppy the wrong way round.' };
  const co = { dana: 'Dana has saved you the good pen. She wants it back at seven.', marco: 'Marco hands you a roll that came out the wrong shape. It is still hot.', reyes: 'Coach Reyes looks at your eyes before he looks at his clipboard.', priya: 'Priya turns her screen so you can see the board. Your name is on four cards.' };
  return { t: 5, text: co[who] || '' }; }

// ---------- the garden ----------
export const CROPS = { mint: { name: 'Mint', days: 2, give: ['mint', 3], use: 'for chai', again: 1 }, coriander: { name: 'Coriander', days: 2, give: ['herbs', 3], use: 'for cooking', again: 1 }, tomato: { name: 'Tomatoes', days: 4, give: ['meals', 2], use: 'two meals a picking' },
  chilli: { name: 'Chillies', days: 3, give: ['chilli', 3], use: 'for cooking with Tanmay' }, catnip: { name: 'Catnip', days: 3, give: ['catnip', 3], use: 'for the cats' }, marigold: { name: 'Marigolds', days: 3, give: ['flowers', 2], use: 'to give away' },
  strawberry: { name: 'Strawberries', days: 5, give: ['berries', 4], use: 'to eat, and for Saki', again: 1 }, ginger: { name: 'Ginger', days: 5, give: ['ginger', 3], use: 'for chai on your own' } };
export const bedStage = b => !b.crop ? -1 : b.g >= CROPS[b.crop].days ? 2 : b.g >= CROPS[b.crop].days * 0.34 ? 1 : 0;
export function bedLook(b) { if (!b.crop) return 'An empty bed. The soil is dug over.'; const c = CROPS[b.crop], st = bedStage(b); return c.name + ', ' + ['just sown', 'about half grown', 'ready to pick'][st] + '. The soil is ' + (b.water >= 60 ? 'wet' : b.water >= 25 ? 'damp' : 'dry') + '.' + (b.weeds ? ' Weeds are coming up round the edge.' : '') + (b.paws ? ' There are paw prints across it.' : ''); }
export function garden(G, i, a, crop) { const b = G.garden[i];
  if (a === 'plant') { Object.assign(b, { crop, g: 0, water: 40, weeds: false, dry: 0, told: false, paws: false }); return { t: 10, text: 'You sow ' + CROPS[crop].name.toLowerCase() + ' and firm the soil down with your hands.' }; }
  if (a === 'water') { b.water = 100; return { t: 5, text: 'You water it until the soil goes dark.' }; }
  if (a === 'waterAll') { let n = 0; for (const q of G.garden) if (q.crop) { q.water = 100; n++; } return n ? { t: 15, text: 'You fill the can three times and water every bed.' } : { t: 0, text: 'Nothing is planted yet.' }; }
  if (a === 'weed') { b.weeds = false; b.paws = false; return { t: 10, text: 'You pull the weeds and rake the soil level.' }; }
  if (a === 'dig') { Object.assign(b, { crop: null, g: 0, weeds: false }); return { t: 5, text: 'You dig the bed over.' }; }
  const c = CROPS[b.crop]; if (bedStage(b) < 2) return { t: 0, text: 'It is not ready yet.' }; G.stock[c.give[0]] = (G.stock[c.give[0]] || 0) + c.give[1]; if (c.again) { b.g = Math.max(0, c.days - 2); b.told = false; } else Object.assign(b, { crop: null, g: 0 });
  return { t: 10, text: 'You pick the ' + c.name.toLowerCase() + '. ' + (c.again ? 'It will grow back.' : 'The bed is empty again.') }; }
function gardenNight(G, lines) { G.garden.forEach((b, i) => { if (!b.crop) return; const c = CROPS[b.crop]; if (b.water >= 25) { b.g += b.weeds ? 0.5 : 1; b.dry = 0; } else if (++b.dry >= 2) { lines.push('The ' + c.name.toLowerCase() + ' dried out and died.'); Object.assign(b, { crop: null, g: 0, weeds: false }); return; }
    b.water = Math.max(0, b.water - 50); if ((G.day * 7 + i * 3) % 5 === 0) b.weeds = true; if (b.g >= c.days && !b.told) { b.told = true; lines.push('The ' + c.name.toLowerCase() + ' in the garden ' + (c.name.endsWith('s') ? 'are' : 'is') + ' ready to pick.'); }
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
export const OWN_ACTS = [['pet', 'Pet', 5], ['fetch', 'Throw the ball', 20], ['belly', 'Belly rub', 10], ['biscuit', 'Give a biscuit', 5]];
export function dogOwn(G, who, a) { const n = DOGNAME[who], d = G.d.dog[who] = (G.d.dog[who] || 0) + 1, k = d <= 3 ? 1 : 0.34, up = v => { G.dogs[who] = cl(G.dogs[who] + Math.max(1, Math.round(v * k))); };
  if (a === 'pet') { up(2); return { t: 5, text: n + ' leans his whole weight on your legs.' }; } if (a === 'fetch') { up(4); return { t: 20, text: n + ' brings the ball back and will not let go of it.' }; } if (a === 'belly') { up(3); return { t: 10, text: n + ' rolls over before you ask. One back leg kicks while you rub.' }; }
  if (G.stock.dogTreats < 1) return { t: 0, text: 'The biscuit box is empty. Banerjee\'s sells them.' }; G.stock.dogTreats--; up(3); return { t: 5, text: n + ' is sitting before you have the box open.' }; }
export function feedDogs(G) { const m = G.min % 1440, am = m < 720, pm = m >= 960; if (!am && !pm) return { t: 0, text: G.d.dogAM ? 'They were fed this morning. The next feed is after four.' : 'It is past noon. The morning feed is missed.' }; if ((am && G.d.dogAM) || (pm && G.d.dogPM)) return { t: 0, text: 'Both bowls still have food in them.' };
  if (G.stock.dogFood < 1) return { t: 0, text: 'The dog food bag is empty. Banerjee\'s sells it.' }; G.stock.dogFood--; if (am) G.d.dogAM = true; else G.d.dogPM = true; return { t: 10, text: 'Both bowls are empty before you have put the bag away.' }; }
export function walkDogs(G) { const first = !G.d.walked; G.d.walked = true; for (const k of ['tyson', 'taurus']) G.dogs[k] = cl(G.dogs[k] + (first ? 5 : 1)); return { t: 40, text: first ? 'You walk them round the block. They stop at every lamp post.' : 'A second walk. They do not complain.' }; }
export function hisChai(G) { const m = G.min % 1440, four = m >= 930 && m <= 1020, first = !G.d.chai; G.d.chai++; G.d.withT += 20; G.hunger = cl(G.hunger + 6); G.sleep = cl(G.sleep + 5); if (first) { G.love = cl(G.love + (four ? 3 : 1)); if (G.wk) G.wk.chai++; }
  return { t: 20, text: !first ? 'A second pot. Neither of you mentions the time.' : four ? 'She makes the chai and you carry the cups. Saki has taken your place on the sofa by the time you are back.' : 'She puts the kettle on and looks at the clock, and then at you.' }; }
export function hisTalk(G) { G.d.talk++; G.d.withT += 15; if (G.d.talk > 2) return { t: 15, text: 'You have both run out of news.' }; if (G.d.talk === 1) G.love = cl(G.love + 1); return { t: 15, text: G.d.talk === 1 ? 'You talk for a quarter of an hour. She laughs at the part about the printer.' : 'She tells you what Macy did at breakfast. You have heard two versions of it already, by text.' }; }
export function hisSit(G) { G.d.withT += 30; G.sleep = cl(G.sleep + 6); if (G.d.sat) return { t: 30, text: 'You sit a while longer.' }; G.d.sat = true; G.love = cl(G.love + 1); gain(G, 'floppy', 1); return { t: 30, text: 'You sit on her sofa. Floppy lies across both of you.' }; }
export function hisCook(G) { const first = !G.d.cookedT; G.d.cookedT = true; G.d.cooked = true; G.d.withT += 60; G.hunger = 100; if (first) G.love = cl(G.love + 3); return { t: 60, text: 'You chop and she stirs. She takes the chilli jar out of your hand twice.' }; }
export function hisBowls(G) { if (G.d.helped) return { t: 0, text: 'The bowls still have food in them.' }; G.d.helped = true; G.love = cl(G.love + 1); for (const c of CATS) gain(G, c, 1); return { t: 10, text: 'You fill the bowls. Macy finishes first and starts on Saki\'s.' }; }
export function hisKey(G) { if (G.keyHers || G.love < 55) return null; G.keyHers = true; return 'Bethany gives you a key to her flat. Simba watches her do it.'; }

// ---------- a day in one line: seven facts, so one player's day can be compared with the other's guess ----------
export const FACT_TEXT = [['had the day off', 'was at work on time', 'was late for work', 'did not go to work'], ['had no chai together', 'had chai together'], ['did not cook', 'cooked a meal'], ['was in bed before ten', 'was in bed between ten and midnight', 'was up past midnight'], ['did no shopping', 'went to the grocery'], ['did not eat out', 'ate or drank out'], ['skipped a walk or a feed', 'looked after the animals']];
export function dayFacts(G, bed) { const w = workInfo(G), d = G.d, his = G.who === 'tanmay'; return [!w.on ? 0 : !d.worked ? 3 : d.workRes === 'late' ? 2 : 1, d.withT && d.chai ? 1 : 0, d.cooked ? 1 : 0, bed < 1320 ? 0 : bed < 1440 ? 1 : 2, d.shopped ? 1 : 0, d.ateOut ? 1 : 0, (his ? d.walked && d.dogAM && d.dogPM : d.fedAM && d.fedPM) ? 1 : 0]; }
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
const EPISODES = { 'EP4-WORKDAY': ['In episode 4 Cali went to work in the bag. She now waits by your bag in the morning.', G => gain(G, 'cali', 3)], 'EP5-VACUUM': ['In episode 5 the vacuum came out. Saki has not forgiven it, or you.', G => { gain(G, 'saki', -2); gain(G, 'floppy', 2); }] };
export function episode(G, code) { const k = String(code || '').trim().toUpperCase(), e = EPISODES[k]; if (!e) return 'That is not an episode code.'; G.eps = G.eps || []; if (G.eps.includes(k)) return 'That episode is already in the game.'; G.eps.push(k); e[1](G); return e[0]; }

// ---- the TV ----
const SHOWS = [['lizards', 'a documentary about lizards', ' Cali sits a foot from the screen for all of it.'], ['cricket', 'the cricket highlights', ' Somebody is out. Neither of you saw how.'], ['cooking', 'a cooking contest', ' Macy watches the pan the whole time.'], ['space', 'an old space cartoon', ' The rocket is on strings. You can see them.'], ['mystery', 'a detective series', ' You guess the wrong person.']];
export function tv(G, withT) { const sh = SHOWS[(G.day * 2 + Math.floor((G.min % 1440) / 90)) % SHOWS.length]; if (!withT) { G.sleep = cl(G.sleep + 6); return { t: 30, show: sh[0], text: 'You watch half an hour of ' + sh[1] + ' with the sound low. Saki watches it too.' }; } G.d.withT += 45; G.sleep = cl(G.sleep + 4); if (!G.d.tv) { G.d.tv = true; G.love = cl(G.love + 2); } return { t: 45, show: sh[0], text: 'You watch ' + sh[1] + ' together. Floppy sleeps across both of you.' + sh[2] }; }
// ---- dates ----
export const DATES = { cafe: ['Coffee at the café', 9], rest: ['Dinner at the restaurant', 32], home: ['Chai at Bethany\'s flat', 0], tanmay: ['An evening at Tanmay\'s place', 0] };
const DATETEXT = { cafe: 'You take the table by the window. The coffee goes cold while you talk.', rest: 'Lupita brings more than you ordered. You stay until the candle is low.', home: 'Chai on the sofa. Saki gives up the corner after a while.', tanmay: 'The dogs take the sofa. The two of you take the floor.' };
export function dateDone(G, place) { const D = DATES[place], pay = Math.min(G.money, D[1]); if (pay) cash(G, -pay, D[0]); const first = !G.d.dated2; G.d.dated2 = true; G.d.withT += 60; G.love = cl(G.love + (first ? 5 : 2)); if (place === 'rest') { G.hunger = cl(G.hunger + 60); G.d.ateOut = true; } else G.hunger = cl(G.hunger + 12); return { t: 60, text: DATETEXT[place] + (pay ? ' It comes to $' + pay + '.' : '') }; }
export function dateMissed(G, n) { G.love = cl(G.love - n); }
