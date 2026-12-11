// Her phone on screen: a home screen with four apps (Messages, List, Today, Bank). Texts come in here and she answers by picking a line.
import * as P from './texts.js';
import { clock, DAYS, DAYNAME, dow, RENT } from './sim.js';
const h = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt !== undefined) n.textContent = txt; return n; };
export function initPhone(root, api) {   // api: { G(), changed(before) , values() }
  let view = { app: 'home' }, hold = 0, timer = 0, lastSig = '', busy = false;
  root.textContent = ''; const inn = h('div', 'ph-in'), status = h('div', 'ph-status'), time = h('span', 'ph-time'), bat = h('span', 'ph-bat'); bat.appendChild(h('i')); status.append(time, bat);
  const screen = h('div', 'ph-screen'), bar = h('div', 'ph-bar'); bar.title = 'Home'; bar.onclick = () => go({ app: 'home' }); inn.append(h('div', 'ph-island'), status, screen, bar); root.appendChild(inn);
  const G = () => api.G(), short = min => clock(min).replace(/ (am|pm)/, '');
  function go(v) { view = v; hold = 0; clearTimeout(timer); render(); }
  function head(title, back) { const t = h('div', 'ph-head'); const b = h('button', 'ph-back', '‹'); b.type = 'button'; b.setAttribute('aria-label', 'Back'); b.onclick = () => go(back); t.append(b, h('b', '', title), h('span', 'ph-sp')); return t; }
  function render() { const g = G(); if (!g || busy) return; busy = true; time.textContent = short(g.min); inn.classList.toggle('dark', view.app === 'home'); screen.textContent = ''; ({ home, messages, thread, list, today, bank })[view.app](g); lastSig = sig(g); busy = false; }
  function home(g) { const w = h('div', 'ph-home'); w.append(h('div', 'ph-big', short(g.min)), h('div', 'ph-date', DAYNAME[dow(g.day)] + ', day ' + g.day)); const grid = h('div', 'ph-grid');
    for (const [app, label, cls, glyph] of [['messages', 'Messages', 'msg', '✉'], ['list', 'List', 'lst', '☰'], ['today', 'Today', 'cal', String(g.day)], ['bank', 'Bank', 'bnk', '$']]) { const b = h('button', 'ph-app'); b.type = 'button'; const ic = h('span', 'ph-ic ' + cls, glyph); const n = app === 'messages' ? P.unread(g) : app === 'list' ? P.shopping(g).length : 0; if (n) ic.appendChild(h('i', 'ph-badge', String(n))); b.append(ic, h('span', '', label)); b.onclick = () => go({ app }); grid.appendChild(b); }
    w.appendChild(grid); screen.appendChild(w); }
  function messages(g) { screen.appendChild(head('Messages', { app: 'home' })); const box = h('div', 'ph-scroll'); const whos = Object.keys(P.PEOPLE).filter(w => (g.phone.log[w] || []).length || g.phone.wait[w]);
    whos.sort((a, b) => last(g, b) - last(g, a)); for (const who of whos) { const log = g.phone.log[who] || [], l = log[log.length - 1], row = h('button', 'ph-row'); row.type = 'button'; const av = h('span', 'ph-av', P.personName(g, who)[0]); av.style.background = P.PEOPLE[who].col;
      const mid = h('span', 'ph-mid'); mid.append(h('b', '', P.personName(g, who)), h('span', '', l ? (l.me ? 'You: ' : '') + l.text : 'No messages yet')); row.append(av, mid); if (g.phone.unread[who]) row.appendChild(h('i', 'ph-dot')); row.onclick = () => go({ app: 'thread', who }); box.appendChild(row); }
    if (!whos.length) box.appendChild(h('p', 'ph-empty', 'No messages yet.')); screen.appendChild(box); }
  const last = (g, who) => { const log = g.phone.log[who] || [], l = log[log.length - 1], w = g.phone.wait[who]; return Math.max(l ? l.day * 1440 + l.min : 0, w ? w.day * 1440 + w.at : 0); };
  function thread(g) { const who = view.who, log = g.phone.log[who] || []; g.phone.unread[who] = 0; const hd = head(P.personName(g, who), { app: 'messages' }); screen.appendChild(hd);
    const box = h('div', 'ph-scroll ph-thread'); let prev = -1e9; const shown = log.slice(0, log.length - hold);
    for (const e of shown) { const t = e.day * 1440 + e.min; if (t - prev > 45) box.appendChild(h('div', 'ph-stamp', (e.day === g.day ? 'Today' : DAYS[dow(e.day)]) + ' ' + clock(e.min))); prev = t; box.appendChild(h('div', 'ph-bub ' + (e.me ? 'me' : 'in'), e.text)); }
    if (hold) { const ty = h('div', 'ph-bub in typing'); ty.append(h('i'), h('i'), h('i')); box.appendChild(ty); }
    if (!shown.length && !hold) box.appendChild(h('p', 'ph-empty', 'No messages yet.')); screen.appendChild(box);
    const opts = hold ? null : P.options(g, who), foot = h('div', 'ph-opts');
    if (opts) for (const o of opts) { const b = h('button', o.say ? '' : 'none', o.say || 'Leave it unanswered'); b.type = 'button'; b.onclick = () => answer(who, o.i); foot.appendChild(b); } else foot.appendChild(h('div', 'ph-input', 'Message'));
    screen.appendChild(foot); box.scrollTop = box.scrollHeight; api.badge(); }
  function answer(who, i) { const g = G(), before = api.values(), back = P.reply(g, who, i); api.changed(before); hold = back.length; render(); const next = () => { if (view.app !== 'thread' || view.who !== who) { hold = 0; return; } if (hold > 0) { hold--; render(); if (hold > 0) timer = setTimeout(next, 1300); } }; if (hold) timer = setTimeout(next, api.fast ? 0 : 1500); }
  function list(g) { screen.appendChild(head('List', { app: 'home' })); const box = h('div', 'ph-scroll ph-pad'), need = P.shopping(g); box.appendChild(h('div', 'ph-sub', 'Running low'));
    if (need.length) for (const s of need) { const r = h('div', 'ph-line'); r.append(h('i', 'ph-box'), h('span', '', s)); box.appendChild(r); } else box.appendChild(h('p', 'ph-empty', 'Nothing is running low.'));
    if (need.length && api.order) { const ob = h('button', 'ph-order', g.order ? 'Order on its way' : 'Have it delivered, $5 more'); ob.type = 'button'; ob.disabled = !!g.order; const on = h('p', 'ph-empty', ''); ob.onclick = () => { on.textContent = api.order(); ob.disabled = true; }; box.append(ob, on); }
    const s = g.stock; box.appendChild(h('div', 'ph-sub', 'At home now')); for (const [n, t] of [[s.meals, 'meals'], [s.catFood, 'cat feeds'], [s.chai, 'pots of chai'], [s.treats, 'cat treats'], [s.ice, 'scoops of ice cream']]) { const r = h('div', 'ph-line'); r.append(h('b', '', String(n)), h('span', '', t)); box.appendChild(r); }
    box.appendChild(h('p', 'ph-empty', 'The corner shop is a walk from the front door.')); screen.appendChild(box); }
  function today(g) { screen.appendChild(head('Today', { app: 'home' })); const box = h('div', 'ph-scroll ph-pad'); box.appendChild(h('div', 'ph-sub', DAYNAME[dow(g.day)] + ', day ' + g.day));
    for (const [what, st] of P.agenda(g)) { const r = h('div', 'ph-line' + (st === 'done' ? ' done' : '')); r.append(h('span', '', what), h('em', st === 'missed' ? 'bad' : '', st)); box.appendChild(r); } screen.appendChild(box); }
  function bank(g) { screen.appendChild(head('Bank', { app: 'home' })); const box = h('div', 'ph-scroll ph-pad'); box.append(h('div', 'ph-sub', 'Balance'), h('div', 'ph-money', '$' + g.money), h('p', 'ph-empty', 'Rent of $' + RENT + ' leaves on Saturday night.' + (g.money < RENT ? ' You are $' + (RENT - g.money) + ' short.' : '')), h('div', 'ph-sub', 'Latest'));
    const led = (g.ledger || []).slice().reverse(); for (const e of led) { const r = h('div', 'ph-line'); r.append(h('span', '', e.what + ' · ' + DAYS[dow(e.day)]), h('em', e.amt < 0 ? 'bad' : 'good', (e.amt < 0 ? '-$' : '+$') + Math.abs(e.amt))); box.appendChild(r); } if (!led.length) box.appendChild(h('p', 'ph-empty', 'Nothing yet.')); screen.appendChild(box); }
  function sig(g) { const v = view.app; return v + '|' + (v === 'home' ? P.unread(g) + ':' + P.shopping(g).length + ':' + g.day : v === 'messages' ? JSON.stringify([g.phone.unread, Object.keys(g.phone.log).map(k => g.phone.log[k].length), Object.keys(g.phone.wait)]) : v === 'thread' ? view.who + (g.phone.log[view.who] || []).length + ':' + !!g.phone.wait[view.who] : v === 'list' ? JSON.stringify(g.stock) : v === 'today' ? JSON.stringify(P.agenda(g)) : g.money + ':' + (g.ledger || []).length); }
  const self = { isOpen: () => !root.hidden, open(v) { root.hidden = false; go(v || { app: 'home' }); }, close() { root.hidden = true; hold = 0; clearTimeout(timer); }, toggle() { if (root.hidden) self.open(); else self.close(); },
    refresh() { const g = G(); if (root.hidden || hold || busy || !g) return; time.textContent = short(g.min); const big = screen.querySelector('.ph-big'); if (big) big.textContent = short(g.min); if (sig(g) !== lastSig) render(); } };
  return self; }
