// Shared memory and live presence, when the page is opened where they exist (a shared claude.ai page, both signed in).
// Everything here is optional: with no connection every call does nothing and the game plays on one computer.
let db = null, room = null, peers = [];
export const state = { db: false, room: false };
// Away from the Claude page (on GitHub) the same things go through the game's own Google sheet, if config.js names one.
const CFG = (typeof window !== 'undefined' && window.LWC_CONFIG) || {}, LOCAL = typeof location !== 'undefined' && location.hostname === '127.0.0.1';
const API = typeof CFG.shareUrl === 'string' && (/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(CFG.shareUrl) || (LOCAL && /^http:\/\/127\.0\.0\.1:\d+\/exec$/.test(CFG.shareUrl))) ? CFG.shareUrl : '';
const house = () => { try { return localStorage.getItem('room.house') || ''; } catch (e) { return ''; } };
async function call(p) { const q = Object.keys(p).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(p[k])).join('&'); const r = q.length < 1600 ? await fetch(API + '?' + q + '&_=' + Date.now(), { method: 'GET', redirect: 'follow', cache: 'no-store' }) : await fetch(API, { method: 'POST', redirect: 'follow', body: JSON.stringify(p) }); return r.json(); }
const sheetDb = { doc: path => ({ get: async () => { const r = await call({ a: 'get', k: path }); return { exists: !!(r && r.ok && r.v && typeof r.v === 'object'), data: () => r.v }; }, set: async data => { const r = await call({ a: 'set', k: path, v: JSON.stringify(data), code: house() }); if (r && r.ok === false && /code/.test(String(r.error))) state.denied = true; } }) };
// the word that lets this computer write to the sheet. It is kept on this computer only.
export function setHouse(c) { try { localStorage.setItem('room.house', String(c || '').trim().slice(0, 60)); } catch (e) {} state.denied = false; }
export async function check() { if (state.kind !== 'sheet') return { kind: state.db ? 'claude' : 'none' }; try { const r = await call({ a: 'ping', code: house() }); return { kind: 'sheet', ok: !!(r && r.ok), locked: !!(r && r.locked), write: !!(r && r.write) }; } catch (e) { return { kind: 'sheet', ok: false }; } }
export function init() { try { if (!window.claude || !window.claude.use) { if (API) { db = sheetDb; state.db = true; state.kind = 'sheet'; } return; } window.claude.use('db').then(d => { db = d; state.db = !!d; }).catch(() => {});
    window.claude.use('room').then(r => { room = r; state.room = !!r; if (r) r.onPeers(c => { peers = c.peers || []; }, () => { state.room = false; }); }).catch(() => {}); } catch (e) {} }
// one finished day of one player, for the other player's game to read
// save 1 uses the plain names; saves 2 and 3 keep their own days, so a practice game never overwrites the real one
let pre = ''; export function setSlot(n) { pre = n > 1 ? 's' + n + '-' : ''; }
export function putDay(who, day, data) { try { if (db) db.doc('days/' + pre + who + '-' + day).set(data).catch(() => {}); } catch (e) {} }
export async function getDay(who, day) { try { if (!db) return null; const s = await db.doc('days/' + pre + who + '-' + day).get(); return s.exists ? s.data() : null; } catch (e) { return null; } }
export function putWeek(who, n, data) { try { if (db) db.doc('weeks/' + pre + who + '-' + n).set(data).catch(() => {}); } catch (e) {} }
// where I am right now, for whoever else has the page open
export function here(p) { try { if (room) room.presence(p).catch(() => {}); } catch (e) {} }
// the other player, if they are on the page right now
export function other(who) { try { for (const p of peers) { if (p.isMe || p.kind !== 'viewer') continue; const s = p.presence || {}; if (s.w === who && typeof s.x === 'number' && typeof s.z === 'number' && typeof s.pl === 'string' && Date.now() - (s.t || 0) < 6000) return s; } } catch (e) {} return null; }
// what each of them is wearing, so the other one's game can draw it
export function putLook(who, data) { try { if (db) db.doc('looks/' + pre + who).set(data).catch(() => {}); } catch (e) {} }
export async function getLook(who) { try { if (!db) return null; const s = await db.doc('looks/' + pre + who).get(); return s.exists ? s.data() : null; } catch (e) { return null; } }
