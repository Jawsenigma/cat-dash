// Shared memory and live presence, when the page is opened where they exist (a shared claude.ai page, both signed in).
// Everything here is optional: with no connection every call does nothing and the game plays on one computer.
let db = null, room = null, peers = [];
export const state = { db: false, room: false };
// Away from the Claude page (on GitHub) the same things go through the game's own Google sheet, if config.js names one.
const CFG = (typeof window !== 'undefined' && window.LWC_CONFIG) || {}, LOCAL = typeof location !== 'undefined' && location.hostname === '127.0.0.1';
const API = typeof CFG.shareUrl === 'string' && (/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(CFG.shareUrl) || (LOCAL && /^http:\/\/127\.0\.0\.1:\d+\/exec$/.test(CFG.shareUrl))) ? CFG.shareUrl : '';
const house = () => { try { return localStorage.getItem('room.house') || ''; } catch (e) { return ''; } };
async function call(p) { const q = Object.keys(p).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(p[k])).join('&'); const r = q.length < 1600 ? await fetch(API + '?' + q + '&_=' + Date.now(), { method: 'GET', redirect: 'follow', cache: 'no-store' }) : await fetch(API, { method: 'POST', redirect: 'follow', body: JSON.stringify(p) }); return r.json(); }
const sheetDb = { doc: path => ({ get: async () => { const r = await call({ a: 'get', k: path, code: house() }); return { exists: !!(r && r.ok && r.v && typeof r.v === 'object'), data: () => r.v }; }, set: async data => { const r = await call({ a: 'set', k: path, v: JSON.stringify(data), code: house() }); if (r && r.ok === false && /code/.test(String(r.error))) state.denied = true; } }) };
// the word that lets this computer write to the sheet. It is kept on this computer only.
export function setHouse(c) { try { localStorage.setItem('room.house', String(c || '').trim().slice(0, 60)); } catch (e) {} state.denied = false; }
// Asks the sheet who this device is. With one passcode each, the answer names the player the stored word belongs to.
const WHO = w => w === 'bethany' || w === 'tanmay' ? w : '';
function took(r) { state.locked = !!(r && r.ok && r.locked && r.write); state.personal = !!(r && r.ok && r.personal); state.me = state.locked ? WHO(r.who) : ''; state.roomKey = state.locked && typeof r.room === 'string' && /^[0-9a-f]{8,64}$/.test(r.room) ? r.room : ''; state.seenAgo = state.locked && typeof r.otherSeen === 'number' && isFinite(r.otherSeen) ? r.otherSeen : -1; state.seenAt = Date.now(); }
export async function check() { if (state.kind !== 'sheet') return { kind: state.db ? 'claude' : 'none' }; try { const r = await call({ a: 'ping', code: house() }); took(r); return { kind: 'sheet', ok: !!(r && r.ok), locked: !!(r && r.locked), write: !!(r && r.write), version: (r && r.version) || 1, personal: !!(r && r.personal), who: state.me, problem: r && r.problem === 'codes' ? 'codes' : '' }; } catch (e) { return { kind: 'sheet', ok: false }; } }
// A light call every half minute while playing: it tells the sheet this player is here, and brings back how long ago the other one was.
export async function beat() { if (state.kind !== 'sheet' || !state.locked || !state.personal) return; try { const r = await call({ a: 'ping', code: house() }); if (r && r.ok && r.write) took(r); } catch (e) {} }
// the other one called in within the last minute and a quarter
export const otherHere = () => state.personal && state.seenAgo >= 0 && state.seenAgo + (Date.now() - (state.seenAt || 0)) / 1000 < 75;
export const hasHouse = () => !!house();
// a whole game, kept in the sheet behind the house code so it opens the same on any device
export async function getSave(who) { try { if (state.kind !== 'sheet' || !state.locked) return null; const r = await call({ a: 'get', k: 'saves/' + pre + who, code: house() }); return r && r.ok && r.v && typeof r.v === 'object' ? r.v : null; } catch (e) { return null; } }
export async function putSave(who, data, leaving) { if (state.kind !== 'sheet' || !state.locked) return false; const body = JSON.stringify({ a: 'set', k: 'saves/' + pre + who, v: JSON.stringify(data), code: house() }); if (body.length > 60000) return false;
  try { if (leaving) { fetch(API, { method: 'POST', body, keepalive: true }).catch(() => {}); return true; } const r = await (await fetch(API, { method: 'POST', redirect: 'follow', body })).json(); return !!(r && r.ok); } catch (e) { return false; } }
