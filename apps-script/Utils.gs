/**
 * STEP 3 — UTILS (sheet read/write, dates, hashing, distance)
 */
function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function tz_() { return Session.getScriptTimeZone(); }

function sheet_(name) {
  const sh = ss_().getSheetByName(name);
  if (!sh) throw new Error('Sheet "' + name + '" not found. Run setup() first.');
  return sh;
}

function headers_(sh) {
  return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
}

function cellStr_(v) {
  if (v === null || v === undefined) return '';
  if (v instanceof Date) {
    if (v.getFullYear() < 1901) return Utilities.formatDate(v, tz_(), 'HH:mm');
    return Utilities.formatDate(v, tz_(), 'yyyy-MM-dd HH:mm:ss').replace(' 00:00:00', '');
  }
  return String(v);
}

/** Read a whole sheet as objects. Each object has _row (sheet row number). */
function readAll_(name) {
  const sh = sheet_(name);
  const lastRow = sh.getLastRow();
  if (lastRow < 2) return [];
  const values = sh.getRange(1, 1, lastRow, sh.getLastColumn()).getValues();
  const h = values.shift().map(String);
  return values.map(function (r, i) {
    const o = { _row: i + 2 };
    h.forEach(function (k, j) { o[k] = cellStr_(r[j]); });
    return o;
  }).filter(function (o) { return h.some(function (k) { return o[k] !== ''; }); });
}

function append_(name, obj) {
  const sh = sheet_(name);
  const h = headers_(sh);
  const row = sh.getLastRow() + 1;
  if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200);
  const vals = h.map(function (k) { return obj[k] === undefined || obj[k] === null ? '' : String(obj[k]); });
  sh.getRange(row, 1, 1, h.length).setNumberFormat('@').setValues([vals]);
  return row;
}

function updateRow_(name, row, obj) {
  const sh = sheet_(name);
  const h = headers_(sh);
  const rng = sh.getRange(row, 1, 1, h.length);
  const cur = rng.getValues()[0].map(cellStr_);
  const vals = h.map(function (k, j) {
    if (!Object.prototype.hasOwnProperty.call(obj, k)) return cur[j];
    return obj[k] === null || obj[k] === undefined ? '' : String(obj[k]);
  });
  rng.setNumberFormat('@').setValues([vals]);
}

function nextId_(name, idCol, prefix, width) {
  let max = 0;
  readAll_(name).forEach(function (r) {
    const n = parseInt(String(r[idCol]).replace(prefix, ''), 10);
    if (!isNaN(n) && n > max) max = n;
  });
  return prefix + String(max + 1).padStart(width, '0');
}

/* ---------- dates ---------- */
function fmt_(d, pattern) { return Utilities.formatDate(d, tz_(), pattern); }
function nowStr_() { return fmt_(new Date(), 'yyyy-MM-dd HH:mm:ss'); }
function todayStr_() { return fmt_(new Date(), 'yyyy-MM-dd'); }
function yesterdayStr_() { return fmt_(new Date(Date.now() - 864e5), 'yyyy-MM-dd'); }
function parseDT_(s) { return Utilities.parseDate(s, tz_(), 'yyyy-MM-dd HH:mm:ss'); }
function minutesBetween_(a, b) { return Math.max(0, Math.round((parseDT_(b) - parseDT_(a)) / 60000)); }
function isDate_(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }
function isTime_(s) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(s || '')); }

/* ---------- text ---------- */
function clean_(s, max) {
  return String(s === undefined || s === null ? '' : s).trim().replace(/^[=]+/, '').slice(0, max || 200);
}
function splitList_(s) {
  return String(s || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
}
/** Compare phones by the last 9 digits (works for 077..., +9477..., 77...). */
function normPhone_(p) {
  const d = String(p || '').replace(/\D/g, '');
  return d.length > 9 ? d.slice(-9) : d;
}

/* ---------- security ---------- */
function newSalt_() { return Utilities.getUuid(); }
function hex_(bytes) {
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}
function hashPin_(pin, salt) {
  let h = salt + ':' + pin;
  for (let i = 0; i < CONFIG.HASH_ROUNDS; i++) {
    h = hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, h + salt, Utilities.Charset.UTF_8));
  }
  return h;
}
function validatePin_(pin) {
  pin = String(pin || '');
  if (!/^\d+$/.test(pin) || pin.length < CONFIG.PIN_MIN_LENGTH || pin.length > 12) {
    throw new Error('PIN must be ' + CONFIG.PIN_MIN_LENGTH + '-12 digits.');
  }
  return pin;
}

/* ---------- distance (meters) ---------- */
function distanceM_(lat1, lng1, lat2, lng2) {
  const R = 6371000, rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad, dLng = (lng2 - lng1) * rad;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/* ---------- audit ---------- */
function audit_(userId, action, details) {
  append_(SHEETS.AUDIT, { Time: nowStr_(), UserID: userId, Action: action, Details: String(details || '').slice(0, 500) });
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
