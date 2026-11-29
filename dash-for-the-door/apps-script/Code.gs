/**
 * Dash for the Door - scoreboard for Bethany's Cat Army.
 *
 * Lives inside a Google Sheet (Extensions > Apps Script) and keeps two tabs:
 *   Season  the running score: cats, bethany, day, best, treats, runs
 *   Runs    one row per finished run
 * Both tabs are created the first time the game calls in. You can edit the
 * numbers on the Season tab by hand at any time; the game picks them up.
 *
 * Deploy > New deployment > Web app > Execute as: Me, Who has access: Anyone.
 * Paste the web app address (it ends in /exec) into config.js as scoreUrl.
 */

// Where the season stands before the first run: the episodes left it at Cats 1, Bethany 1,
// and Monday and Tuesday are done, so the game starts on day 3.
var START = { cats: 1, bethany: 1, day: 3, best: 0, treats: 0, runs: 0 };
var KEYS = ['cats', 'bethany', 'day', 'best', 'treats', 'runs'];

function doGet(e) { return handle_((e && e.parameter) || {}); }

function doPost(e) {
  var p = (e && e.parameter) || {};
  try { if (e && e.postData && e.postData.contents) { var b = JSON.parse(e.postData.contents); for (var k in b) p[k] = b[k]; } } catch (err) {}
  return handle_(p);
}

function handle_(p) {
  var lock = LockService.getScriptLock(), out;
  try {
    lock.waitLock(15000);                       // one request at a time, so two devices cannot overwrite each other
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var season = seasonSheet_(ss), state = readState_(season), a = String(p.a || 'state');
    if (a === 'run') state = addRun_(ss, season, state, p);
    else if (a === 'seed') state = seed_(season, state, p);
    else if (a !== 'state') throw new Error('unknown action');
    out = { ok: true };
    for (var i = 0; i < KEYS.length; i++) out[KEYS[i]] = state[KEYS[i]];
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  } finally {
    try { lock.releaseLock(); } catch (err2) {}
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

// ---- Season tab ----
function seasonSheet_(ss) {
  var sh = ss.getSheetByName('Season');
  if (!sh) {
    sh = ss.insertSheet('Season');
    var rows = [['key', 'value']];
    for (var i = 0; i < KEYS.length; i++) rows.push([KEYS[i], START[KEYS[i]]]);
    sh.getRange(1, 1, rows.length, 2).setValues(rows);
    sh.setFrozenRows(1);
  }
  return sh;
}

function readState_(sh) {
  var vals = sh.getDataRange().getValues(), state = {}, i;
  for (i = 0; i < KEYS.length; i++) state[KEYS[i]] = START[KEYS[i]];
  for (i = 1; i < vals.length; i++) {
    var k = String(vals[i][0]).trim().toLowerCase(), v = Number(vals[i][1]);
    if (KEYS.indexOf(k) >= 0 && isFinite(v)) state[k] = Math.max(0, Math.floor(v));
  }
  return state;
}

function writeState_(sh, state) {
  var rows = [];
  for (var i = 0; i < KEYS.length; i++) rows.push([KEYS[i], state[KEYS[i]]]);
  sh.getRange(2, 1, rows.length, 2).setValues(rows);
}

// ---- actions ----
function num_(v, lo, hi) { v = Math.floor(Number(v)); if (!isFinite(v)) v = lo; return Math.min(hi, Math.max(lo, v)); }

// A finished run. Sending the same run twice (a retry after a dropped connection) counts once.
function addRun_(ss, season, state, p) {
  var id = String(p.id || '').slice(0, 40);
  if (!id) throw new Error('missing id');
  var mode = p.mode === 'endless' ? 'endless' : 'day', result = p.result === 'won' ? 'won' : 'caught';
  var dist = num_(p.dist, 0, 1000000), treats = num_(p.treats, 0, 100000);
  var runs = ss.getSheetByName('Runs');
  if (!runs) {
    runs = ss.insertSheet('Runs');
    runs.getRange(1, 1, 1, 7).setValues([['id', 'when', 'mode', 'result', 'day', 'distance (m)', 'treats']]);
    runs.setFrozenRows(1);
  }
  var last = runs.getLastRow();
  if (last > 1) {
    var from = Math.max(2, last - 499), ids = runs.getRange(from, 1, last - from + 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) if (String(ids[i][0]) === id) return state;      // already counted
  }
  runs.appendRow([id, new Date(), mode, result, mode === 'day' ? state.day : '', dist, treats]);
  state.runs += 1;
  state.treats += treats;
  if (dist > state.best) state.best = dist;
  if (mode === 'day') {
    if (result === 'won') state.bethany += 1; else state.cats += 1;
    state.day += 1;
  }
  writeState_(season, state);
  return state;
}

// Runs played before the sheet was connected. Only accepted while the sheet is still untouched.
function seed_(season, state, p) {
  if (state.runs > 0) return state;
  state.cats = num_(p.cats, START.cats, 100000);
  state.bethany = num_(p.bethany, START.bethany, 100000);
  state.day = num_(p.day, START.day, 100000);
  state.best = num_(p.best, 0, 1000000);
  state.treats = num_(p.treats, 0, 100000000);
  state.runs = num_(p.runs, 0, 1000000);
  writeState_(season, state);
  return state;
}