export function init() { try { if (!window.claude || !window.claude.use) { if (API) { db = sheetDb; state.db = true; state.kind = 'sheet'; } return; } window.claude.use('db').then(d => { db = d; state.db = !!d; }).catch(() => {});
    window.claude.use('room').then(r => { room = r; state.room = !!r; if (r) r.onPeers(c => { peers = c.peers || []; }, () => { state.room = false; }); }).catch(() => {}); } catch (e) {} }
// one finished day of one player, for the other player's game to read
// save 1 uses the plain names; saves 2 and 3 keep their own days, so a practice game never overwrites the real one
let pre = ''; export function setSlot(n) { pre = n > 1 ? 's' + n + '-' : ''; }
export function putDay(who, day, data) { try { if (db) db.doc('days/' + pre + who + '-' + day).set(data).catch(() => {}); } catch (e) {} }
export async function getDay(who, day) { try { if (!db) return null; const s = await db.doc('days/' + pre + who + '-' + day).get(); return s.exists ? s.data() : null; } catch (e) { return null; } }
export function putWeek(who, n, data) { try { if (db) db.doc('weeks/' + pre + who + '-' + n).set(data).catch(() => {}); } catch (e) {} }
// where I am right now, for whoever else has the page open
export function here(p) { try { if (room) room.presence(p).catch(() => {}); } catch (e) {} try { if (conn && conn.open) conn.send(p); } catch (e) {} }
// the other player, if they are on the page right now
export function other(who) { if (lastIn && lastIn.w === who && Date.now() - lastIn.t < 3000) return lastIn; try { for (const p of peers) { if (p.isMe || p.kind !== 'viewer') continue; const s = p.presence || {}; if (s.w === who && typeof s.x === 'number' && typeof s.z === 'number' && typeof s.pl === 'string' && Date.now() - (s.t || 0) < 6000) return s; } } catch (e) {} return null; }
// what each of them is wearing, so the other one's game can draw it
export function putLook(who, data) { try { if (db) db.doc('looks/' + pre + who).set(data).catch(() => {}); } catch (e) {} }
export async function getLook(who) { try { if (!db) return null; const s = await db.doc('looks/' + pre + who).get(); return s.exists ? s.data() : null; } catch (e) { return null; } }

// ---- live meeting away from the Claude page: the two browsers talk straight to each other (WebRTC, set up by PeerJS) ----
// Each of them gets an id worked out from the sheet address and a name for the pair (given by the sheet once a passcode is accepted), so only the two of them land in the same pair.
let peer = null, conn = null, dialing = null, liveKey = '', liveWho = '', lastIn = null, peerLib = null, onAct = null;
const peerOpts = () => LOCAL && CFG.peerHost ? Object.assign({ debug: 0 }, CFG.peerHost) : { debug: 0 };
function loadPeer() { if (!peerLib) peerLib = new Promise((res, rej) => { if (window.Peer) return res(); const el = document.createElement('script'); el.src = 'peerjs.min.js'; el.onload = () => res(); el.onerror = () => { peerLib = null; rej(new Error('no peer library')); }; document.head.appendChild(el); }); return peerLib; }
async function roomId(who) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('lwc|' + (CFG.shareUrl || '') + '|' + (state.roomKey || house()) + '|' + pre)); return 'lwc-' + [...new Uint8Array(h)].slice(0, 10).map(b => b.toString(16).padStart(2, '0')).join('') + '-' + who; }
// whatever arrives from the other browser is checked before the game sees it
function clean(d) { const num = n => typeof n === 'number' && isFinite(n); if (!d || typeof d !== 'object' || (d.w !== 'bethany' && d.w !== 'tanmay') || d.w === liveWho || typeof d.pl !== 'string' || !/^[a-z]{1,12}$/.test(d.pl) || !num(d.x) || !num(d.z)) return null; return { w: d.w, pl: d.pl, x: Math.max(-100, Math.min(100, d.x)), z: Math.max(-100, Math.min(100, d.z)), t: Date.now(), act: typeof d.act === 'string' && /^[a-z]{1,12}$/.test(d.act) ? d.act : '', n: num(d.n) ? d.n : 0 }; }
function hook(c) { c.on('open', () => { if (conn && conn !== c && conn.open) { try { c.close(); } catch (e) {} return; } conn = c; dialing = null; state.live = true; }); c.on('data', d => { if (d && typeof d === 'object' && d.k) { const m = cleanMsg(d, liveWho); if (m && onMsg) { try { onMsg(m, true); } catch (e) {} } return; } const v = clean(d); if (!v) return; lastIn = v; if (v.act && onAct) { try { onAct(v); } catch (e) {} } }); const gone = () => { if (dialing === c) dialing = null; if (conn === c) { conn = null; lastIn = null; state.live = false; } }; c.on('close', gone); c.on('error', gone); }
export function stopLive() { try { if (conn) conn.close(); } catch (e) {} try { if (peer) peer.destroy(); } catch (e) {} peer = null; conn = null; dialing = null; lastIn = null; liveKey = ''; state.live = false; }
// start (or restart) the link for whoever is playing. She calls and he answers; she keeps trying while he is not there.
export async function goLive(who) { try { if (window.claude || !(CFG.shareUrl || house()) || !window.crypto || !crypto.subtle) return; const id = await roomId(who); if (peer && liveKey === id && !peer.destroyed) return; stopLive(); liveKey = id; liveWho = who; await loadPeer(); if (liveKey !== id) return;
    const other = await roomId(who === 'bethany' ? 'tanmay' : 'bethany'), p = peer = new window.Peer(id, peerOpts());
    p.on('connection', c => hook(c)); p.on('disconnected', () => { setTimeout(() => { try { if (peer === p && !p.destroyed) p.reconnect(); } catch (e) {} }, 1500); }); p.on('error', e => { if (e && e.type === 'unavailable-id') state.liveErr = 'This player is already open in another window.'; });
    const dial = () => { if (peer !== p || p.destroyed) return; if (!conn && p.open && who === 'bethany') { try { if (dialing) dialing.close(); } catch (e) {} try { dialing = p.connect(other, { reliable: true, serialization: 'json' }); hook(dialing); } catch (e) {} } setTimeout(dial, 4000); }; p.on('open', dial); } catch (e) {} }
