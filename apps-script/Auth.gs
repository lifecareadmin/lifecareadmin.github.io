/**
 * STEP 4 — LOGIN, SESSIONS, ROLES & PERMISSIONS
 */

function login_(d) {
  const phone = normPhone_(d.phone);
  const pin = String(d.pin || '');
  if (!phone || !pin) throw new Error('Enter phone number and PIN.');

  const u = readAll_(SHEETS.USERS).find(function (x) { return normPhone_(x.Phone) === phone; });
  if (!u) throw new Error('Wrong phone number or PIN.');
  if (u.Status !== 'ACTIVE') throw new Error('Your account is inactive. Contact your admin.');

  const now = Date.now();
  if (u.LockedUntil && Number(u.LockedUntil) > now) {
    throw new Error('Too many wrong PINs. Try again after ' + fmt_(new Date(Number(u.LockedUntil)), 'HH:mm') + '.');
  }

  if (hashPin_(pin, u.Salt) !== u.PinHash) {
    const f = Number(u.FailedAttempts || 0) + 1;
    const upd = { FailedAttempts: String(f) };
    if (f >= CONFIG.MAX_FAILED_LOGINS) {
      upd.LockedUntil = String(now + CONFIG.LOCK_MINUTES * 60000);
      upd.FailedAttempts = '0';
      audit_(u.UserID, 'LOCKED', 'Too many wrong PINs');
    }
    updateRow_(SHEETS.USERS, u._row, upd);
    throw new Error('Wrong phone number or PIN.');
  }

  const deviceId = clean_(d.deviceId, 80);
  if (u.Role === ROLES.STAFF && u.DeviceID && u.DeviceID !== deviceId) {
    audit_(u.UserID, 'LOGIN_BLOCKED_DEVICE', clean_(d.deviceInfo, 200));
    throw new Error('This account is registered to another phone. Ask your admin to reset your phone.');
  }

  updateRow_(SHEETS.USERS, u._row, { FailedAttempts: '0', LockedUntil: '', LastLogin: nowStr_() });
  const token = createSession_(u.UserID, deviceId);
  audit_(u.UserID, 'LOGIN', clean_(d.deviceInfo, 200));
  return { token: token };
}

function logout_(user, d, token) {
  PropertiesService.getScriptProperties().deleteProperty('S_' + token);
  return true;
}

function changePin_(user, d) {
  if (hashPin_(String(d.oldPin || ''), user.Salt) !== user.PinHash) throw new Error('Current PIN is wrong.');
  const pin = validatePin_(d.newPin);
  if (pin === String(d.oldPin)) throw new Error('New PIN must be different.');
  const salt = newSalt_();
  updateRow_(SHEETS.USERS, user._row, { PinHash: hashPin_(pin, salt), Salt: salt, MustChangePin: 'FALSE' });
  audit_(user.UserID, 'CHANGE_PIN', '');
  return true;
}

function me_(user) {
  return {
    user: publicUser_(user),
    lab: publicLab_(findLab_(user.LabID)),
    permissions: user.Role === ROLES.SUPER ? PERMISSIONS.slice() : splitList_(user.Permissions),
    allPermissions: PERMISSIONS
  };
}

/* ---------- sessions (stored in Script Properties) ---------- */
function createSession_(userId, deviceId) {
  const token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  const exp = Date.now() + CONFIG.SESSION_DAYS * 864e5;
  PropertiesService.getScriptProperties().setProperty('S_' + token, JSON.stringify({ u: userId, d: deviceId, e: exp }));
  cleanupSessions_();
  return token;
}

function cleanupSessions_() {
  const props = PropertiesService.getScriptProperties();
  const all = props.getProperties();
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('S_') !== 0) return;
    try { if (JSON.parse(all[k]).e < Date.now()) props.deleteProperty(k); }
    catch (e) { props.deleteProperty(k); }
  });
}

function killSessions_(userId) {
  const props = PropertiesService.getScriptProperties();
  const all = props.getProperties();
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('S_') !== 0) return;
    try { if (JSON.parse(all[k]).u === userId) props.deleteProperty(k); } catch (e) {}
  });
}

function authUser_(token) {
  if (!token) throw new Error('SESSION_EXPIRED');
  const props = PropertiesService.getScriptProperties();
  const raw = props.getProperty('S_' + token);
  if (!raw) throw new Error('SESSION_EXPIRED');
  const s = JSON.parse(raw);
  if (s.e < Date.now()) { props.deleteProperty('S_' + token); throw new Error('SESSION_EXPIRED'); }
  const u = findUser_(s.u);
  if (!u || u.Status !== 'ACTIVE') throw new Error('SESSION_EXPIRED');
  u._session = s;
  return u;
}

/* ---------- roles & permissions ---------- */
function isSuper_(u) { return u.Role === ROLES.SUPER; }

function hasPerm_(u, perm) {
  if (isSuper_(u)) return true;
  if (u.Role !== ROLES.ADMIN) return false;
  return splitList_(u.Permissions).indexOf(perm) !== -1;
}

function requirePerm_(u, perm) {
  if (!hasPerm_(u, perm)) throw new Error('You do not have permission for this.');
}

function requireSuper_(u) {
  if (!isSuper_(u)) throw new Error('Only the Super Admin can do this.');
}

function canAccessLab_(actor, labId) {
  if (isSuper_(actor)) return true;
  if (actor.Role !== ROLES.ADMIN) return false;
  const labs = splitList_(actor.ManagedLabs);
  return labs.indexOf('ALL') !== -1 || labs.indexOf(labId) !== -1;
}

/** Super Admin: everyone except other super admins. Lab Admin: only STAFF the Super Admin gave them. */
function canAccessUser_(actor, target) {
  if (!target) return false;
  if (isSuper_(actor)) return target.Role !== ROLES.SUPER || target.UserID === actor.UserID;
  if (actor.Role !== ROLES.ADMIN || target.Role !== ROLES.STAFF) return false;
  if (target.LabID && canAccessLab_(actor, target.LabID)) return true;
  return splitList_(actor.ManagedStaff).indexOf(target.UserID) !== -1;
}
