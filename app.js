// STEP 10 — The app screens. Menu: Home · Attendance · Profile · Payroll · Admin · Sales · Expenses · Inventory

const S = { user: null, lab: null, perms: [], features: [], labs: [], group: '', sub: '', clockTimer: null };
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isSuper = () => S.user && S.user.Role === 'SUPER_ADMIN';
const can = p => isSuper() || S.perms.includes(p);
const canAny = list => !list.length || list.some(can);
const roleName = r => ({ SUPER_ADMIN: 'Super Admin', ADMIN: 'Lab Admin', STAFF: 'Staff' }[r] || r);
const timeOf = dt => (dt ? String(dt).slice(11, 16) : '—');
const hrs = m => (m === '' || m == null ? '—' : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`);
const labName = id => (S.labs.find(l => l.LabID === id) || {}).Name || id || '—';
const pad = n => String(n).padStart(2, '0');
const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

function show(id) { ['loginView', 'pinView', 'appView'].forEach(v => ($('#' + v).hidden = v !== id)); }
function msg(el, text, type = 'err') { el.textContent = text || ''; el.className = 'msg ' + (text ? type : ''); }
function toast(text, type = 'ok') {
  const t = $('#toast'); t.textContent = text; t.className = 'toast ' + type; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.hidden = true), 3200);
}
async function busy(btn, fn) {
  const label = btn.textContent; btn.disabled = true; btn.textContent = 'Please wait…';
  try { return await fn(); } finally { btn.disabled = false; btn.textContent = label; }
}

/* ================= START ================= */
document.title = APP_NAME; $('#appTitle').textContent = APP_NAME; $('#topTitle').textContent = APP_NAME;

async function boot() {
  if (!API_URL || API_URL.includes('PASTE_')) {
    show('loginView'); msg($('#loginMsg'), 'Setup needed: put your Apps Script URL in js/config.js'); return;
  }
  if (!localStorage.getItem('lm_token')) return show('loginView');
  try { await loadMe(); } catch (e) { show('loginView'); msg($('#loginMsg'), e.message); }
}

async function loadMe() {
  const me = await api('me');
  S.user = me.user; S.lab = me.lab; S.perms = me.permissions || []; S.features = me.features || [];
  if (S.user.MustChangePin === 'TRUE') return show('pinView');
  try { S.labs = await api('lab.list'); } catch (e) { S.labs = S.lab ? [S.lab] : []; }
  startApp();
}

$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(e.target), btn = e.target.querySelector('button');
  msg($('#loginMsg'), '');
  try {
    await busy(btn, async () => {
      const r = await api('login', { phone: f.get('phone'), pin: f.get('pin'), deviceId: getDeviceId(), deviceInfo: deviceInfo() });
      localStorage.setItem('lm_token', r.token);
      await loadMe();
    });
    e.target.reset();
  } catch (err) { msg($('#loginMsg'), err.message); }
});

$('#pinForm').addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(e.target), btn = e.target.querySelector('button');
  if (f.get('newPin') !== f.get('newPin2')) return msg($('#pinMsg'), 'New PINs do not match.');
  try {
    await busy(btn, () => api('changePin', { oldPin: f.get('oldPin'), newPin: f.get('newPin') }));
    e.target.reset(); toast('PIN changed'); await loadMe();
  } catch (err) { msg($('#pinMsg'), err.message); }
});

/* ================= MENU =================
 * need: [] = everyone. need: ['a','b'] = needs at least one. superOnly = Super Admin only.
 */
const NAV = [
  { key: 'home', label: 'Home', icon: '🏠', subs: [
    { key: 'checkin', label: 'Check In / Out', need: ['checkin'], render: () => renderCheckin() }
  ]},
  { key: 'attendance', label: 'Attendance', icon: '🗓', subs: [
    { key: 'roster', label: 'Roster', need: ['roster_view', 'roster_manage'], render: () => soon('Roster', 'Weekly / monthly shift plan for each lab. Admins assign shifts; staff see their own shifts.') },
    { key: 'monthly', label: 'Monthly View', need: ['att_monthly'], render: () => renderMonthly() },
    { key: 'ot', label: 'Over Time', need: ['ot_request', 'ot_approve'], render: () => soon('Over Time', 'Staff request overtime; a manager approves or rejects it. Approved hours go to payroll.') },
    { key: 'reports', label: 'Reports', need: ['att_reports'], render: () => renderReport() }
  ]},
  { key: 'profile', label: 'Profile', icon: '👤', subs: [
    { key: 'summary', label: 'My Attendance Summary', need: ['my_summary'], render: () => renderSummary() },
    { key: 'leavebal', label: 'Leave Balance', need: ['leave_balance'], render: () => soon('Leave Balance', 'Annual, casual and medical leave entitlements and what is left this year.') },
    { key: 'payslips', label: 'Payslips', need: ['payslips'], render: () => soon('Payslips', 'Monthly payslips you can view and download as PDF.') },
    { key: 'leavereq', label: 'Leave Request', need: ['leave_request', 'leave_approve'], render: () => soon('Leave Request', 'Apply for leave; a manager approves it and your balance updates.') },
    { key: 'account', label: 'Account', need: [], render: () => renderAccount() }
  ]},
  { key: 'payroll', label: 'Payroll', icon: '💰', subs: [
    { key: 'pstaff', label: 'Staff', need: ['payroll_staff'], render: () => soon('Payroll Staff', 'Add staff to payroll with basic salary, allowances, EPF/ETF and bank details.') },
    { key: 'paysetup', label: 'Pay Setup', need: ['pay_setup'], render: () => soon('Pay Setup', 'Pay rules: OT rate, late deductions, EPF / ETF, pay period.') }
  ]},
  { key: 'admin', label: 'Admin', icon: '⚙', subs: [
    { key: 'staff', label: 'Staff', need: ['staff_manage'], render: () => renderStaff() },
    { key: 'access', label: 'Staff Access', need: ['access_manage'], render: () => renderAccess() },
    { key: 'labs', label: 'Branches & Centers', need: ['lab_manage'], render: () => renderLabs() },
    { key: 'admins', label: 'Lab Admins', superOnly: true, render: () => renderAdmins() }
  ]},
  { key: 'sales', label: 'Sales', icon: '🧾', subs: [
    { key: 'sales', label: 'Sales', need: ['sales'], render: () => soon('Sales', 'Record tests / services sold, daily totals and receipts.') }
  ]},
  { key: 'expenses', label: 'Expenses', icon: '💸', subs: [
    { key: 'expenses', label: 'Expenses', need: ['expenses'], render: () => soon('Expenses', 'Record lab expenses with category, receipt photo and approval.') }
  ]},
  { key: 'inventory', label: 'Inventory', icon: '📦', subs: [
    { key: 'inventory', label: 'Inventory', need: ['inventory'], render: () => soon('Inventory', 'Reagents and consumables: stock in / out, expiry dates and low-stock alerts.') }
  ]}
];

const subAllowed = sub => (sub.superOnly ? isSuper() : canAny(sub.need));
const visibleNav = () => NAV.map(g => ({ ...g, subs: g.subs.filter(subAllowed) })).filter(g => g.subs.length);

function startApp() {
  show('appView');
  $('#whoName').textContent = S.user.Name;
  $('#whoRole').textContent = roleName(S.user.Role);
  const nav = visibleNav();
  $('#tabs').innerHTML = nav.map(g => `<button data-group="${g.key}"><span>${g.icon}</span> ${esc(g.label)}</button>`).join('');
  $('#tabs').onclick = e => { const b = e.target.closest('button[data-group]'); if (b) go(b.dataset.group); };
  $('#subtabs').onclick = e => { const b = e.target.closest('button[data-sub]'); if (b) go(S.group, b.dataset.sub); };
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('lm_nav') || '{}'); } catch (e) {}
  go(saved.g, saved.s);
}

function go(groupKey, subKey) {
  const nav = visibleNav();
  const g = nav.find(x => x.key === groupKey) || nav[0];
  const sub = g.subs.find(x => x.key === subKey) || g.subs[0];
  S.group = g.key; S.sub = sub.key;
  try { localStorage.setItem('lm_nav', JSON.stringify({ g: g.key, s: sub.key })); } catch (e) {}
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.group === g.key));
  $('#subtabs').hidden = g.subs.length < 2;
  $('#subtabs').innerHTML = g.subs.map(x => `<button data-sub="${x.key}" class="${x.key === sub.key ? 'active' : ''}">${esc(x.label)}</button>`).join('');
  clearInterval(S.clockTimer);
  $('#content').innerHTML = '<div class="loading">Loading…</div>';
  sub.render().catch(err => ($('#content').innerHTML = `<div class="card"><p class="msg err">${esc(err.message)}</p></div>`));
}
const refresh = () => go(S.group, S.sub);

async function soon(title, text) {
  $('#content').innerHTML = `<div class="card soon"><div class="soon-icon">🚧</div><h3>${esc(title)}</h3>
    <p class="muted">${esc(text)}</p><p><span class="chip">Coming in the next update</span></p></div>`;
}

/* ================= HOME: CHECK IN / OUT ================= */
async function renderCheckin() {
  const d = await api('att.today');
  const r = d.record, lab = d.lab;
  let action = '';
  if (!lab) action = `<p class="msg err">You are not linked to a lab yet. Ask your admin.</p>`;
  else if (!r) action = `<button id="checkBtn" class="btn primary big-btn" data-kind="in">✅ Check In</button>`;
  else if (!r.CheckOut) action = `<button id="checkBtn" class="btn primary big-btn out" data-kind="out">🏁 Check Out</button>`;
  else action = `<p class="msg ok">Done for today. Worked ${hrs(Number(r.WorkedMinutes))}.</p>`;

  $('#content').innerHTML = `
    <div class="card">
      <p class="muted">${esc(lab ? lab.Name : 'No lab')} · ${esc(d.date)}</p>
      <div class="clock" id="clock"></div>
      ${lab && lab.StartTime ? `<p class="muted">Shift ${esc(lab.StartTime)} – ${esc(lab.EndTime || '')}</p>` : ''}
      <div class="stats">
        <div class="stat">Check in<b>${timeOf(r && r.CheckIn)}</b></div>
        <div class="stat">Check out<b>${timeOf(r && r.CheckOut)}</b></div>
        <div class="stat">Status<b>${r ? `<span class="chip ${esc(r.Status)}">${esc(r.Status)}</span>` : '—'}</b></div>
      </div>
      ${action}
      <p id="checkMsg" class="msg"></p>
      <p class="muted" style="font-size:.8rem">Your location is checked only when you press the button. You must be inside the lab area.</p>
    </div>
`;

  const tick = () => { const c = $('#clock'); if (c) c.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); };
  tick(); S.clockTimer = setInterval(tick, 1000);

  const btn = $('#checkBtn');
  if (btn) btn.onclick = () => doCheck(btn);
}

function historyTable(list) {
  if (!list || !list.length) return '<p class="muted">No records.</p>';
  return `<div class="table-wrap"><table><thead><tr><th>Date</th><th>In</th><th>Out</th><th>Worked</th><th>Status</th></tr></thead><tbody>
    ${list.map(r => `<tr><td>${esc(r.Date)}</td><td>${timeOf(r.CheckIn)}</td><td>${timeOf(r.CheckOut)}</td>
      <td>${hrs(r.WorkedMinutes === '' ? '' : Number(r.WorkedMinutes))}</td><td><span class="chip ${esc(r.Status)}">${esc(r.Status)}</span></td></tr>`).join('')}
    </tbody></table></div>`;
}

async function doCheck(btn) {
  const kind = btn.dataset.kind, m = $('#checkMsg');
  btn.disabled = true;
  try {
    msg(m, '📍 Getting your location…', 'ok');
    const loc = await getLocation();
    msg(m, 'Checking…', 'ok');
    await api(kind === 'in' ? 'att.checkIn' : 'att.checkOut', { ...loc, deviceId: getDeviceId(), deviceInfo: deviceInfo() });
    toast(kind === 'in' ? 'Checked in ✔' : 'Checked out ✔');
    refresh();
  } catch (err) { msg(m, err.message); btn.disabled = false; }
}

/* ================= ATTENDANCE > REPORTS ================= */
async function renderReport(date = localDate(), labId = '') {
  const d = await api('att.report', { Date: date, LabID: labId });
  const s = d.summary, editable = can('att_edit');
  $('#content').innerHTML = `
    <div class="card">
      <div class="toolbar">
        <label>Date<input type="date" id="repDate" value="${esc(d.date)}"></label>
        <label>Branch / Center<select id="repLab"><option value="">All my branches</option>
          ${S.labs.map(l => `<option value="${esc(l.LabID)}" ${l.LabID === labId ? 'selected' : ''}>${esc(l.Name)}</option>`).join('')}</select></label>
      </div>
      <div class="stats">
        <div class="stat">Staff<b>${s.total}</b></div>
        <div class="stat">Present<b style="color:var(--ok)">${s.PRESENT || 0}</b></div>
        <div class="stat">Late<b style="color:var(--warn)">${s.LATE || 0}</b></div>
        <div class="stat">Absent<b style="color:var(--danger)">${s.ABSENT || 0}</b></div>
      </div>
      <div class="table-wrap"><table><thead><tr><th>Name</th><th>Lab</th><th>In</th><th>Out</th><th>Worked</th><th>Distance</th><th>Status</th><th>Note</th>${editable ? '<th></th>' : ''}</tr></thead><tbody>
      ${d.rows.map(r => `<tr><td>${esc(r.Name)}</td><td>${esc(r.LabName)}</td><td>${timeOf(r.CheckIn)}</td><td>${timeOf(r.CheckOut)}</td>
        <td>${hrs(r.WorkedMinutes === '' ? '' : Number(r.WorkedMinutes))}</td><td>${r.Distance !== '' ? esc(r.Distance) + ' m' : '—'}</td>
        <td><span class="chip ${esc(r.Status)}">${esc(r.Status)}</span></td><td>${esc(r.Note)}</td>
        ${editable ? `<td><button class="btn sm" data-edit="${esc(r.UserID)}">Edit</button></td>` : ''}</tr>`).join('') || '<tr><td colspan="9" class="muted">No staff.</td></tr>'}
      </tbody></table></div>
    </div>`;
  $('#repDate').onchange = $('#repLab').onchange = () => renderReport($('#repDate').value, $('#repLab').value).catch(e => toast(e.message, 'err'));
  $('#content').querySelectorAll('[data-edit]').forEach(b => (b.onclick = () => {
    const r = d.rows.find(x => x.UserID === b.dataset.edit);
    openModal(`Edit attendance – ${r.Name}`, `
      <label>Date<input name="Date" type="date" value="${esc(d.date)}" required></label>
      <div class="row"><label>Check in<input name="CheckIn" type="time" value="${r.CheckIn ? timeOf(r.CheckIn) : ''}" required></label>
      <label>Check out<input name="CheckOut" type="time" value="${r.CheckOut ? timeOf(r.CheckOut) : ''}"></label></div>
      <label>Reason (required)<input name="Note" maxlength="200" required placeholder="e.g. forgot to check out"></label>`,
      async f => { await api('att.adjust', { UserID: r.UserID, ...f }); toast('Saved'); renderReport(d.date, labId); });
  }));
}

/* ================= STAFF ================= */
async function renderStaff() {
  const list = await api('user.list', { role: 'STAFF' });
  const myLabs = S.labs.filter(l => isSuper() || (S.user.ManagedLabs || '').split(',').some(x => x === 'ALL' || x === l.LabID));
  $('#content').innerHTML = `
    <div class="card">
      <div class="toolbar"><h3 style="flex:1">Staff (${list.length})</h3>
        <button class="btn primary" id="addStaff" ${myLabs.length ? '' : 'disabled title="No lab assigned to you"'}>+ Add staff</button></div>
      <div class="table-wrap"><table><thead><tr><th>Name</th><th>Phone</th><th>Lab</th><th>Phone linked</th><th>Status</th><th></th></tr></thead><tbody>
      ${list.map(u => `<tr><td>${esc(u.Name)}<br><span class="muted">${esc(u.UserID)}</span></td><td>${esc(u.Phone)}</td><td>${esc(labName(u.LabID))}</td>
        <td>${u.hasDevice ? `<span title="${esc(u.DeviceInfo)}">✅ Yes</span>` : '— Not yet'}</td>
        <td><span class="chip ${esc(u.Status)}">${esc(u.Status)}</span></td>
        <td class="actions"><button class="btn sm" data-edit="${esc(u.UserID)}">Edit</button>
          <button class="btn sm" data-pin="${esc(u.UserID)}">Reset PIN</button>
          ${u.hasDevice ? `<button class="btn sm danger" data-reset="${esc(u.UserID)}">Reset phone</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">No staff yet.</td></tr>'}
      </tbody></table></div>
    </div>`;
  const form = u => openModal(u ? `Edit ${u.Name}` : 'Add staff', `
      <label>Full name<input name="Name" value="${esc(u?.Name)}" required maxlength="80"></label>
      <label>Phone number (used to log in)<input name="Phone" type="tel" value="${esc(u?.Phone)}" required></label>
      <label>Branch / Center<select name="LabID" required><option value="">Select…</option>
        ${myLabs.map(l => `<option value="${esc(l.LabID)}" ${u?.LabID === l.LabID ? 'selected' : ''}>${esc(l.Name)}</option>`).join('')}</select></label>
      <label>Status<select name="Status"><option>ACTIVE</option><option ${u?.Status === 'INACTIVE' ? 'selected' : ''}>INACTIVE</option></select></label>
      <label>${u ? 'Reset PIN (leave empty to keep)' : 'Starting PIN (staff must change it)'}
        <input name="pin" type="text" inputmode="numeric" ${u ? '' : 'required'} placeholder="e.g. 4821"></label>`,
    async f => { await api('staff.save', { UserID: u?.UserID || '', ...f }); toast('Saved'); refresh(); });
  $('#addStaff').onclick = () => form(null);
  bindRowButtons(list, form, 'staff');
}

function bindRowButtons(list, form, tab) {
  $('#content').querySelectorAll('[data-pin]').forEach(b => (b.onclick = () => {
    const u = list.find(x => x.UserID === b.dataset.pin);
    const temp = String(Math.floor(100000 + Math.random() * 900000));
    openModal(`Reset PIN – ${u.Name}`, `
      <p class="muted">Use this when ${esc(u.Name)} forgot their PIN. Give them the new PIN; they must change it at next login.</p>
      <label>New temporary PIN<input name="pin" inputmode="numeric" value="${temp}" required></label>`,
      async f => { await api('user.resetPin', { UserID: u.UserID, pin: f.pin }); toast(`PIN reset. New PIN: ${f.pin}`); refresh(); });
  }));
  $('#content').querySelectorAll('[data-edit]').forEach(b => (b.onclick = () => form(list.find(u => u.UserID === b.dataset.edit))));
  $('#content').querySelectorAll('[data-reset]').forEach(b => (b.onclick = async () => {
    const u = list.find(x => x.UserID === b.dataset.reset);
    if (!confirm(`Reset ${u.Name}'s phone? The old phone stops working. The NEXT phone they log in with becomes their only phone.`)) return;
    try { await api('user.resetDevice', { UserID: u.UserID }); toast('Phone reset'); refresh(); } catch (e) { toast(e.message, 'err'); }
  }));
}