// something done together, told to the other one. onAction sets what happens when one arrives.
export function sendAct(p) { try { if (conn && conn.open) conn.send(p); } catch (e) {} }
export function onAction(fn) { onAct = fn; }

// ---- real texts between the two of them ----
// Sent straight over the direct link when it is up. Otherwise left in the other one's mailbox, which their game reads when it opens.
let onMsg = null; const FEEL_IDS = ['loved', 'happy', 'laughed', 'okay', 'sad', 'annoyed', 'hurt'], ID_RE = /^[a-z0-9]{6,24}$/;
// a text or a feeling from the other one, checked. self is who is playing here: nothing "from" them is accepted.
export function cleanMsg(d, self) { if (!d || typeof d !== 'object' || typeof d.id !== 'string' || !ID_RE.test(d.id) || (d.w !== 'bethany' && d.w !== 'tanmay') || d.w === self) return null;
  if (d.k === 'msg') { const text = String(d.text == null ? '' : d.text).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200); return text ? { k: 'msg', w: d.w, id: d.id, text, t: typeof d.t === 'number' && isFinite(d.t) ? d.t : Date.now() } : null; }
  if (d.k === 'plan') return ['cafe', 'rest', 'home', 'tanmay'].includes(d.place) && [3, 5, 10].includes(d.mins) ? { k: 'plan', w: d.w, id: d.id, place: d.place, mins: d.mins } : null;
  if (d.k === 'planok' || d.k === 'planno' || d.k === 'plango') return typeof d.ref === 'string' && ID_RE.test(d.ref) ? { k: d.k, w: d.w, id: d.id, ref: d.ref } : null;
  if (d.k === 'feel') return FEEL_IDS.includes(d.feel) && typeof d.ref === 'string' && ID_RE.test(d.ref) ? { k: 'feel', w: d.w, id: d.id, ref: d.ref, feel: d.feel } : null; return null; }
export function onMessage(fn) { onMsg = fn; }
export function sendLive(m) { try { if (conn && conn.open) { conn.send(m); return true; } } catch (e) {} return false; }
// The mailbox is one row, kept under a "weeks" name with the number 9000 so the same Google script accepts it.
const box = who => 'weeks/' + pre + who + '-9000';
export async function mailPut(to, entry) { try { if (!db) return false; const ref = db.doc(box(to)), s = await ref.get(), d = s.exists ? s.data() : null, list = (d && Array.isArray(d.list) ? d.list : []).slice(-11); list.push(entry); await ref.set({ list, at: Date.now() }); return true; } catch (e) { return false; } }
export async function mailGet(me) { try { if (!db) return []; const s = await db.doc(box(me)).get(), d = s.exists ? s.data() : null; return d && Array.isArray(d.list) ? d.list.slice(-12) : []; } catch (e) { return []; } }
