// Runs apps-script/Code.gs against an in-memory stand-in for Google Sheets, then drives the
// game's own Scores client against it. This checks the logic, not Google's real service.
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
function makeEnv() {
  const sheets = {};
  const mk = name => { const rows = []; return { name, rows,
    getRange(r, c, nr, nc) { return { setValues(v) { for (let i = 0; i < nr; i++) { rows[r - 1 + i] = rows[r - 1 + i] || []; for (let j = 0; j < nc; j++) rows[r - 1 + i][c - 1 + j] = v[i][j]; } }, getValues() { const o = []; for (let i = 0; i < nr; i++) { const a = []; for (let j = 0; j < nc; j++) a.push((rows[r - 1 + i] || [])[c - 1 + j]); o.push(a); } return o; } }; },
    getDataRange() { return { getValues: () => rows.map(r => r.slice()) }; }, appendRow(a) { rows.push(a.slice()); }, getLastRow() { return rows.length; }, setFrozenRows() {} }; };
  const ss = { getSheetByName: n => sheets[n] || null, insertSheet: n => (sheets[n] = mk(n)) };
  const ctx = { SpreadsheetApp: { getActiveSpreadsheet: () => ss }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: s => ({ text: s, setMimeType() { return this; } }) } };
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8'), ctx);
  return { sheets, get: p => JSON.parse(ctx.doGet({ parameter: p }).text), post: (p, body) => JSON.parse(ctx.doPost({ parameter: p, postData: { contents: JSON.stringify(body) } }).text) };
}
// --- server on its own ---
let E = makeEnv(), s;
s = E.get({}); assert.deepStrictEqual(s, { ok: true, cats: 1, bethany: 1, day: 3, best: 0, treats: 0, runs: 0 });
s = E.get({ a: 'run', id: 'r1', mode: 'day', result: 'won', day: '3', dist: '750', treats: '81' }); assert.deepStrictEqual(s, { ok: true, cats: 1, bethany: 2, day: 4, best: 750, treats: 81, runs: 1 });
s = E.get({ a: 'run', id: 'r1', mode: 'day', result: 'won', day: '3', dist: '750', treats: '81' }); assert.strictEqual(s.bethany, 2, 'a retried run counts once'); assert.strictEqual(s.runs, 1);
s = E.get({ a: 'run', id: 'r2', mode: 'day', result: 'caught', dist: '310', treats: '20' }); assert.deepStrictEqual(s, { ok: true, cats: 2, bethany: 2, day: 5, best: 750, treats: 101, runs: 2 });
s = E.get({ a: 'run', id: 'r3', mode: 'endless', result: 'caught', dist: '1420', treats: '200' }); assert.deepStrictEqual(s, { ok: true, cats: 2, bethany: 2, day: 5, best: 1420, treats: 301, runs: 3 });
s = E.get({ a: 'seed', cats: 9, bethany: 9, day: 30, best: 5, treats: 5, runs: 20 }); assert.strictEqual(s.cats, 2, 'seed is ignored once runs exist');
s = E.get({ a: 'run', mode: 'day' }); assert.strictEqual(s.ok, false); s = E.get({ a: 'nope' }); assert.strictEqual(s.ok, false);
s = E.post({}, { a: 'run', id: 'r4', mode: 'day', result: 'won', dist: 'abc', treats: -5 }); assert.deepStrictEqual(s, { ok: true, cats: 2, bethany: 3, day: 6, best: 1420, treats: 301, runs: 4 });
E.sheets.Season.rows[1][1] = 7;                    // someone fixes the score by hand in the sheet
s = E.get({ a: 'state' }); assert.strictEqual(s.cats, 7);
assert.strictEqual(E.sheets.Runs.rows.length, 5); assert.strictEqual(E.sheets.Runs.rows[2][4], 4, 'the day is logged from the sheet');
E = makeEnv(); s = E.get({ a: 'seed', cats: 2, bethany: 3, day: 6, best: 900, treats: 140, runs: 3 }); assert.deepStrictEqual(s, { ok: true, cats: 2, bethany: 3, day: 6, best: 900, treats: 140, runs: 3 });
console.log('server logic ok');
module.exports = { makeEnv };