/* ================= LABS (Super Admin, or Lab Admin with lab_manage) ================= */
async function renderLabs() {
  S.labs = await api('lab.list');
  $('#content').innerHTML = `
    <div class="card">
      <div class="toolbar"><h3 style="flex:1">Branches &amp; Centers</h3><button class="btn primary" id="addLab">+ Add branch / center</button></div>
      <div class="table-wrap"><table><thead><tr><th>Name</th><th>Type</th><th>Location</th><th>Radius</th><th>Shift</th><th>Status</th><th></th></tr></thead><tbody>
      ${S.labs.map(l => `<tr><td>${esc(l.Name)}<br><span class="muted">${esc(l.LabID)}</span></td>
        <td>${l.Type === 'CENTER' ? 'Collecting center' : 'Branch'}</td>
        <td><a target="_blank" rel="noopener" href="https://www.google.com/maps?q=${esc(l.Latitude)},${esc(l.Longitude)}">Map ↗</a></td>
        <td>${esc(l.RadiusMeters)} m</td><td>${esc(l.StartTime || '—')} – ${esc(l.EndTime || '')} ${l.GraceMinutes ? `(+${esc(l.GraceMinutes)} min)` : ''}</td>
        <td><span class="chip ${esc(l.Status)}">${esc(l.Status)}</span></td>
        <td><button class="btn sm" data-lab="${esc(l.LabID)}">Edit</button></td></tr>`).join('') || '<tr><td colspan="7" class="muted">Add your first branch.</td></tr>'}
      </tbody></table></div>
    </div>`;
  const form = l => {
    openModal(l ? `Edit ${l.Name}` : 'Add branch / center', `
      <label>Name<input name="Name" value="${esc(l?.Name)}" required maxlength="80" placeholder="e.g. Kandy Branch"></label>
      <label>Type<select name="Type"><option value="BRANCH">Branch</option>
        <option value="CENTER" ${l?.Type === 'CENTER' ? 'selected' : ''}>Collecting center</option></select></label>
      <div class="row"><label>Latitude<input name="Latitude" id="fLat" value="${esc(l?.Latitude)}" required></label>
      <label>Longitude<input name="Longitude" id="fLng" value="${esc(l?.Longitude)}" required></label></div>
      <button type="button" class="btn sm" id="useLoc" style="margin-top:8px">📍 Use my current location (stand inside the branch / center)</button>
      <label>Allowed radius (meters)<input name="RadiusMeters" type="number" min="20" max="5000" value="${esc(l?.RadiusMeters || 100)}" required></label>
      <div class="row"><label>Shift start<input name="StartTime" type="time" value="${esc(l?.StartTime)}"></label>
      <label>Shift end<input name="EndTime" type="time" value="${esc(l?.EndTime)}"></label>
      <label>Late after (grace min)<input name="GraceMinutes" type="number" min="0" value="${esc(l?.GraceMinutes || 10)}"></label></div>
      <label>Status<select name="Status"><option>ACTIVE</option><option ${l?.Status === 'INACTIVE' ? 'selected' : ''}>INACTIVE</option></select></label>`,
      async f => {
        await api('lab.save', { LabID: l?.LabID || '', ...f });
        const me = await api('me'); S.user = me.user;   // refresh: a new lab is added to this admin's labs
        toast('Saved'); refresh();
      });
    $('#useLoc').onclick = async e => {
      try {
        await busy(e.target, async () => {
          const p = await getLocation();
          $('#fLat').value = p.lat.toFixed(6); $('#fLng').value = p.lng.toFixed(6);
          msg($('#modalMsg'), `Location set (accuracy ±${Math.round(p.accuracy)} m).`, 'ok');
        });
      } catch (err) { msg($('#modalMsg'), err.message); }
    };
  };
  $('#addLab').onclick = () => form(null);
  $('#content').querySelectorAll('[data-lab]').forEach(b => (b.onclick = () => form(S.labs.find(l => l.LabID === b.dataset.lab))));
}

