// STEP 10 — The app screens (login, my attendance, reports, staff, labs, admins, account)

const S = { user: null, lab: null, perms: [], allPerms: [], labs: [], tab: 'my', clockTimer: null };
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isSuper = () => S.user && S.user.Role === 'SUPER_ADMIN';
const can = p => isSuper() || S.perms.includes(p);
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
  S.user = me.user; S.lab = me.lab; S.perms = me.permissions || []; S.allPerms = me.allPermissions || [];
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

function startApp() {
  show('appView');
  $('#whoName').textContent = S.user.Name;
  $('#whoRole').textContent = roleName(S.user.Role);
  const tabs = [['my', 'My Attendance']];
  if (can('attendance_view')) tabs.push(['report', 'Attendance']);
  if (can('staff_manage')) tabs.push(['staff', 'Staff']);
  if (can('lab_manage')) tabs.push(['labs', 'Labs']);
  if (isSuper()) tabs.push(['admins', 'Admins']);
  tabs.push(['account', 'Account']);
  if (!tabs.some(t => t[0] === S.tab)) S.tab = 'my';
  $('#tabs').innerHTML = tabs.map(([k, v]) => `<button data-tab="${k}" class="${k === S.tab ? 'active' : ''}">${v}</button>`).join('');
  $('#tabs').onclick = e => { const b = e.target.closest('button[data-tab]'); if (b) openTab(b.dataset.tab); };
  openTab(S.tab);
}

function openTab(tab) {
  S.tab = tab; clearInterval(S.clockTimer);
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  $('#content').innerHTML = '<div class="loading">Loading…</div>';
  const fn = { my: renderMy, report: renderReport, staff: renderStaff, labs: renderLabs, admins: renderAdmins, account: renderAccount }[tab];
  fn().catch(err => ($('#content').innerHTML = `<div class="card"><p class="msg err">${esc(err.message)}</p></div>`));
}

