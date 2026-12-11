/**
 * Life with the Cats - the shared notebook between Bethany's computer and Tanmay's.
 *
 * It lives inside its own Google Sheet (Extensions > Apps Script). Do not put it in
 * the Dash for the Door sheet: the two games keep separate sheets and separate scripts.
 * It keeps one tab, "Shared", with one row per thing the two games tell each other:
 *   days/bethany-3    the day code for one finished day
 *   weeks/tanmay-1    one week report
 *   looks/bethany     what she is wearing
 * The tab is created the first time the game calls in.
 *
 * Deploy > New deployment > Web app > Execute as: Me, Who has access: Anyone.
 * Paste the web app address (it ends in /exec) into config.js as shareUrl.
 *
 * Optional lock: Project Settings > Script properties > add HOUSE_CODE with a word
 * only the two of you know. With it set, a computer can only write after that word
 * has been typed once on the game's main menu. Never put the word in the GitHub files.
 */

var KEY_RE = /^(days|weeks|looks)\/(s[23]-)?(bethany|tanmay)(-\d{1,4})?$/;
var MAX = 6000;      // longest value accepted, in characters

function doGet(e) { return handle_((e && e.parameter) || {}); }

function doPost(e) {
  var p = (e && e.parameter) || {};
  try { if (e && e.postData && e.postData.contents) { var b = JSON.parse(e.postData.contents); for (var k in b) p[k] = b[k]; } } catch (err) {}
  return handle_(p);
}

function handle_(p) {
  var out, a = String(p.a || 'ping');
  try {
    var house = PropertiesService.getScriptProperties().getProperty('HOUSE_CODE') || '';
    var canWrite = !house || String(p.code || '') === house;
    if (a === 'ping') out = { ok: true, locked: !!house, write: canWrite };
    else {
      var k = String(p.k || '');
      if (!KEY_RE.test(k)) throw new Error('bad key');
      if (a === 'get') out = { ok: true, v: read_(k) };
      else if (a === 'set') {
        if (!canWrite) throw new Error('wrong code');
        var v = String(p.v || '');
        if (v.length > MAX) throw new Error('too long');
        var obj = JSON.parse(v);
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new Error('bad value');
        write_(k, JSON.stringify(obj));       // always starts with "{", so a sheet never reads it as a formula
        out = { ok: true };
      } else throw new Error('unknown action');
    }
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName('Shared');
  if (!sh) { sh = ss.insertSheet('Shared'); sh.getRange(1, 1, 1, 3).setValues([['key', 'value', 'updated']]); sh.setFrozenRows(1); }
  return sh;
}

function find_(sh, k) {
  var n = sh.getLastRow();
  if (n < 2) return 0;
  var keys = sh.getRange(2, 1, n - 1, 1).getValues();
  for (var i = 0; i < keys.length; i++) if (String(keys[i][0]) === k) return i + 2;
  return 0;
}

function read_(k) {
  var sh = sheet_(), r = find_(sh, k);
  if (!r) return null;
  try { return JSON.parse(String(sh.getRange(r, 2).getValue())); } catch (err) { return null; }
}

function write_(k, v) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);                       // one write at a time, so two computers cannot overwrite each other
  try { var sh = sheet_(), r = find_(sh, k) || sh.getLastRow() + 1; sh.getRange(r, 1, 1, 3).setValues([[k, v, new Date()]]); }
  finally { try { lock.releaseLock(); } catch (err2) {} }
}
