/**
 * STEP 8 — API (the web app URL calls these)
 * The GitHub Pages site sends: POST { action, token, data }
 */
function doGet() {
  return json_({ ok: true, app: CONFIG.APP_NAME, time: nowStr_() });
}

function routes_() {
  return {
    'me': me_,
    'logout': logout_,
    'changePin': changePin_,
    'att.today': attToday_,
    'att.checkIn': checkIn_,
    'att.checkOut': checkOut_,
    'att.myHistory': myHistory_,
    'att.report': attendanceReport_,
    'att.adjust': adjustAttendance_,
    'user.list': listUsers_,
    'staff.save': saveStaff_,
    'admin.save': saveAdmin_,
    'user.resetDevice': resetDevice_,
    'lab.list': listLabs_,
    'lab.save': saveLab_
  };
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return json_({ ok: false, error: 'Server is busy. Please try again.' });
  try {
    const req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = String(req.action || '');
    const data = req.data || {};
    if (action === 'login') return json_({ ok: true, data: login_(data) });

    const user = authUser_(req.token);
    const fn = routes_()[action];
    if (!fn) throw new Error('Unknown action: ' + action);
    if (user.MustChangePin === 'TRUE' && ['me', 'changePin', 'logout'].indexOf(action) === -1) {
      throw new Error('Please change your PIN first.');
    }
    return json_({ ok: true, data: fn(user, data, req.token) });
  } catch (err) {
    return json_({ ok: false, error: err && err.message ? err.message : String(err) });
  } finally {
    lock.releaseLock();
  }
}