/* ================= ADMINS (Super Admin) ================= */
const featLabel = k => (S.features.find(f => f.key === k) || {}).label || k;
const defaultPerms = () => S.features.filter(f => f.def).map(f => f.key);

/** Feature checkboxes grouped by menu (Home, Attendance, Profile …). */
function featureChecks(features, selected) {
  const groups = [...new Set(features.map(f => f.group))];
  return groups.map(g => `<div class="feat-group"><div class="feat-head">${esc(g)}
      <button type="button" class="link" data-all="${esc(g)}">all</button>·<button type="button" class="link" data-none="${esc(g)}">none</button></div>
    <div class="checks">${features.filter(f => f.group === g).map(f =>
      `<label><input type="checkbox" name="Permissions" value="${esc(f.key)}" data-g="${esc(g)}" ${selected.includes(f.key) ? 'checked' : ''}> ${esc(f.label)}</label>`).join('')}</div></div>`).join('')
    || '<p class="muted">No features you can give.</p>';
}
function bindFeatureToggles(root) {
  root.querySelectorAll('[data-all],[data-none]').forEach(b => (b.onclick = () => {
    const g = b.dataset.all || b.dataset.none;
    root.querySelectorAll(`input[data-g="${CSS.escape(g)}"]`).forEach(c => (c.checked = !!b.dataset.all));
  }));
}

