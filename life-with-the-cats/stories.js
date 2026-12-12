// Longer moments told as a short run of choices: the storm on Friday, a dog meeting the cats, her mum's visit.
// A node is { text, opts: [{ label, pick }] }. pick(G) returns the next node, or { end: text } when it is over.
import { CATNAME, cash, simbaDoor, trickOf, traitLv, nudge } from './sim.js';
const cl = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v)), tr = (G, c, v) => { G.trust[c] = cl(G.trust[c] + v); };
// which story should start now, if any. Checked as time passes, only on her side and only while she is at home.
// Small cat moments can be switched off (the tests that play many days in a row do that).
export const opt = { moments: true };
// which everyday cat moment fits this hour, if any. One a day at most.
// Each day has one moment in line (nine of them, in turn). It happens if its hours come round and its condition holds.
// A cat whose trait has grown gets its own moment more often; one whose trait has eased stops having it.
const ROTA = ['laptop', 'cup', 'chicken', 'zoom', 'visitor', 'lizard', 'dash', 'thunder', 'hairball'];
const HOURS = { zoom: [420, 540], hairball: [600, 1080], laptop: [540, 720], cup: [660, 1020], lizard: [840, 1020], visitor: [600, 960], thunder: [780, 1260], chicken: [1020, 1200], dash: [1050, 1170] };
export function todays(G) { const d = G.day, sl = traitLv(G, 'simba'), hl = traitLv(G, 'cali'); if (d < 2) return null; let id = ROTA[(d * 4) % 9];
  if (sl === 3 && d % 2 === 1) id = 'dash'; else if (hl === 3 && d % 2 === 0) id = 'cup';
  if ((id === 'dash' && sl === 1) || (id === 'cup' && hl === 1)) return null; return id; }
function moment(G, m) { const d = G.day, id = todays(G); if (!id || m < HOURS[id][0] || m >= HOURS[id][1]) return null;
  if (id === 'zoom' && G.mem.playedEve === d - 1) return null; if (id === 'hairball' && d - (((G.mem.brush || {}).floppy) || 0) < 3) return null; if (id === 'dash' && G.d.simbaLeft) return null; return id; }
export function due(G) { if (G.who === 'tanmay') return null; const m = G.min % 1440, dw = (G.day - 1) % 7;
  if (G.mem.meetDay === G.day && m >= 660 && m < 1080) return 'meet'; if (dw === 5 && m >= 1200 && G.mem.storm !== G.day && G.day >= 6) return 'storm'; if (G.day === 8 && m >= 660 && m < 1080 && !G.mem.mum) return 'mum'; if (G.day >= 10 && m >= 420 && m < 720 && !G.cases.dig && G.garden.some(b => b.crop)) return 'dig'; return opt.moments && G.mem.moment !== G.day ? moment(G, m) : null; }