/* ================= MY ATTENDANCE ================= */
async function renderMy() {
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
    <div class="card">
      <div class="toolbar"><h3 style="flex:1">My history</h3>
        <label>Month<input type="month" id="histMonth" value="${esc(d.date.slice(0, 7))}"></label></div>
      <div id="histBox">${historyTable(d.history)}</div>
    </div>`;

  const tick = () => { const c = $('#clock'); if (c) c.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); };
  tick(); S.clockTimer = setInterval(tick, 1000);

  const btn = $('#checkBtn');
  if (btn) btn.onclick = () => doCheck(btn);
  $('#histMonth').onchange = async e => {
    $('#histBox').innerHTML = '<div class="loading">Loading…</div>';
    try { $('#histBox').innerHTML = historyTable(await api('att.myHistory', { month: e.target.value })); }
    catch (err) { $('#histBox').innerHTML = `<p class="msg err">${esc(err.message)}</p>`; }
  };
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
    openTab('my');
  } catch (err) { msg(m, err.message); btn.disabled = false; }
}

/* ================= ATTENDANCE REPORT (admins) ================= */
async function renderReport(date = localDate(), labId = '') {
  const d = await api('att.report', { Date: date, LabID: labId });
  const s = d.summary, editable = can('attendance_edit');
  $('#content').innerHTML = `
    <div class="card">
      <div class="toolbar">
        <label>Date<input type="date" id="repDate" value="${esc(d.date)}"></label>
        <label>Lab<select id="repLab"><option value="">All my labs</option>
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
          ${u.hasDevice ? `<button class="btn sm danger" data-reset="${esc(u.UserID)}">Reset phone</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">No staff yet.</td></tr>'}
      </tbody></table></div>
    </div>`;
  const form = u => openModal(u ? `Edit ${u.Name}` : 'Add staff', `
      <label>Full name<input name="Name" value="${esc(u?.Name)}" required maxlength="80"></label>
      <label>Phone number (used to log in)<input name="Phone" type="tel" value="${esc(u?.Phone)}" required></label>
      <label>Lab<select name="LabID" required><option value="">Select…</option>
        ${myLabs.map(l => `<option value="${esc(l.LabID)}" ${u?.LabID === l.LabID ? 'selected' : ''}>${esc(l.Name)}</option>`).join('')}</select></label>
      <label>Status<select name="Status"><option>ACTIVE</option><option ${u?.Status === 'INACTIVE' ? 'selected' : ''}>INACTIVE</option></select></label>
      <label>${u ? 'Reset PIN (leave empty to keep)' : 'Starting PIN (staff must change it)'}
        <input name="pin" type="text" inputmode="numeric" ${u ? '' : 'required'} placeholder="e.g. 4821"></label>`,
    async f => { await api('staff.save', { UserID: u?.UserID || '', ...f }); toast('Saved'); openTab('staff'); });
  $('#addStaff').onclick = () => form(null);
  bindRowButtons(list, form, 'staff');
}

function bindRowButtons(list, form, tab) {
  $('#content').querySelectorAll('[data-edit]').forEach(b => (b.onclick = () => form(list.find(u => u.UserID === b.dataset.edit))));
  $('#content').querySelectorAll('[data-reset]').forEach(b => (b.onclick = async () => {
    const u = list.find(x => x.UserID === b.dataset.reset);
    if (!confirm(`Unlink ${u.Name}'s phone? They can then log in from a new phone.`)) return;
    try { await api('user.resetDevice', { UserID: u.UserID }); toast('Phone reset'); openTab(tab); } catch (e) { toast(e.message, 'err'); }
  }));
}

/* ================= LABS (Super Admin, or Lab Admin with lab_manage) ================= */
async function renderLabs() {
  S.labs = await api('lab.list');
  $('#content').innerHTML = `
    <div class="card">
      <div class="toolbar"><h3 style="flex:1">Labs / branches</h3><button class="btn primary" id="addLab">+ Add lab</button></div>
      <div class="table-wrap"><table><thead><tr><th>Name</th><th>Location</th><th>Radius</th><th>Shift</th><th>Status</th><th></th></tr></thead><tbody>
      ${S.labs.map(l => `<tr><td>${esc(l.Name)}<br><span class="muted">${esc(l.LabID)}</span></td>
        <td><a target="_blank" rel="noopener" href="https://www.google.com/maps?q=${esc(l.Latitude)},${esc(l.Longitude)}">Map ↗</a></td>
        <td>${esc(l.RadiusMeters)} m</td><td>${esc(l.StartTime || '—')} – ${esc(l.EndTime || '')} ${l.GraceMinutes ? `(+${esc(l.GraceMinutes)} min)` : ''}</td>
        <td><span class="chip ${esc(l.Status)}">${esc(l.Status)}</span></td>
        <td><button class="btn sm" data-lab="${esc(l.LabID)}">Edit</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted">Add your first lab.</td></tr>'}
      </tbody></table></div>
    </div>`;
  const form = l => {
    openModal(l ? `Edit ${l.Name}` : 'Add lab', `
      <label>Lab name<input name="Name" value="${esc(l?.Name)}" required maxlength="80"></label>
      <div class="row"><label>Latitude<input name="Latitude" id="fLat" value="${esc(l?.Latitude)}" required></label>
      <label>Longitude<input name="Longitude" id="fLng" value="${esc(l?.Longitude)}" required></label></div>
      <button type="button" class="btn sm" id="useLoc" style="margin-top:8px">📍 Use my current location (stand inside the lab)</button>
      <label>Allowed radius (meters)<input name="RadiusMeters" type="number" min="20" max="5000" value="${esc(l?.RadiusMeters || 100)}" required></label>
      <div class="row"><label>Shift start<input name="StartTime" type="time" value="${esc(l?.StartTime)}"></label>
      <label>Shift end<input name="EndTime" type="time" value="${esc(l?.EndTime)}"></label>
      <label>Late after (grace min)<input name="GraceMinutes" type="number" min="0" value="${esc(l?.GraceMinutes || 10)}"></label></div>
      <label>Status<select name="Status"><option>ACTIVE</option><option ${l?.Status === 'INACTIVE' ? 'selected' : ''}>INACTIVE</option></select></label>`,
      async f => {
        await api('lab.save', { LabID: l?.LabID || '', ...f });
        const me = await api('me'); S.user = me.user;   // refresh: a new lab is added to this admin's labs
        toast('Saved'); openTab('labs');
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
const PERM_LABELS = {
  attendance_view: 'View attendance', attendance_edit: 'Correct attendance', staff_manage: 'Manage staff',
  lab_manage: 'Add / edit labs & location',
  roster: 'Roster', payroll: 'Payroll', inventory: 'Inventory', sales: 'Sales', expenses: 'Expenses'
};

async function renderAdmins() {
  const [admins, staff] = await Promise.all([api('user.list', { role: 'ADMIN' }), api('user.list', { role: 'STAFF' })]);
  $('#content').innerHTML = `
    <div class="card">
      <div class="toolbar"><h3 style="flex:1">Lab Admins</h3><button class="btn primary" id="addAdmin">+ Add admin</button></div>
      <div class="table-wrap"><table><thead><tr><th>Name</th><th>Phone</th><th>Manages</th><th>Permissions</th><th>Status</th><th></th></tr></thead><tbody>
      ${admins.map(u => `<tr><td>${esc(u.Name)}</td><td>${esc(u.Phone)}</td>
        <td>${u.ManagedLabs === 'ALL' ? 'All labs' : esc((u.ManagedLabs || '').split(',').filter(Boolean).map(labName).join(', ') || '—')}
          ${u.ManagedStaff ? `<br><span class="muted">+ ${u.ManagedStaff.split(',').length} staff</span>` : ''}</td>
        <td style="white-space:normal;min-width:160px">${esc((u.Permissions || '').split(',').filter(Boolean).map(p => PERM_LABELS[p] || p).join(', ') || '—')}</td>
        <td><span class="chip ${esc(u.Status)}">${esc(u.Status)}</span></td>
        <td class="actions"><button class="btn sm" data-edit="${esc(u.UserID)}">Edit</button>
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
      <fieldset><legend>What can this admin do?</legend>${checks('Permissions', S.allPerms.map(p => [p, PERM_LABELS[p] || p]), sel('Permissions'))}</fieldset>
      <fieldset><legend>Which labs' staff can they access?</legend>${checks('ManagedLabs', [['ALL', 'All labs'], ...S.labs.map(l => [l.LabID, l.Name])], sel('ManagedLabs'))}</fieldset>
      <fieldset><legend>…and/or these individual staff</legend>${checks('ManagedStaff', staff.map(s => [s.UserID, `${s.Name} (${labName(s.LabID)})`]), sel('ManagedStaff'))}</fieldset>
      <label>Status<select name="Status"><option>ACTIVE</option><option ${u?.Status === 'INACTIVE' ? 'selected' : ''}>INACTIVE</option></select></label>
      <label>${u ? 'Reset PIN (leave empty to keep)' : 'Starting PIN (admin must change it)'}
        <input name="pin" type="text" inputmode="numeric" ${u ? '' : 'required'}></label>`,
      async f => { await api('admin.save', { UserID: u?.UserID || '', ...f }); toast('Saved'); openTab('admins'); },
      ['Permissions', 'ManagedLabs', 'ManagedStaff']);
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