async function renderAdmins() {
  const [admins, staff] = await Promise.all([api('user.list', { role: 'ADMIN' }), api('user.list', { role: 'STAFF' })]);
  $('#content').innerHTML = `
    <div class="card">
      <div class="toolbar"><h3 style="flex:1">Lab Admins</h3><button class="btn primary" id="addAdmin">+ Add admin</button></div>
      <div class="table-wrap"><table><thead><tr><th>Name</th><th>Phone</th><th>Manages</th><th>Permissions</th><th>Status</th><th></th></tr></thead><tbody>
      ${admins.map(u => `<tr><td>${esc(u.Name)}</td><td>${esc(u.Phone)}</td>
        <td>${u.ManagedLabs === 'ALL' ? 'All labs' : esc((u.ManagedLabs || '').split(',').filter(Boolean).map(labName).join(', ') || '—')}
          ${u.ManagedStaff ? `<br><span class="muted">+ ${u.ManagedStaff.split(',').length} staff</span>` : ''}</td>
        <td style="white-space:normal;min-width:160px">${esc(u.perms.filter(k => !defaultPerms().includes(k)).map(featLabel).join(', ') || 'Personal only')}</td>
        <td><span class="chip ${esc(u.Status)}">${esc(u.Status)}</span></td>
        <td class="actions"><button class="btn sm" data-edit="${esc(u.UserID)}">Edit</button>
          <button class="btn sm" data-pin="${esc(u.UserID)}">Reset PIN</button>
          ${u.hasDevice ? `<button class="btn sm danger" data-reset="${esc(u.UserID)}">Reset phone</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">No admins yet.</td></tr>'}
      </tbody></table></div>
    </div>`;
  const checks = (name, items, selected) => `<div class="checks">${items.map(([v, t]) =>
    `<label><input type="checkbox" name="${name}" value="${esc(v)}" ${selected.includes(v) ? 'checked' : ''}> ${esc(t)}</label>`).join('') || '<span class="muted">None</span>'}</div>`;
  const form = u => {
    const sel = k => (u?.[k] || '').split(',').filter(Boolean);
    openModal(u ? `Edit ${u.Name}` : 'Add Lab Admin', `
      <label>Full name<input name="Name" value="${esc(u?.Name)}" required maxlength="80"></label>
      <label>Phone number<input name="Phone" type="tel" value="${esc(u?.Phone)}" required></label>
      <label>Own lab (for their own attendance)<select name="LabID"><option value="">None</option>
        ${S.labs.map(l => `<option value="${esc(l.LabID)}" ${u?.LabID === l.LabID ? 'selected' : ''}>${esc(l.Name)}</option>`).join('')}</select></label>
      <fieldset><legend>What can this admin use?</legend>${featureChecks(S.features, u ? u.perms : defaultPerms())}</fieldset>
      <fieldset><legend>Which labs' staff can they access?</legend>${checks('ManagedLabs', [['ALL', 'All labs'], ...S.labs.map(l => [l.LabID, l.Name])], sel('ManagedLabs'))}</fieldset>
      <fieldset><legend>…and/or these individual staff</legend>${checks('ManagedStaff', staff.map(s => [s.UserID, `${s.Name} (${labName(s.LabID)})`]), sel('ManagedStaff'))}</fieldset>
      <label>Status<select name="Status"><option>ACTIVE</option><option ${u?.Status === 'INACTIVE' ? 'selected' : ''}>INACTIVE</option></select></label>
      <label>${u ? 'Reset PIN (leave empty to keep)' : 'Starting PIN (admin must change it)'}
        <input name="pin" type="text" inputmode="numeric" ${u ? '' : 'required'}></label>`,
      async f => { await api('admin.save', { UserID: u?.UserID || '', ...f }); toast('Saved'); refresh(); },
      ['Permissions', 'ManagedLabs', 'ManagedStaff']);
    bindFeatureToggles($('#modalBody'));
  };
  $('#addAdmin').onclick = () => form(null);
  bindRowButtons(admins, form, 'admins');
}

/* ================= ACCOUNT ================= */
async function renderAccount() {
  $('#content').innerHTML = `
    <div class="card">
      <h3>${esc(S.user.Name)}</h3>
      <p class="muted">${esc(roleName(S.user.Role))} · ${esc(S.user.Phone)} · ${esc(S.lab ? S.lab.Name : 'No lab')}</p>
    </div>
    <form class="card" id="accPin">
      <h3>Change PIN</h3>
      <label>Current PIN<input name="oldPin" type="password" inputmode="numeric" required></label>
      <label>New PIN<input name="newPin" type="password" inputmode="numeric" required></label>
      <button class="btn primary block">Change PIN</button><p class="msg" id="accMsg"></p>
    </form>
    <div class="card"><button class="btn danger block" id="logoutBtn" style="margin-top:0">Log out</button></div>`;
  $('#accPin').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    try { await busy(e.target.querySelector('button'), () => api('changePin', { oldPin: f.get('oldPin'), newPin: f.get('newPin') })); e.target.reset(); toast('PIN changed'); }
    catch (err) { msg($('#accMsg'), err.message); }
  };
  $('#logoutBtn').onclick = async () => {
    try { await api('logout'); } catch (e) {}
    localStorage.removeItem('lm_token'); location.reload();
  };
}

