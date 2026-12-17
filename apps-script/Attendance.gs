/**
 * STEP 7 — ATTENDANCE (check-in / check-out with GPS + phone check)
 */

function publicAtt_(r) {
  if (!r) return null;
  return {
    AttID: r.AttID, Date: r.Date, UserID: r.UserID, Name: r.Name, LabID: r.LabID,
    CheckIn: r.CheckIn, CheckOut: r.CheckOut, Status: r.Status, WorkedMinutes: r.WorkedMinutes,
    CheckInDistance: r.CheckInDistance, CheckOutDistance: r.CheckOutDistance, Note: r.Note
  };
}

/** Today's record, or yesterday's if still open (night shift). */
function currentRecord_(userId, all) {
  const today = todayStr_(), yday = yesterdayStr_();
  const mine = (all || readAll_(SHEETS.ATT)).filter(function (r) { return r.UserID === userId; });
  const t = mine.find(function (r) { return r.Date === today; });
  if (t) return t;
  return mine.find(function (r) { return r.Date === yday && r.CheckIn && !r.CheckOut; }) || null;
}

function isLateTime_(lab, hhmm) {
  if (!lab || !isTime_(lab.StartTime)) return false;
  const s = lab.StartTime.split(':').map(Number);
  const t = String(hhmm).split(':').map(Number);
  return t[0] * 60 + t[1] > s[0] * 60 + s[1] + Number(lab.GraceMinutes || 0);
}

function attToday_(user, d) {
  const all = readAll_(SHEETS.ATT);
  return {
    date: todayStr_(),
    serverTime: nowStr_(),
    record: publicAtt_(currentRecord_(user.UserID, all)),
    lab: publicLab_(findLab_(user.LabID)),
    history: historyFrom_(all, user.UserID, todayStr_().slice(0, 7))
  };
}

function historyFrom_(all, userId, month) {
  return all.filter(function (r) { return r.UserID === userId && r.Date.indexOf(month) === 0; })
    .sort(function (a, b) { return b.Date.localeCompare(a.Date); })
    .map(publicAtt_);
}

function myHistory_(user, d) {
  const month = /^\d{4}-\d{2}$/.test(String(d.month || '')) ? d.month : todayStr_().slice(0, 7);
  return historyFrom_(readAll_(SHEETS.ATT), user.UserID, month);
}

/** Checks phone + GPS. Throws a clear message if anything is wrong. */
function verifyPresence_(user, d) {
  const lab = findLab_(user.LabID);
  if (!lab || lab.Status !== 'ACTIVE') throw new Error('Your lab is not set up. Contact your admin.');

  const deviceId = clean_(d.deviceId, 80);
  if (!deviceId) throw new Error('Phone not identified. Reload the page and try again.');
  if (user._session.d !== deviceId) throw new Error('Phone changed since login. Please log out and log in again.');
  if (user.DeviceID && user.DeviceID !== deviceId) {
    throw new Error('This account is registered to another phone. Ask your admin to reset your phone.');
  }

  const lat = Number(d.lat), lng = Number(d.lng), acc = Number(d.accuracy);
  if (!isFinite(lat) || !isFinite(lng)) throw new Error('Location not received. Turn on GPS and allow location.');
  if (isFinite(acc) && acc > CONFIG.MAX_GPS_ACCURACY_M) {
    throw new Error('GPS signal is weak (' + Math.round(acc) + ' m). Go near a window or outside and try again.');
  }
  const dist = distanceM_(lat, lng, Number(lab.Latitude), Number(lab.Longitude));
  const radius = Number(lab.RadiusMeters || 100);
  if (dist > radius) {
    throw new Error('You are ' + Math.round(dist) + ' m from ' + lab.Name + '. You must be within ' + radius + ' m.');
  }
  return { lab: lab, lat: lat, lng: lng, acc: isFinite(acc) ? Math.round(acc) : '', dist: Math.round(dist), deviceId: deviceId };
}

function bindDeviceIfNeeded_(user, v, d) {
  if (user.DeviceID) return;
  updateRow_(SHEETS.USERS, user._row, { DeviceID: v.deviceId, DeviceInfo: clean_(d.deviceInfo, 200) });
  audit_(user.UserID, 'DEVICE_BOUND', clean_(d.deviceInfo, 200));
}

function checkIn_(user, d) {
  const v = verifyPresence_(user, d);
  const all = readAll_(SHEETS.ATT);
  const today = todayStr_();
  if (all.some(function (r) { return r.UserID === user.UserID && r.Date === today; })) {
    throw new Error('You have already checked in today.');
  }
  bindDeviceIfNeeded_(user, v, d);
  const now = nowStr_();
  append_(SHEETS.ATT, {
    AttID: 'A' + Date.now(), Date: today, UserID: user.UserID, Name: user.Name, LabID: user.LabID,
    CheckIn: now, CheckInLat: v.lat.toFixed(6), CheckInLng: v.lng.toFixed(6),
    CheckInAccuracy: v.acc, CheckInDistance: v.dist, DeviceID: v.deviceId,
    Status: isLateTime_(v.lab, now.slice(11, 16)) ? 'LATE' : 'PRESENT'
  });
  audit_(user.UserID, 'CHECK_IN', v.dist + ' m');
  return attToday_(user, {});
}

