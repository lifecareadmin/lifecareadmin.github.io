/**
 * STEP 6 — USERS: staff (by Super Admin or Lab Admin) and admins (by Super Admin only)
 */
function findUser_(userId) {
  return readAll_(SHEETS.USERS).find(function (u) { return u.UserID === userId; }) || null;
}

function publicUser_(u) {
  return {
    UserID: u.UserID, Name: u.Name, Phone: u.Phone, Role: u.Role, LabID: u.LabID,
    ManagedLabs: u.ManagedLabs, ManagedStaff: u.ManagedStaff, Permissions: u.Permissions,
    Status: u.Status, MustChangePin: u.MustChangePin, hasDevice: !!u.DeviceID,
    DeviceInfo: u.DeviceInfo, LastLogin: u.LastLogin
  };
}

/** d.role = 'STAFF' or 'ADMIN' */
function listUsers_(actor, d) {
  const role = d.role === ROLES.ADMIN ? ROLES.ADMIN : ROLES.STAFF;
  if (role === ROLES.ADMIN) requireSuper_(actor);
  if (!isSuper_(actor) && actor.Role !== ROLES.ADMIN) throw new Error('You do not have permission for this.');
  return readAll_(SHEETS.USERS)
    .filter(function (u) { return u.Role === role && canAccessUser_(actor, u); })
    .map(publicUser_)
    .sort(function (a, b) { return a.Name.localeCompare(b.Name); });
}

function checkPhoneFree_(users, phone, exceptId) {
  const dup = users.find(function (u) { return normPhone_(u.Phone) === normPhone_(phone) && u.UserID !== exceptId; });
  if (dup) throw new Error('This phone number is already used by ' + dup.Name + '.');
}

function pinFields_(pin) {
  const salt = newSalt_();
  return { PinHash: hashPin_(validatePin_(pin), salt), Salt: salt, MustChangePin: 'TRUE', FailedAttempts: '0', LockedUntil: '' };
}

/* ---------- staff ---------- */
function saveStaff_(actor, d) {
  if (!isSuper_(actor)) requirePerm_(actor, 'staff_manage');
  const name = clean_(d.Name, 80), phone = clean_(d.Phone, 20), labId = clean_(d.LabID, 20);
  const status = d.Status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE';
  if (!name) throw new Error('Enter the staff name.');
  if (normPhone_(phone).length < 9) throw new Error('Enter a valid phone number.');
  if (!findLab_(labId)) throw new Error('Select a lab.');
  const users = readAll_(SHEETS.USERS);
  const old = d.UserID ? users.find(function (u) { return u.UserID === d.UserID; }) : null;
  const sameLab = old && old.LabID === labId && canAccessUser_(actor, old);
  if (!sameLab && !canAccessLab_(actor, labId)) throw new Error('You cannot put staff in this lab.');

  checkPhoneFree_(users, phone, d.UserID);
  const fields = { Name: name, Phone: phone, LabID: labId, Status: status };

  if (d.UserID) {
    const t = users.find(function (u) { return u.UserID === d.UserID; });
    if (!t || t.Role !== ROLES.STAFF || !canAccessUser_(actor, t)) throw new Error('You cannot edit this staff member.');
    if (d.pin) Object.assign(fields, pinFields_(d.pin));
    updateRow_(SHEETS.USERS, t._row, fields);
    if (status === 'INACTIVE' || d.pin) killSessions_(t.UserID);
    audit_(actor.UserID, 'STAFF_UPDATE', t.UserID + (d.pin ? ' (PIN reset)' : ''));
    return publicUser_(Object.assign({}, t, fields));
  }

  if (!d.pin) throw new Error('Set a starting PIN for the new staff member.');
  Object.assign(fields, pinFields_(d.pin), {
    UserID: nextId_(SHEETS.USERS, 'UserID', 'U', 4), Role: ROLES.STAFF,
    CreatedAt: nowStr_(), CreatedBy: actor.UserID
  });
  append_(SHEETS.USERS, fields);
  audit_(actor.UserID, 'STAFF_CREATE', fields.UserID + ' ' + name);
  return publicUser_(fields);
}

/* ---------- lab admins (Super Admin only) ---------- */
function saveAdmin_(actor, d) {
  requireSuper_(actor);
  const name = clean_(d.Name, 80), phone = clean_(d.Phone, 20), labId = clean_(d.LabID, 20);
  const status = d.Status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE';
  if (!name) throw new Error('Enter the admin name.');
  if (normPhone_(phone).length < 9) throw new Error('Enter a valid phone number.');
  if (labId && !findLab_(labId)) throw new Error('Lab not found.');

  const labIds = readAll_(SHEETS.LABS).map(function (l) { return l.LabID; });
  let managedLabs = (Array.isArray(d.ManagedLabs) ? d.ManagedLabs : splitList_(d.ManagedLabs));
  managedLabs = managedLabs.indexOf('ALL') !== -1 ? ['ALL'] : managedLabs.filter(function (x) { return labIds.indexOf(x) !== -1; });

  const users = readAll_(SHEETS.USERS);
  const staffIds = users.filter(function (u) { return u.Role === ROLES.STAFF; }).map(function (u) { return u.UserID; });
  const managedStaff = (Array.isArray(d.ManagedStaff) ? d.ManagedStaff : splitList_(d.ManagedStaff))
    .filter(function (x) { return staffIds.indexOf(x) !== -1; });
  const perms = (Array.isArray(d.Permissions) ? d.Permissions : splitList_(d.Permissions))
    .filter(function (p) { return PERMISSIONS.indexOf(p) !== -1; });

  checkPhoneFree_(users, phone, d.UserID);
  const fields = {
    Name: name, Phone: phone, LabID: labId, Status: status,
    ManagedLabs: managedLabs.join(','), ManagedStaff: managedStaff.join(','), Permissions: perms.join(',')
  };

  if (d.UserID) {
    const t = users.find(function (u) { return u.UserID === d.UserID; });
    if (!t || t.Role !== ROLES.ADMIN) throw new Error('Admin not found.');
    if (d.pin) Object.assign(fields, pinFields_(d.pin));
    updateRow_(SHEETS.USERS, t._row, fields);
    if (status === 'INACTIVE' || d.pin) killSessions_(t.UserID);
    audit_(actor.UserID, 'ADMIN_UPDATE', t.UserID + ' ' + JSON.stringify(fields));
    return publicUser_(Object.assign({}, t, fields));
  }

  if (!d.pin) throw new Error('Set a starting PIN for the new admin.');
  Object.assign(fields, pinFields_(d.pin), {
    UserID: nextId_(SHEETS.USERS, 'UserID', 'U', 4), Role: ROLES.ADMIN,
    CreatedAt: nowStr_(), CreatedBy: actor.UserID
  });
  append_(SHEETS.USERS, fields);
  audit_(actor.UserID, 'ADMIN_CREATE', fields.UserID + ' ' + name);
  return publicUser_(fields);
}

/** Staff got a new phone (or cleared the browser): unlink the old phone. */
function resetDevice_(actor, d) {
  const t = findUser_(d.UserID);
  if (!t || !canAccessUser_(actor, t)) throw new Error('You cannot manage this user.');
  if (!isSuper_(actor)) requirePerm_(actor, 'staff_manage');
  updateRow_(SHEETS.USERS, t._row, { DeviceID: '', DeviceInfo: '' });
  killSessions_(t.UserID);
  audit_(actor.UserID, 'DEVICE_RESET', t.UserID);
  return true;
}