/* ================= MODAL ================= */
function openModal(title, html, onSave, multiFields = []) {
  $('#modalTitle').textContent = title; $('#modalBody').innerHTML = html; msg($('#modalMsg'), '');
  $('#modal').hidden = false;
  const formEl = $('#modalForm');
  formEl.onsubmit = async e => {
    e.preventDefault();
    const fd = new FormData(formEl), data = {};
    for (const [k, v] of fd.entries()) if (!multiFields.includes(k)) data[k] = String(v).trim();
    multiFields.forEach(k => (data[k] = fd.getAll(k)));
    try { await busy($('#modalSave'), () => onSave(data)); closeModal(); }
    catch (err) { msg($('#modalMsg'), err.message); }
  };
}
function closeModal() { $('#modal').hidden = true; $('#modalBody').innerHTML = ''; }
document.querySelectorAll('[data-close]').forEach(b => (b.onclick = closeModal));

boot();

/* ================= ADMIN > STAFF ACCESS (one by one) ================= */
async function renderAccess(selectedId = '') {
  const staff = await api('user.list', { role: 'STAFF' });
  // features this person is allowed to hand out
  const giveable = S.features.filter(f => f.staff && can(f.key));
  if (!staff.length) { $('#content').innerHTML = '<div class="card"><p class="muted">No staff yet. Add staff in Admin › Staff first.</p></div>'; return; }
  const cur = staff.find(u => u.UserID === selectedId) || staff[0];
  $('#content').innerHTML = `
    <div class="card">
      <h3>Staff access</h3>
      <p class="muted">Choose a staff member, then tick what they can use. ${isSuper() ? '' : 'You can only give features that you have yourself.'}</p>
      <label>Staff member<select id="accUser">${staff.map(u =>
        `<option value="${esc(u.UserID)}" ${u.UserID === cur.UserID ? 'selected' : ''}>${esc(u.Name)} · ${esc(labName(u.LabID))}</option>`).join('')}</select></label>
      <form id="accForm">
        ${featureChecks(giveable, cur.perms)}
        <button class="btn primary block">Save access for ${esc(cur.Name)}</button>
        <p class="msg" id="accMsg2"></p>
      </form>
    </div>
    <div class="card">
      <h3>Overview</h3>
      <div class="table-wrap"><table><thead><tr><th>Staff</th>${giveable.map(f => `<th title="${esc(f.label)}">${esc(f.label)}</th>`).join('')}</tr></thead><tbody>
        ${staff.map(u => `<tr><td>${esc(u.Name)}</td>${giveable.map(f => `<td>${u.perms.includes(f.key) ? '✅' : '·'}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div>
    </div>`;
  bindFeatureToggles($('#accForm'));
  $('#accUser').onchange = e => renderAccess(e.target.value).catch(err => toast(err.message, 'err'));
  $('#accForm').onsubmit = async e => {
    e.preventDefault();
    const perms = new FormData(e.target).getAll('Permissions');
    try {
      await busy(e.target.querySelector('button'), () => api('user.setAccess', { UserID: cur.UserID, Permissions: perms }));
      toast('Access saved'); renderAccess(cur.UserID);
    } catch (err) { msg($('#accMsg2'), err.message); }
  };
}

/* ================= ATTENDANCE > MONTHLY VIEW ================= */
async function renderMonthly(month = localDate().slice(0, 7), labId = '') {
  const d = await api('att.monthly', { month, LabID: labId });
  const [y, m] = d.month.split('-').map(Number);
  const nDays = new Date(y, m, 0).getDate();
  const days = Array.from({ length: nDays }, (_, i) => pad(i + 1));
  const dow = dd => new Date(y, m - 1, Number(dd)).getDay();
  const showLab = S.user.Role !== 'STAFF';

  const rows = d.users.map(u => {
    const rec = d.days[u.UserID] || {};
    let P = 0, L = 0, A = 0, W = 0;
    const cells = days.map(dd => {
      const date = `${d.month}-${dd}`, r = rec[dd];
      if (r) {
        if (r.s === 'LATE') L++; else P++;
        W += Number(r.w || 0);
        return `<td class="mcell ${r.s === 'LATE' ? 'mL' : 'mP'}" title="${esc(date)}  in ${esc(r.i || '—')}  out ${esc(r.o || '—')}">${r.s === 'LATE' ? 'L' : 'P'}</td>`;
      }
      if (date < d.today && (!u.Since || date >= u.Since)) { A++; return `<td class="mcell mA" title="${esc(date)} absent">A</td>`; }
      return `<td class="mcell ${dow(dd) === 0 ? 'mSun' : ''}"></td>`;
    }).join('');
    return `<tr><td class="sticky">${esc(u.Name)}${showLab ? `<br><span class="muted">${esc(labName(u.LabID))}</span>` : ''}</td>${cells}
      <td><b>${P}</b></td><td><b>${L}</b></td><td><b>${A}</b></td><td>${hrs(W)}</td></tr>`;
  }).join('');

  $('#content').innerHTML = `
    <div class="card">
      <div class="toolbar">
        <label>Month<input type="month" id="mMonth" value="${esc(d.month)}"></label>
        ${showLab ? `<label>Branch / Center<select id="mLab"><option value="">All my branches</option>
          ${S.labs.map(l => `<option value="${esc(l.LabID)}" ${l.LabID === labId ? 'selected' : ''}>${esc(l.Name)}</option>`).join('')}</select></label>` : ''}
      </div>
      <p class="muted" style="font-size:.85rem"><span class="mkey mP">P</span> Present <span class="mkey mL">L</span> Late <span class="mkey mA">A</span> Absent (no record). Tap a cell for times.</p>
      <div class="table-wrap"><table class="month"><thead><tr><th class="sticky">Name</th>
        ${days.map(dd => `<th class="${dow(dd) === 0 ? 'mSun' : ''}">${Number(dd)}<br><span class="muted">${'SMTWTFS'[dow(dd)]}</span></th>`).join('')}
        <th>P</th><th>L</th><th>A</th><th>Hours</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="${nDays + 5}" class="muted">No staff.</td></tr>`}</tbody></table></div>
    </div>`;
  const reload = () => renderMonthly($('#mMonth').value, $('#mLab') ? $('#mLab').value : '').catch(e => toast(e.message, 'err'));
  $('#mMonth').onchange = reload;
  if ($('#mLab')) $('#mLab').onchange = reload;
  $('#content').querySelectorAll('td.mcell[title]').forEach(td => (td.onclick = () => toast(td.title)));
}

/* ================= PROFILE > MY ATTENDANCE SUMMARY ================= */
async function renderSummary(month = localDate().slice(0, 7)) {
  const list = await api('att.myHistory', { month });
  const present = list.filter(r => r.Status === 'PRESENT').length;
  const late = list.filter(r => r.Status === 'LATE').length;
  const worked = list.reduce((t, r) => t + Number(r.WorkedMinutes || 0), 0);
  const ins = list.filter(r => r.CheckIn).map(r => { const [h, mm] = r.CheckIn.slice(11, 16).split(':').map(Number); return h * 60 + mm; });
  const avgIn = ins.length ? Math.round(ins.reduce((a, b) => a + b, 0) / ins.length) : null;
  $('#content').innerHTML = `
    <div class="card">
      <div class="toolbar"><h3 style="flex:1">My attendance summary</h3>
        <label>Month<input type="month" id="sMonth" value="${esc(month)}"></label></div>
      <div class="stats">
        <div class="stat">Days worked<b>${list.length}</b></div>
        <div class="stat">On time<b style="color:var(--ok)">${present}</b></div>
        <div class="stat">Late<b style="color:var(--warn)">${late}</b></div>
        <div class="stat">Total hours<b>${hrs(worked)}</b></div>
        <div class="stat">Avg. check-in<b>${avgIn == null ? '—' : pad(Math.floor(avgIn / 60)) + ':' + pad(avgIn % 60)}</b></div>
      </div>
    </div>
    <div class="card"><h3>Daily records</h3>${historyTable(list)}</div>`;
  $('#sMonth').onchange = e => renderSummary(e.target.value).catch(err => toast(err.message, 'err'));
}
