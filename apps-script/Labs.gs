/**
 * STEP 5 — LABS (locations). Only the Super Admin can add / edit labs.
 */
function findLab_(labId) {
  if (!labId) return null;
  return readAll_(SHEETS.LABS).find(function (l) { return l.LabID === labId; }) || null;
}

function publicLab_(l) {
  if (!l) return null;
  return {
    LabID: l.LabID, Name: l.Name, Latitude: l.Latitude, Longitude: l.Longitude,
    RadiusMeters: l.RadiusMeters, StartTime: l.StartTime, EndTime: l.EndTime,
    GraceMinutes: l.GraceMinutes, Status: l.Status
  };
}

function listLabs_(actor) {
  return readAll_(SHEETS.LABS)
    .filter(function (l) {
      if (isSuper_(actor)) return true;
      if (actor.Role === ROLES.ADMIN) return canAccessLab_(actor, l.LabID) || l.LabID === actor.LabID;
      return l.LabID === actor.LabID;
    })
    .map(publicLab_);
}

function saveLab_(actor, d) {
  requireSuper_(actor);
  const name = clean_(d.Name, 80);
  const lat = Number(d.Latitude), lng = Number(d.Longitude);
  const radius = Math.round(Number(d.RadiusMeters || 100));
  if (!name) throw new Error('Enter the lab name.');
  if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) {
    throw new Error('Enter a valid latitude and longitude (use "Use my current location" at the lab).');
  }
  if (!(radius >= 20 && radius <= 5000)) throw new Error('Radius must be 20 - 5000 meters.');
  const start = clean_(d.StartTime, 5), end = clean_(d.EndTime, 5);
  if (start && !isTime_(start)) throw new Error('Start time must be HH:MM (e.g. 08:00).');
  if (end && !isTime_(end)) throw new Error('End time must be HH:MM (e.g. 17:00).');
  const grace = Math.max(0, Math.round(Number(d.GraceMinutes || 0)));

  const fields = {
    Name: name, Latitude: lat.toFixed(6), Longitude: lng.toFixed(6), RadiusMeters: radius,
    StartTime: start, EndTime: end, GraceMinutes: grace,
    Status: d.Status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE'
  };

  if (d.LabID) {
    const lab = findLab_(d.LabID);
    if (!lab) throw new Error('Lab not found.');
    updateRow_(SHEETS.LABS, lab._row, fields);
    audit_(actor.UserID, 'LAB_UPDATE', d.LabID + ' ' + JSON.stringify(fields));
    return publicLab_(Object.assign({}, lab, fields));
  }
  fields.LabID = nextId_(SHEETS.LABS, 'LabID', 'L', 3);
  fields.CreatedAt = nowStr_();
  append_(SHEETS.LABS, fields);
  audit_(actor.UserID, 'LAB_CREATE', fields.LabID + ' ' + name);
  return publicLab_(fields);
}