export const STORIES = {
  storm(G) { G.mem.storm = G.day; const who = (G.npc.simbaOut || 0) >= 2 ? 'simba' : 'cali', n = CATNAME[who], he = who === 'simba' ? 'he' : 'she', right = who === 'simba' ? 'next' : 'shelf'; let left = 3;
    const places = { wardrobe: ['The wardrobe', who === 'simba' ? 'Only jumpers. On the way back you see wet paw prints on the inside of the front door, going out.' : 'Only jumpers. No sound, but she never makes one.'],
      bed: ['Under the bed', who === 'simba' ? 'Dust and one of Floppy\'s toys. The window by the door is open a hand\'s width.' : 'Dust and one of Floppy\'s toys. Something scratches, somewhere in the living room.'],
      garden: ['The garden', who === 'simba' ? 'The catnip is flat again. Prints in the wet soil go on towards next door\'s fence.' : 'No prints in the wet soil. She did not go out.'],
      box: ['The box under the cat tree', who === 'simba' ? 'Empty, and cold. He has not been in it tonight.' : 'Empty. From here you can hear scratching behind the bookshelf.'],
      next: ['Mrs Alvarez\'s tomato bed', 'Nothing but wet tomato plants.'], shelf: ['Behind the bookshelf', 'A gap, a lizard\'s tail, and nothing else.'] };
    const found = () => { tr(G, who, 8); G.mem.stormFound = true; return { end: who === 'simba' ? 'Simba is asleep under Mrs Alvarez\'s tomato plants, dry, on a folded sack she must have put there. He lets you carry him home.' : 'Cali is wedged behind the bookshelf with her eyes on the wall. She did not make a sound. You move the shelf a hand\'s width and she walks out.' }; };
    const search = () => ({ text: left === 3 ? 'At eight the lights go out. Rain on the windows. You count cats by torchlight and get four. ' + n + ' is not here. You have time to look in three places before midnight.' : 'Where next? You have time for ' + left + ' more.',
      opts: Object.keys(places).filter(k => !places[k].done).map(k => ({ label: places[k][0], pick: () => { places[k].done = true; left--; if (k === right) return found(); if (!left) { tr(G, who, -4); cash(G, -60, 'Vet: ' + n); G.mem.sick = who; return { end: places[k][1] + ' It is midnight. You stop. In the morning ' + he + ' is at the door, soaked and sneezing. The vet takes $60.' }; } return { text: places[k][1], opts: [{ label: 'Keep looking', pick: search }] }; } })) });
    return search(); },
  meet(G) { let score = 0; G.mem.meetDay = 0;
    const end = () => { if (score >= 4) { G.met = 'good'; G.love = cl(G.love + 3); for (const d of ['tyson', 'taurus']) G.dogs[d] = cl(G.dogs[d] + 6); for (const c of Object.keys(G.trust)) tr(G, c, 2); return { end: 'It went well. Tanmay says next time he will bring Tyson too.' }; } if (score >= 1) { G.met = 'ok'; G.love = cl(G.love + 1); return { end: 'It went well enough. Nobody was hurt and nothing was broken.' }; } G.met = 'bad'; G.love = cl(G.love - 1); for (const c of Object.keys(G.trust)) tr(G, c, -2); return { end: 'It did not go well. Tanmay says they will try again when everyone has forgotten.' }; };
    const three = { text: 'Floppy starts to yell. He does that when a room is tense.', opts: [
      { label: 'Sit on the floor between them', pick: () => { score += 2; tr(G, 'floppy', 3); return { text: 'You sit down. Floppy climbs onto you and goes quiet. Taurus puts his chin on your shoe.', opts: [{ label: 'Go on', pick: end }] }; } },
      { label: 'Ask Tanmay to take Taurus home', pick: () => ({ text: 'They go. Taurus looks back from the door.', opts: [{ label: 'Go on', pick: end }] }) },
      { label: 'Tell Floppy to hush', pick: () => { score--; tr(G, 'floppy', -3); return { text: 'He yells louder and bats at your ankle.', opts: [{ label: 'Go on', pick: end }] }; } }] };
    const two = { text: 'Taurus pulls towards the kitchen. The bowls are there.', opts: [
      { label: 'Let him sniff the bowls', pick: () => { score--; tr(G, 'macy', -4); return { text: 'He eats Macy\'s leftovers in one mouthful. Macy screams at him from under the table.', opts: [{ label: 'Go on', pick: () => three }] }; } },
      { label: 'Keep him in the living room', pick: () => { score++; return { text: 'He lies down on the rug and watches the doorway.', opts: [{ label: 'Go on', pick: () => three }] }; } },
      { label: 'Take him out to the garden', pick: () => { const b = G.garden.find(q => q.crop); if (b) Object.assign(b, { crop: null, g: 0, weeds: false }); return { text: 'He digs up the corner of a bed before Tanmay gets to him.', opts: [{ label: 'Go on', pick: () => three }] }; } }] };
    const first = (c, v, text, fx) => ({ label: CATNAME[c], pick: () => { score += v; if (fx) fx(); return { text, opts: [{ label: 'Go on', pick: () => two }] }; } });
    return { text: 'Tanmay is at the door with Taurus on a short lead. Taurus has smelled the cats already. Which cat do you bring out first?', opts: [
      first('floppy', 2, 'Floppy walks up and sits down in front of him. Taurus looks at Tanmay, then lies down too.'), first('simba', 1, 'Simba walks a wide circle round him and stops at the front door. He wants out more than he wants a fight.'),
      first('macy', 1, 'Macy checks whether the dog has brought food. He has not. She loses interest.'), first('saki', -1, 'Saki looks at the dog once and leaves for the bedroom with her tail straight up.', () => tr(G, 'saki', -3)),
      first('cali', -2, 'Cali growls from the top of the cat tree and does not come down for the rest of the day.', () => tr(G, 'cali', -5))] }; },
  dig(G) { const fox = !((G.npc.simbaOut || 0) > 0 && G.d.simbaLeft === 0 && (G.npc.simbaOut || 0) > (G.mem.outSeen || 0)); G.mem.outSeen = G.npc.simbaOut || 0; const who = fox ? 'fox' : 'simba';
    const clues = { hole: ['The hole', fox ? 'A deep narrow hole, deeper than your forearm. It smells sharp.' : 'A shallow scrape the width of your hand. At the bottom is a strip of pink foil.'], fence: ['The fence', fox ? 'Red-brown hairs on the bottom rail, coarser than any of the cats\'.' : 'No hair on the fence and no gap under it.'],
      prints: ['The prints', fox ? 'Narrow prints, with a claw mark in front of every toe.' : 'Small round prints with no claw marks.'], cats: ['The cats', fox ? 'All five are clean. Simba keeps going to the back door and growling at it.' : 'Simba has soil between his toes. The other four are clean.'] };
    const answer = a => { const ok = a === who; G.cases.dig = ok ? 'full' : 'wrong'; if (ok && fox) return { end: 'A fox. You block the gap under the fence with bricks. Nothing digs there the next night.' }; if (ok) { tr(G, 'simba', 3); return { end: 'Simba. At the bottom of the scrape is the rest of the foil from the treat bag. He buried what Macy left. You take the foil away and say nothing to him.' }; }
      const b = G.garden.find(q => q.crop); if (b) Object.assign(b, { crop: null, g: 0, weeds: false }); if (a !== 'fox' && a !== 'taurus') tr(G, a, -4); return { end: 'It was ' + (fox ? 'a fox' : 'Simba') + '. You did nothing about it, and the next night the bed was dug out again. The plants in it are gone.' }; };
    const look = () => ({ text: 'One of the garden beds was dug up in the night. Soil is thrown a metre across the path. What do you look at?', opts: Object.keys(clues).map(k => ({ label: clues[k][0], pick: () => ({ text: clues[k][1], opts: [{ label: 'Look at something else', pick: look }, { label: 'I know who it was', pick: () => ({ text: 'Who dug up the bed?', opts: [['simba', 'Simba'], ['floppy', 'Floppy'], ['fox', 'A fox'], ['taurus', 'Taurus']].map(([id, l]) => ({ label: l, pick: () => answer(id) })) }) }] }) })) }); return look(); },
  mum(G) { G.mem.mum = true; G.stock.meals += 2; const tidy = G.d.fedAM, grows = G.garden.some(b => b.crop);
    return { text: 'Your mum is at the door with a pot of dal and a bag of things you did not ask for. ' + (tidy ? 'She counts five fed cats and nods.' : 'She looks at the empty bowls and fills them herself.') + (grows ? ' She walks round the garden and pinches out the tops of two plants.' : ''),
      opts: [{ label: 'Go on', pick: () => ({ text: 'She picks up the second chai cup from the draining board and asks who it is for.', opts: [
        { label: 'Tell her about Tanmay', pick: () => { G.mem.mumKnows = true; G.love = cl(G.love + 1); return { end: 'She asks what he does, whether he eats properly, and when she is meeting him. In that order.' }; } },
        { label: 'Say it is yours', pick: () => ({ end: 'She looks at the cup, then at you, and lets it go. For now.' }) }] }) }] }; },
  // ---- everyday cat moments: one choice each ----
  zoom(G) { G.mem.moment = G.day; return { text: 'At ten past three something ran the length of the flat, turned at the front door and ran back. Then again. You have been awake since.', opts: [
    { label: 'You got up and played it out of them', pick: () => { G.sleep = cl(G.sleep - 8); tr(G, 'simba', 3); tr(G, 'cali', 3); return { end: 'Ten minutes of wand toy in the dark. Simba ran into the door once. Then all five slept, and so did you. A chase in the evening usually heads this off.' }; } },
    { label: 'You put the pillow over your head', pick: () => { G.sleep = cl(G.sleep - 14); return { end: 'They stopped at about four. Cali finished up asleep on your feet. A chase in the evening usually heads this off.' }; } }] }; },
  hairball(G) { G.mem.moment = G.day; G.mem.hair = G.day; return { text: 'There is a hairball on the rug by the sofa, still warm. Floppy is washing a leg next to it.', opts: [
    { label: 'Clean it up', pick: () => ({ end: 'Kitchen roll and the spray. His coat is long and it has not seen a brush in days.' }) },
    { label: 'Clean it up, then brush him', pick: () => { (G.mem.brush = G.mem.brush || {}).floppy = G.day; tr(G, 'floppy', 4); G.min += 15; return { end: 'You fill the brush twice. He rolls over so you can do the other side.' }; } }] }; },
  laptop(G) { G.mem.moment = G.day; return { text: 'Saki is lying across the laptop keyboard. The screen says jjjjjjjjjjjjjjjjjjjj.', opts: [
    { label: 'Lift her off', pick: () => { tr(G, 'saki', -3); return { end: 'She goes stiff, lets you put her on the sofa and washes the place you touched.' + nudge(G, 'saki', -1) }; } },
    { label: 'Work round her', pick: () => { tr(G, 'saki', 3); G.min += 20; return { end: 'You type with one hand for twenty minutes. She leaves when the fan comes on.' + nudge(G, 'saki', 1) }; } },
    { label: 'Put the charger where she can lie on it', pick: () => { tr(G, 'saki', 2); return { end: 'She moves a hand\'s width, onto the warm charger, and you get the keyboard back.' }; } }] }; },
  cup(G) { G.mem.moment = G.day; return { text: 'Cali is on the counter with one paw against your cup. She looks at you and moves it a centimetre towards the edge.', opts: [
    { label: 'Say her name', pick: () => { cash(G, -4, 'A new cup'); return { end: 'She stops, paw still on it. Then she pushes it off and watches it go. A new cup is $4.' }; } },
    { label: 'Move the cup', pick: () => { tr(G, 'cali', 2); return { end: 'You get to it in time. She pushes the teaspoon off instead and looks over the edge after it.' }; } },
    { label: 'Pick her up', pick: () => { tr(G, 'cali', -1); return { end: 'She goes down onto the floor without a fight and is back up before you have turned round.' }; } }] }; },
  lizard(G) { G.mem.moment = G.day; return { text: 'Cali drops something by your foot and sits back. It is a lizard, and it is not dead.', opts: [
    { label: 'Catch it under a glass', pick: () => { tr(G, 'cali', 3); G.min += 10; return { end: 'It takes four tries. You carry it out to the fence. Cali watches the glass the whole way.' }; } },
    { label: 'Tell her she is clever', pick: () => { tr(G, 'cali', 5); G.mem.lizard = G.day; return { end: 'She lets it go so you will say it again. It is under the fridge now.' }; } },
    { label: 'Shut her in the bedroom and deal with it', pick: () => { tr(G, 'cali', -2); G.min += 10; return { end: 'The lizard goes out on a dustpan. Cali scratches at the bedroom door until you open it.' }; } }] }; },
  dash(G) { G.mem.moment = G.day; const knows = trickOf(G, 'simba').done; return { text: 'You open the front door to put the bins out and Simba is past your ankle and onto the path.', opts: [
    { label: 'Call him', pick: () => { if (knows) { tr(G, 'simba', 3); return { end: 'He stops at the gate, looks back and comes in at a trot. That is the "come" from his lessons.' }; } simbaDoor(G, true, true); return { end: 'He looks back from the gate and goes over it. He will be two or three hours. He has not learned to come when called.' }; } },
    { label: 'Shake the treat bag', pick: () => { if (G.stock.treats < 1) { simbaDoor(G, true, true); return { end: 'The bag is empty and makes no sound. He goes over the gate.' }; } G.stock.treats--; tr(G, 'simba', 1); return { end: 'He is back inside before the bag stops moving. Macy got there first.' }; } },
    { label: 'Let him go', pick: () => { simbaDoor(G, true, true); return { end: 'He is over the gate and gone. He will be two or three hours.' }; } }] }; },
  // ---- shared moments: the same thing happens, and it goes differently for each cat, and differently again as a trait eases or grows ----
  chicken(G, cat) { G.mem.moment = G.day; const c = cat || CYCLE[G.day % 5], lv = traitLv(G, c), T = 'A piece of chicken slides off the board and lands on the kitchen floor. ';
    if (c === 'macy') return { text: T + 'Macy has it in her mouth before it has stopped moving.', opts: [
      { label: 'Let her have it', pick: () => { tr(G, 'macy', 3); G.d.macyTreats = (G.d.macyTreats || 0) + 1; return { end: 'She eats it under the table with her back to the room.' + nudge(G, 'macy', -1) }; } },
      { label: 'Take it back', pick: () => { if (lv === 3) return { end: 'You open her mouth and it has gone already. She licks your thumb.' }; tr(G, 'macy', -2); return { end: 'She lets go on the second try and follows you to the bin, shouting.' + nudge(G, 'macy', 1) }; } }] };
    if (c === 'cali') return { text: T + 'Cali bats it under the cooker and lies down on her side to fish for it.', opts: [
      { label: 'Fish it out for her with a spoon', pick: () => { tr(G, 'cali', 3); return { end: 'She takes it off the spoon and carries it up the cat tree.' }; } },
      { label: 'Leave her to it', pick: () => { tr(G, 'cali', 1); G.min += 10; return { end: lv === 1 ? 'She gives up after a minute and comes to see what else is on the board.' : 'Ten minutes later she is still there, one arm under the cooker up to the shoulder. She gets it.' + nudge(G, 'cali', -1) }; } }] };
    if (c === 'saki') return { text: T + 'Saki looks at it from the doorway and does not come in.', opts: [
      { label: 'Step back from it', pick: () => { tr(G, 'saki', 3); return { end: (lv === 3 ? 'She waits until you have left the kitchen. When you come back it has gone.' : 'She walks in, picks it up by one corner and takes it into the hall.') + nudge(G, 'saki', 1) }; } },
      { label: 'Hold it out to her', pick: () => { if (lv === 1) { tr(G, 'saki', 4); return { end: 'She takes it from your fingers, teeth only, and eats it where she stands.' }; } tr(G, 'saki', -1); return { end: 'She looks at your hand, then at you, and goes back down the hall.' + nudge(G, 'saki', -1) }; } }] };
    if (c === 'floppy') return { text: T + 'It lands on Floppy, who is asleep against the cupboard. He does not wake.', opts: [
      { label: 'Pick it off him', pick: () => { tr(G, 'floppy', 1); return { end: 'He opens one eye when you lift it, and shuts it again.' }; } },
      { label: 'Leave it there', pick: () => { tr(G, 'macy', 2); return { end: 'Macy finds it within the minute and eats it off his back. He sleeps through that as well.' }; } }] };
    return { text: T + 'Simba sniffs it, picks it up and walks to the front door with it.', opts: [
      { label: 'Let him keep it', pick: () => { tr(G, 'simba', 2); return { end: 'He puts it down on the mat, sits next to it and looks at the handle.' }; } },
      { label: 'Swap it for a treat', pick: () => { if (G.stock.treats < 1) return { end: 'The treat bag is empty. He keeps the chicken.' }; G.stock.treats--; tr(G, 'simba', 3); return { end: 'He drops the chicken for the treat. Macy takes the chicken.' }; } }] }; },
  thunder(G, cat) { G.mem.moment = G.day; const c = cat || CYCLE[(G.day * 2) % 5], lv = traitLv(G, c), T = 'Thunder, close enough to rattle the window. ';
    if (c === 'saki') return { text: T + 'Saki is under the bed before the sound has finished.', opts: [
      { label: 'Lie on the floor by the bed', pick: () => { G.min += 15; if (lv === 3) { tr(G, 'saki', 1); return { end: 'She stays at the back, against the wall. You can see her eyes.' + nudge(G, 'saki', 1) }; } tr(G, 'saki', 4); return { end: 'After a few minutes she comes to the edge and sits with her side against your arm.' + nudge(G, 'saki', 1) }; } },
      { label: 'Pull her out', pick: () => { tr(G, 'saki', -4); return { end: 'She comes out stiff, with every claw in the carpet, and is back under as soon as you let go.' + nudge(G, 'saki', -2) }; } },
      { label: 'Leave her be', pick: () => { tr(G, 'saki', 1); return { end: 'She comes out when the rain stops, and washes.' }; } }] };
    if (c === 'floppy') return { text: T + 'Floppy lifts his head, looks at the window and puts it down again.', opts: [
      { label: 'Sit down next to him', pick: () => { tr(G, 'floppy', 2); G.sleep = cl(G.sleep + 3); G.min += 10; return { end: 'He rolls so that his back is against your leg and goes back to sleep.' }; } },
      { label: 'Carry on with what you were doing', pick: () => ({ end: 'He is asleep again before the next one.' }) }] };
    if (c === 'macy') return { text: T + 'Macy runs, but to the kitchen. She is sitting at the cupboard when you get there.', opts: [
      { label: 'Give her three biscuits', pick: () => { tr(G, 'macy', 2); G.d.macyTreats = (G.d.macyTreats || 0) + 1; return { end: 'She eats them and looks at the cupboard again. The thunder is forgotten.' + nudge(G, 'macy', -1) }; } },
      { label: 'Sit on the kitchen floor with her', pick: () => { tr(G, 'macy', 3); G.min += 10; return { end: 'She climbs onto your lap, the half of her that fits, and shakes a little at each bang.' + nudge(G, 'macy', 1) }; } }] };
    if (c === 'cali') return { text: T + 'Cali is on the sill with her ears forward, watching the rain run down the glass.', opts: [
      { label: 'Watch it with her', pick: () => { tr(G, 'cali', 3); G.min += 10; return { end: 'She follows single drops down the pane with her nose. After a while you are doing it too.' }; } },
      { label: 'Draw the curtain', pick: () => { tr(G, 'cali', -1); return { end: 'She goes under the curtain and carries on.' }; } }] };
    return { text: T + (lv === 3 ? 'Simba is at the front door, shouting to be let out into it.' : 'Simba is at the front door, looking at the handle.'), opts: [
      { label: 'Open it so he can see', pick: () => { tr(G, 'simba', 2); if (lv === 3) { simbaDoor(G, true, true); return { end: 'He goes out into it. He is back in twenty minutes, soaked, and lets you use the towel on him.' }; } return { end: 'He looks at the rain bouncing off the path and backs in over your feet.' + nudge(G, 'simba', 1) }; } },
      { label: 'Keep it shut', pick: () => { tr(G, 'simba', -1); return { end: 'He sits with his nose to the gap under the door until it has passed.' + nudge(G, 'simba', -1) }; } }] }; },
  visitor(G) { G.mem.moment = G.day; G.mem.box = Math.min(2, (G.mem.box || 0) + 1); const rl = traitLv(G, 'simba'), wl = traitLv(G, 'saki');
    return { text: 'The doorbell. A man with a parcel that has to be signed for. ' + (rl === 1 ? 'Simba watches the door from the sofa.' : 'Simba is at the door before you are.') + ' Floppy is lying across the hall. Cali goes up the cat tree. ' + (wl === 1 ? 'Saki sits in the bedroom doorway to see who it is.' : 'Saki has gone under the bed.'), opts: [
      { label: 'Open the door a hand\'s width', pick: () => { if (rl === 3) { simbaDoor(G, true, true); return { end: 'It is enough. Simba goes through the gap and past the man\'s boots. You sign with one eye on the gate. Macy inspects the parcel.' }; } tr(G, 'simba', 1); return { end: 'You sign through the gap with your foot across it. Simba leans on your ankle the whole time. Macy inspects the parcel.' }; } },
      { label: 'Pick Simba up first', pick: () => { if (rl === 1) { tr(G, 'simba', 1); return { end: 'He did not need it. You sign one-handed with a cat who is not trying to go anywhere. Floppy gets stepped over twice.' }; } tr(G, 'simba', -1); return { end: 'He lets you hold him for as long as the door is open, pushing against your arm. You sign one-handed. Floppy gets stepped over twice.' }; } },
      { label: 'Ask him to leave it on the step', pick: () => { tr(G, 'saki', 1); return { end: 'He does. You wait for the gate to click and bring it in. ' + (wl === 1 ? 'Saki walks once round the parcel.' : 'Saki comes out twenty minutes later.') + ' The empty box is by the door.' }; } }] }; },
};
// the order the shared moments go round the cats, and which of them take a cat (the board shows those once per cat)
const CYCLE = ['macy', 'cali', 'saki', 'floppy', 'simba'];
export const PER_CAT = ['chicken', 'thunder'];
// the name of each story and moment, and when it starts (the game shows the name, the board shows both)
// The nine moments take turns, one a day from day 2, and the day's moment happens only in its own hours.
export const INFO = { storm: ['Friday night', 'Starts at 8 pm on a Friday, from day 6, while Bethany is at home.'], meet: ['Taurus meets the cats', 'Starts between 11 am and 6 pm on the day the meeting was agreed.'], mum: ['Sunday morning', 'Starts on day 8, between 11 am and 6 pm.'], dig: ['The dug-up bed', 'Starts on a morning from day 10, once something is planted in the garden.'],
  zoom: ['Ten past three', 'A cat moment, 7 to 9 am, unless there was a chase (wand, laser or teasing) after 6 pm the evening before.'], hairball: ['The rug', 'A cat moment, 10 am to 6 pm, when Floppy has gone three days without a brush.'], laptop: ['Saki and the laptop', 'A cat moment, 9 am to noon.'], cup: ['The cup', 'A cat moment, 11 am to 5 pm. Every other day once Cali\'s hunting has grown; never once it has eased.'], lizard: ['What Cali brought', 'A cat moment, 2 to 5 pm.'], dash: ['Simba and the front door', 'A cat moment, 5:30 to 7:30 pm, if he has not been out. Every other evening once his roaming has grown; never once it has eased. The dash that the first game was about.'],
  chicken: ['The chicken on the floor', 'A shared moment, 5 to 8 pm. It falls to a different cat each time and goes differently for each.'], thunder: ['Thunder', 'A shared moment, 1 to 9 pm. A different cat is nearest each time.'], visitor: ['The doorbell', 'A shared moment, 10 am to 4 pm. All five are in it; how it goes depends on Simba\'s roaming and Saki\'s wariness. The parcel leaves a box behind.'] };
