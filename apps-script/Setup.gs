/**
 * STEP 2 — SETUP (run ONCE from the Apps Script editor)
 *
 * 1. Change the phone number and temporary PIN below.
 * 2. Select the function "setup" at the top of the editor and click Run.
 * 3. After the first login the app forces you to change this PIN.
 *    Then you can clear the PIN here (put '') before uploading this file to GitHub.
 */
const FIRST_SUPER_ADMIN = {
  name: 'Super Admin',
  phone: '0770000000',   // <-- your phone number
  pin: ''          // <-- temporary PIN
};

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  Object.keys(HEADERS).forEach(function (name) {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    const h = HEADERS[name];
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold').setBackground('#e8f0fe');
      sh.setFrozenRows(1);
    }
    // keep everything as plain text (stops Sheets changing phones / dates / times)
    sh.getRange(1, 1, sh.getMaxRows(), h.length).setNumberFormat('@');
  });

  // remove the default empty "Sheet1" if it exists
  const def = ss.getSheetByName('Sheet1');
  if (def && ss.getSheets().length > 1 && def.getLastRow() === 0) ss.deleteSheet(def);

  const users = readAll_(SHEETS.USERS);
  if (!users.some(function (u) { return u.Role === ROLES.SUPER; })) {
    if (!FIRST_SUPER_ADMIN.pin) throw new Error('Set FIRST_SUPER_ADMIN.pin before running setup().');
    const salt = newSalt_();
    append_(SHEETS.USERS, {
      UserID: 'U0001',
      Name: FIRST_SUPER_ADMIN.name,
      Phone: FIRST_SUPER_ADMIN.phone,
      Role: ROLES.SUPER,
      ManagedLabs: 'ALL',
      PinHash: hashPin_(FIRST_SUPER_ADMIN.pin, salt),
      Salt: salt,
      MustChangePin: 'TRUE',
      Status: 'ACTIVE',
      FailedAttempts: '0',
      CreatedAt: nowStr_(),
      CreatedBy: 'setup'
    });
    Logger.log('Super Admin created. Phone: ' + FIRST_SUPER_ADMIN.phone);
  } else {
    Logger.log('Super Admin already exists. Sheets checked.');
  }
}

/** Optional: run this from the editor if you get locked out (clears all logins). */
function clearAllSessions() {
  const props = PropertiesService.getScriptProperties();
  Object.keys(props.getProperties()).forEach(function (k) {
    if (k.indexOf('S_') === 0) props.deleteProperty(k);
  });
}