function checkOut_(user, d) {
  const v = verifyPresence_(user, d);
  const rec = currentRecord_(user.UserID);
  if (!rec) throw new Error('You have not checked in yet.');
  if (rec.CheckOut) throw new Error('You have already checked out.');
  bindDeviceIfNeeded_(user, v, d);
  const now = nowStr_();
  updateRow_(SHEETS.ATT, rec._row, {
    CheckOut: now, CheckOutLat: v.lat.toFixed(6), CheckOutLng: v.lng.toFixed(6),
    CheckOutAccuracy: v.acc, CheckOutDistance: v.dist,
    WorkedMinutes: minutesBetween_(rec.CheckIn, now)
  });
  audit_(user.UserID, 'CHECK_OUT', v.dist + ' m');
  return attToday_(user, {});
}

/* ---------- admin views ---------- */
function attendanceReport_(actor, d) {
  if (!isSuper_(actor)) requirePerm_(actor, 'attendance_view');
  const date = isDate_(d.Date) ? d.Date : todayStr_();
  const labId = clean_(d.LabID, 20);
  const labs = {};
  readAll_(SHEETS.LABS).forEach(function (l) { labs[l.LabID] = l.Name; });

  const users = readAll_(SHEETS.USERS).filter(function (u) {
    return u.Role !== ROLES.SUPER && u.Status === 'ACTIVE' && canAccessUser_(actor, u) && (!labId || u.LabID === labId);
  });
  const recs = readAll_(SHEETS.ATT).filter(function (r) { return r.Date === date; });
  const summary = { total: users.length, PRESENT: 0, LATE: 0, ABSENT: 0 };

  const rows = users.map(function (u) {
    const r = recs.find(function (x) { return x.UserID === u.UserID; });
    const status = r ? r.Status : 'ABSENT';
    summary[status] = (summary[status] || 0) + 1;
    return {
      UserID: u.UserID, Name: u.Name, Role: u.Role, LabID: u.LabID, LabName: labs[u.LabID] || '',
      Status: status, CheckIn: r ? r.CheckIn : '', CheckOut: r ? r.CheckOut : '',
      WorkedMinutes: r ? r.WorkedMinutes : '', Distance: r ? r.CheckInDistance : '', Note: r ? r.Note : ''
    };
  }).sort(function (a, b) { return a.Name.localeCompare(b.Name); });

  return { date: date, rows: rows, summary: summary };
}

/** Admin corrects a record (e.g. staff forgot to check out). Reason is required. */
function adjustAttendance_(actor, d) {
  if (!isSuper_(actor)) requirePerm_(actor, 'attendance_edit');
  const t = findUser_(d.UserID);
  if (!t || !canAccessUser_(actor, t)) throw new Error('You cannot manage this user.');
  const date = String(d.Date || ''), ci = String(d.CheckIn || ''), co = String(d.CheckOut || '');
  if (!isDate_(date)) throw new Error('Invalid date.');
  if (!isTime_(ci)) throw new Error('Enter check-in time (HH:MM).');
  if (co && !isTime_(co)) throw new Error('Check-out time must be HH:MM.');
  const note = clean_(d.Note, 200);
  if (!note) throw new Error('Enter a reason for the change.');

  const ciFull = date + ' ' + ci + ':00';
  let coFull = '';
  if (co) {
    const coDate = co < ci ? fmt_(new Date(parseDT_(date + ' 12:00:00').getTime() + 864e5), 'yyyy-MM-dd') : date;
    coFull = coDate + ' ' + co + ':00';
  }
  const fields = {
    CheckIn: ciFull, CheckOut: coFull,
    Status: isLateTime_(findLab_(t.LabID), ci) ? 'LATE' : 'PRESENT',
    WorkedMinutes: coFull ? minutesBetween_(ciFull, coFull) : '',
    Note: 'Edited by ' + actor.Name + ': ' + note, EditedBy: actor.UserID, EditedAt: nowStr_()
  };
  const existing = readAll_(SHEETS.ATT).find(function (r) { return r.UserID === t.UserID && r.Date === date; });
  if (existing) {
    updateRow_(SHEETS.ATT, existing._row, fields);
  } else {
    append_(SHEETS.ATT, Object.assign({
      AttID: 'A' + Date.now(), Date: date, UserID: t.UserID, Name: t.Name, LabID: t.LabID
    }, fields));
  }
  audit_(actor.UserID, 'ATT_ADJUST', t.UserID + ' ' + date + ' ' + ci + '-' + co + ' ' + note);
  return true;
}
