// STEP 12 — The app screens (all text goes through t() for Sinhala / English)
// Menu: Home · Attendance · Profile · Payroll · Admin · Sales · Expenses · Inventory

// SELF-FIX: a phone that still has an OLD index.html in its cache does not load i18n.js.
// Then reload once with a fresh address so the phone gets the new index.html.
(function selfHeal() {
  if (typeof t === 'function') { try { sessionStorage.removeItem('lm_heal'); } catch (e) {} return; }
  let tried = false;
  try { tried = !!sessionStorage.getItem('lm_heal'); sessionStorage.setItem('lm_heal', '1'); } catch (e) {}
  if (!tried) { location.replace(location.pathname + '?v=' + Date.now()); }
  else {
    document.body.innerHTML = '<div style="padding:30px;font:16px system-ui;text-align:center">' +
      '<p>App updated. Please reload.<br>ඇප් එක යාවත්කාලීන විය. කරුණාකර නැවත පූරණය කරන්න.</p>' +
      '<button onclick="location.replace(location.pathname+\'?v=\'+Date.now())" style="padding:12px 24px;font-size:16px">Reload / නැවත පූරණය</button></div>';
  }
  throw new Error('Old cached page, reloading');
})();

const S = { user: null, lab: null, perms: [], features: [], labs: [], info: {}, group: '', sub: '', clockTimer: null, rv: '' };
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const isSuper = () => S.user && S.user.Role === 'SUPER_ADMIN';
const can = p => isSuper() || S.perms.includes(p);
const canAny = list => !list.length || list.some(can);
const roleName = r => t({ SUPER_ADMIN: 'Super Admin', ADMIN: 'Lab Admin', STAFF: 'Staff' }[r] || r);
const timeOf = dt => (dt ? String(dt).slice(11, 16) : '—');
const hrs = m => (m === '' || m == null || isNaN(m) ? '—' : `${Math.floor(m / 60)}${t('h')} ${String(m % 60).padStart(2, '0')}${t('m')}`);
const labName = id => (S.labs.find(l => l.LabID === id) || {}).Name || id || '—';
const pad = n => String(n).padStart(2, '0');
const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (ds, n) => { const d = new Date(ds + 'T12:00:00'); d.setDate(d.getDate() + n); return localDate(d); };
const mondayOf = ds => { const d = new Date(ds + 'T12:00:00'); const w = (d.getDay() + 6) % 7; d.setDate(d.getDate() - w); return localDate(d); };
const SI_DAYS = ['ඉරිදා', 'සඳුදා', 'අඟහරුවාදා', 'බදාදා', 'බ්‍රහස්පතින්දා', 'සිකුරාදා', 'සෙනසුරාදා'];
const SI_DAYS_SHORT = ['ඉරි', 'සඳු', 'අඟ', 'බදා', 'බ්‍රහ', 'සිකු', 'සෙන'];
const SI_MONTHS = ['ජනවාරි', 'පෙබරවාරි', 'මාර්තු', 'අප්‍රේල්', 'මැයි', 'ජූනි', 'ජූලි', 'අගෝස්තු', 'සැප්තැම්බර්', 'ඔක්තෝබර්', 'නොවැම්බර්', 'දෙසැම්බර්'];
/** Date text in the chosen language (own Sinhala names, so it works on every phone). */
function fmtDay(ds, opt = { weekday: 'short', day: 'numeric', month: 'short' }) {
  const d = new Date(ds + 'T12:00:00');
  if (getLang() !== 'si') return d.toLocaleDateString('en-GB', opt);
  const parts = [];
  if (opt.weekday) parts.push(opt.weekday === 'long' ? SI_DAYS[d.getDay()] : SI_DAYS_SHORT[d.getDay()].slice(0, opt.weekday === 'narrow' ? 1 : 9));
  if (opt.month) parts.push(SI_MONTHS[d.getMonth()] + (opt.day ? ' ' + d.getDate() : ''));
  else if (opt.day) parts.push(String(d.getDate()));
  return parts.join(', ');
}
const chip = s => `<span class="chip ${esc(s)}">${esc(t(s))}</span>`;

function show(id) { ['loginView', 'pinView', 'appView'].forEach(v => ($('#' + v).hidden = v !== id)); }
function msg(el, text, type = 'err') { el.textContent = text || ''; el.className = 'msg ' + (text ? type : ''); }
function toast(text, type = 'ok') {
  const el = $('#toast'); el.textContent = text; el.className = 'toast ' + type; el.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => (el.hidden = true), 3500);
}
async function busy(btn, fn) {
  const label = btn.textContent; btn.disabled = true; btn.textContent = t('Please wait…');
  try { return await fn(); } finally { btn.disabled = false; btn.textContent = label; }
}

/* ================= BRANDING (lab name + logo) ================= */
function applyBrand(info) {
  S.info = info || {};
  const name = S.info.name || APP_NAME;
  document.title = name;
  document.querySelectorAll('[data-brand-name]').forEach(e => (e.textContent = name));
  document.querySelectorAll('[data-brand-logo]').forEach(e => {
    e.innerHTML = S.info.logo ? `<img src="${esc(S.info.logo)}" alt="">` : '⚗';
    e.classList.toggle('has-img', !!S.info.logo);
  });
  const contact = [S.info.address, S.info.phone].filter(Boolean).join(' · ');
  $('#loginContact').textContent = contact;
  if (S.info.logo) { let l = document.querySelector('link[rel=icon]'); if (!l) { l = document.createElement('link'); l.rel = 'icon'; document.head.appendChild(l); } l.href = S.info.logo; }
}
async function loadBrand() {
  try { applyBrand(JSON.parse(localStorage.getItem('lm_brand') || 'null')); } catch (e) {}
  try {
    const info = await api('public.info');
    localStorage.setItem('lm_brand', JSON.stringify(info));
    applyBrand(info);
  } catch (e) {}
}

/* ================= LANGUAGE ================= */
function renderLangButtons() {
  document.querySelectorAll('[data-lang-btn]').forEach(b => {
    b.textContent = getLang() === 'si' ? 'English' : 'සිංහල';
    b.onclick = () => { setLang(getLang() === 'si' ? 'en' : 'si'); applyStatic(); renderLangButtons(); if (!$('#appView').hidden) startApp(true); };
  });
}

/* ================= START ================= */
async function boot() {
  applyStatic(); renderLangButtons();
  if (!API_URL || API_URL.includes('PASTE_')) {
    show('loginView'); msg($('#loginMsg'), 'Setup needed: put your Apps Script URL in js/config.js'); return;
  }
  loadBrand();
  if (!localStorage.getItem('lm_token')) return show('loginView');
  try { await loadMe(); } catch (e) { show('loginView'); msg($('#loginMsg'), e.message); }
}

async function loadMe(fromLogin) {
  const me = await api('me');
  S.user = me.user; S.lab = me.lab; S.perms = me.permissions || []; S.features = me.features || []; S.leavePolicy = me.leavePolicy || {};
  if (me.info) { applyBrand(me.info); try { localStorage.setItem('lm_brand', JSON.stringify(me.info)); } catch (e) {} }
  if (S.user.MustChangePin === 'TRUE') return show('pinView');
  try { S.labs = await api('lab.list'); } catch (e) { S.labs = S.lab ? [S.lab] : []; }
  startApp();
  if (fromLogin) showWelcome();
}

function greeting() {
  const h = new Date().getHours();
  return t(h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening');
}

function showWelcome() {
  const w = $('#welcome');
  w.innerHTML = `<div class="welcome-card">
      <div class="logo big" data-brand-logo></div>
      <p class="muted">${esc(greeting())}</p>
      <h2>${esc(t('Welcome, {name}!', { name: S.user.Name }))}</h2>
      <p><b data-brand-name></b></p>
      ${S.info.welcome ? `<p class="muted">${esc(S.info.welcome)}</p>` : ''}
      <button class="btn primary">${esc(t('Continue'))}</button></div>`;
  applyBrand(S.info);
  w.hidden = false;
  const close = () => (w.hidden = true);
  w.querySelector('button').onclick = close;
  setTimeout(close, 3500);
}

$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(e.target), btn = e.target.querySelector('button[type=submit]');
  msg($('#loginMsg'), '');
  try {
    await busy(btn, async () => {
      const r = await api('login', { phone: f.get('phone'), pin: f.get('pin'), deviceId: getDeviceId(), deviceInfo: deviceInfo() });
      localStorage.setItem('lm_token', r.token);
      await loadMe(true);
    });
    e.target.reset();
  } catch (err) { msg($('#loginMsg'), err.message); }
});

$('#pinForm').addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(e.target), btn = e.target.querySelector('button[type=submit]');
  if (f.get('newPin') !== f.get('newPin2')) return msg($('#pinMsg'), t('New PINs do not match.'));
  try {
    await busy(btn, () => api('changePin', { oldPin: f.get('oldPin'), newPin: f.get('newPin') }));
    e.target.reset(); toast(t('PIN changed')); await loadMe(true);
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
    { key: 'roster', label: 'Roster', need: ['roster_view', 'roster_manage'], render: () => renderRoster() },
    { key: 'monthly', label: 'Monthly View', need: ['att_monthly'], render: () => renderMonthly() },
    { key: 'ot', label: 'Over Time', need: ['ot_request', 'ot_approve'], render: () => renderOT() },
    { key: 'reports', label: 'Reports', need: ['att_reports'], render: () => renderReport() }
  ]},
  { key: 'profile', label: 'Profile', icon: '👤', subs: [
    { key: 'summary', label: 'My Attendance Summary', need: ['my_summary'], render: () => renderSummary() },
    { key: 'leavebal', label: 'Leave Balance', need: ['leave_balance'], render: () => renderLeaveBalance() },
    { key: 'payslips', label: 'Payslips', need: ['payslips'], render: () => renderPayslips() },
    { key: 'leavereq', label: 'Leave Request', need: ['leave_request', 'leave_approve'], render: () => renderLeave() },
    { key: 'account', label: 'Account', need: [], render: () => renderAccount() }
  ]},
  { key: 'payroll', label: 'Payroll', icon: '💰', subs: [
    { key: 'pstaff', label: 'Monthly payroll', need: ['payroll_staff'], render: () => renderPayroll() },
    { key: 'paysetup', label: 'Pay Setup', need: ['pay_setup'], render: () => renderPaySetup() }
  ]},
  { key: 'admin', label: 'Admin', icon: '⚙', subs: [
    { key: 'labinfo', label: 'Lab Details', superOnly: true, render: () => renderLabInfo() },
    { key: 'staff', label: 'Staff', need: ['staff_manage'], render: () => renderStaff() },
    { key: 'access', label: 'Staff Access', need: ['access_manage'], render: () => renderAccess() },
    { key: 'labs', label: 'Branches & Centers', need: ['lab_manage'], render: () => renderLabs() },
    { key: 'admins', label: 'Lab Admins', superOnly: true, render: () => renderAdmins() }
  ]},
  { key: 'sales', label: 'Sales', icon: '🧾', subs: [
    { key: 'sales', label: 'Sales', need: ['sales'], render: () => soon('Sales', 'soon.sales') }
  ]},
  { key: 'expenses', label: 'Expenses', icon: '💸', subs: [
    { key: 'expenses', label: 'Expenses', need: ['expenses'], render: () => soon('Expenses', 'soon.expenses') }
  ]},
  { key: 'inventory', label: 'Inventory', icon: '📦', subs: [
    { key: 'inventory', label: 'Inventory', need: ['inventory'], render: () => soon('Inventory', 'soon.inventory') }
  ]}
];

const subAllowed = sub => (sub.superOnly ? isSuper() : canAny(sub.need));
const visibleNav = () => NAV.map(g => ({ ...g, subs: g.subs.filter(subAllowed) })).filter(g => g.subs.length);

function startApp(keepPlace) {
  show('appView');
  $('#whoName').textContent = S.user.Name;
  $('#whoRole').textContent = roleName(S.user.Role);
  const nav = visibleNav();
  $('#tabs').innerHTML = nav.map(g => `<button data-group="${g.key}"><span>${g.icon}</span> ${esc(t(g.label))}</button>`).join('');
  $('#tabs').onclick = e => { const b = e.target.closest('button[data-group]'); if (b) go(b.dataset.group); };
  $('#subtabs').onclick = e => { const b = e.target.closest('button[data-sub]'); if (b) go(S.group, b.dataset.sub); };
  if (keepPlace && S.group) return go(S.group, S.sub);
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
  $('#subtabs').innerHTML = g.subs.map(x => `<button data-sub="${x.key}" class="${x.key === sub.key ? 'active' : ''}">${esc(t(x.label))}</button>`).join('');
  clearInterval(S.clockTimer);
  $('#content').innerHTML = `<div class="loading">${esc(t('Loading…'))}</div>`;
  sub.render().catch(err => ($('#content').innerHTML = `<div class="card"><p class="msg err">${esc(err.message)}</p></div>`));
}
const refresh = () => go(S.group, S.sub);

async function soon(title, textKey) {
  $('#content').innerHTML = `<div class="card soon"><div class="soon-icon">🚧</div><h3>${esc(t(title))}</h3>
    <p class="muted">${esc(t(textKey))}</p><p><span class="chip">${esc(t('Coming in the next update'))}</span></p></div>`;
}

/* ================= HOME: CHECK IN / OUT ================= */
const dutyChips = list => (list && list.length
  ? list.map(b => b.Type === 'DUTY' ? `<span class="duty">${esc(b.Start)}–${esc(b.End)}</span>` : chip(b.Type)).join(' ')
  : `<span class="muted">${esc(t('Not set'))}</span>`);

async function renderCheckin() {
  const d = await api('att.today');
  const lab = d.lab, open = d.open, sessions = d.sessions || [];
  const worked = sessions.reduce((s, r) => s + Number(r.WorkedMinutes || 0), 0);
  let action = '';
  if (!lab) action = `<p class="msg err">${esc(t('You are not linked to a branch yet. Ask your admin.'))}</p>`;
  else if (open) action = `<button id="checkBtn" class="btn primary big-btn out" data-kind="out">🏁 ${esc(t('Check Out'))}</button>`;
  else action = `<button id="checkBtn" class="btn primary big-btn" data-kind="in">✅ ${esc(t(sessions.length ? 'Check In again' : 'Check In'))}</button>`;

  $('#content').innerHTML = `
    <div class="card hello">
      <div><p class="muted">${esc(greeting())}</p><h2>${esc(S.user.Name)}</h2></div>
      <div class="logo" data-brand-logo></div>
    </div>
    <div class="card">
      <p class="muted">${esc(lab ? lab.Name : '—')} · ${esc(fmtDay(d.date, { weekday: 'long', day: 'numeric', month: 'long' }))}</p>
      <div class="clock" id="clock"></div>
      <p>${esc(t('Today\'s duty'))}: ${dutyChips(d.duty)}</p>
      <div class="stats">
        <div class="stat">${esc(t('Check in'))}<b>${timeOf(sessions[0] && sessions[0].CheckIn)}</b></div>
        <div class="stat">${esc(t('Check out'))}<b>${timeOf(!open && sessions.length ? sessions[sessions.length - 1].CheckOut : '')}</b></div>
        <div class="stat">${esc(t('Worked today'))}<b>${hrs(worked)}</b></div>
      </div>
      ${sessions.length > 1 ? `<p class="muted">${esc(t('Sessions'))}: ${sessions.map(s => `${timeOf(s.CheckIn)}–${timeOf(s.CheckOut)}`).join(' · ')}</p>` : ''}
      ${action}
      <p id="checkMsg" class="msg"></p>
      <p class="muted small">${esc(t('Your location is checked only when you press the button. You must be inside the branch area.'))}</p>
    </div>`;
  applyBrand(S.info);
  const tick = () => { const c = $('#clock'); if (c) c.textContent = new Date().toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', second: '2-digit' }); };
  tick(); S.clockTimer = setInterval(tick, 1000);
  const btn = $('#checkBtn');
  if (btn) btn.onclick = () => doCheck(btn);
}

function historyTable(list) {
  if (!list || !list.length) return `<p class="muted">${esc(t('No records.'))}</p>`;
  return `<div class="table-wrap"><table><thead><tr><th>${esc(t('Date'))}</th><th>${esc(t('In'))}</th><th>${esc(t('Out'))}</th><th>${esc(t('Worked'))}</th><th>${esc(t('Status'))}</th></tr></thead><tbody>
    ${list.map(r => `<tr><td>${esc(fmtDay(r.Date))}</td><td>${timeOf(r.CheckIn)}</td><td>${timeOf(r.CheckOut)}</td>
      <td>${hrs(r.WorkedMinutes === '' ? '' : Number(r.WorkedMinutes))}</td><td>${chip(r.Status)}</td></tr>`).join('')}
    </tbody></table></div>`;
}

async function doCheck(btn) {
  const kind = btn.dataset.kind, m = $('#checkMsg');
  btn.disabled = true;
  try {
    msg(m, '📍 ' + t('Getting your location…'), 'ok');
    const loc = await getLocation();
    msg(m, t('Checking…'), 'ok');
    await api(kind === 'in' ? 'att.checkIn' : 'att.checkOut', { ...loc, deviceId: getDeviceId(), deviceInfo: deviceInfo() });
    toast(t(kind === 'in' ? 'Checked in ✔' : 'Checked out ✔'));
    refresh();
  } catch (err) { msg(m, err.message); btn.disabled = false; }
}

/* ================= ATTENDANCE > ROSTER ================= */
const REQ_STATUS = { PENDING_COLLEAGUE: 'Waiting for colleague', PENDING_ADMIN: 'Waiting for approval', APPROVED: 'Approved',
  REJECTED: 'Rejected', DECLINED: 'Colleague declined', CANCELLED: 'Cancelled' };
const reqChip = s => `<span class="chip ${s.indexOf('PENDING') === 0 ? 'LATE' : s === 'APPROVED' ? 'PRESENT' : 'ABSENT'}">${esc(t(REQ_STATUS[s] || s))}</span>`;
const txtBlocks = list => (list && list.length ? list.map(x => (/^\d/.test(x) ? x : t(x))).join(', ') : t('Not set'));

async function renderRoster() {
  const views = [];
  if (can('roster_view')) views.push(['mine', 'My Duty'], ['team', 'Team Roster']);
  if (can('roster_manage')) views.push(['plan', 'Planner'], ['shifts', 'Duty Times'], ['requests', 'Requests']);
  if (!views.some(v => v[0] === S.rv)) S.rv = views[0][0];
  const seg = views.length > 1 ? `<div class="seg">${views.map(([k, l]) => `<button data-rv="${k}" class="${k === S.rv ? 'active' : ''}">${esc(t(l))}</button>`).join('')}</div>` : '';
  $('#content').innerHTML = seg + `<div id="rvBox"><div class="loading">${esc(t('Loading…'))}</div></div>`;
  $('#content').querySelectorAll('[data-rv]').forEach(b => (b.onclick = () => { S.rv = b.dataset.rv; renderRoster(); }));
  const fn = { mine: rosterMine, team: rosterTeam, plan: rosterPlan, shifts: rosterShifts, requests: rosterRequests }[S.rv];
  try { await fn(); } catch (err) { $('#rvBox').innerHTML = `<div class="card"><p class="msg err">${esc(err.message)}</p></div>`; }
}

const shiftOptions = (shifts, sel, withCustom = true) =>
  shifts.filter(s => s.Status === 'ACTIVE').map(s => `<option value="${esc(s.ShiftID)}" ${s.ShiftID === sel ? 'selected' : ''}>${esc(s.Name)} (${esc(s.Start)}–${esc(s.End)})</option>`).join('')
  + (withCustom ? `<option value="" ${!sel ? 'selected' : ''}>${esc(t('Custom time'))}</option>` : '');

/* --- staff: my duty --- */
async function rosterMine() {
  const d = await api('roster.mine');
  const byDate = {};
  d.entries.forEach(e => (byDate[e.Date] = byDate[e.Date] || []).push(e));
  const color = id => (d.shifts.find(s => s.ShiftID === id) || {}).Color || '#0f766e';
  const days = Array.from({ length: 21 }, (_, i) => addDays(d.from, i));
  const canReq = can('roster_request');
  $('#rvBox').innerHTML = `
    ${d.incoming.length ? `<div class="card attention"><h3>🔁 ${esc(t('Swap requests to you'))}</h3>
      ${d.incoming.map(r => `<div class="req"><b>${esc(r.Name)}</b> · ${esc(fmtDay(r.Date))}<br>
        <span class="muted">${esc(t('Their duty'))}: ${esc(txtBlocks(r.current))} · ${esc(t('Your duty'))}: ${esc(txtBlocks(r.swapCurrent))}</span><br>
        <span class="muted">${esc(t('Reason'))}: ${esc(r.Reason)}</span>
        <div class="row-btns"><button class="btn sm primary" data-acc="${esc(r.ReqID)}">${esc(t('Accept'))}</button>
        <button class="btn sm danger" data-dec="${esc(r.ReqID)}">${esc(t('Decline'))}</button></div></div>`).join('')}</div>` : ''}
    <div class="card"><h3>${esc(t('My Duty'))}</h3>
      <div class="daylist">${days.map(ds => {
        const list = (byDate[ds] || []).sort((a, b) => String(a.Start).localeCompare(String(b.Start)));
        const blocks = list.length ? list.map(b => b.Type === 'DUTY'
          ? `<span class="duty" style="--c:${esc(color(b.ShiftID))}">${esc(b.Start)}–${esc(b.End)}</span>` : chip(b.Type)).join(' ')
          : `<span class="muted">${esc(t('Not set'))}</span>`;
        return `<div class="dayrow ${ds === d.today ? 'today' : ''} ${ds < d.today ? 'past' : ''}">
          <div class="dname">${esc(fmtDay(ds))}</div><div class="dblocks">${blocks}</div>
          ${canReq && ds >= d.today ? `<button class="btn sm" data-req="${ds}">${esc(t('Request change'))}</button>` : ''}</div>`;
      }).join('')}</div></div>
    <div class="card"><h3>${esc(t('My requests'))}</h3>
      ${d.myRequests.length ? d.myRequests.map(r => `<div class="req">${reqChip(r.Status)} <b>${esc(fmtDay(r.Date))}</b> ·
        ${esc(r.Kind === 'SWAP' ? t('Swap with {name}', { name: r.SwapName }) : r.NewType === 'OFF' ? t('Day off') : `${r.NewStart}–${r.NewEnd}`)}
        <br><span class="muted">${esc(r.Reason)}${r.DecisionNote ? ' · ' + esc(r.DecisionNote) : ''}</span>
        ${r.Status.indexOf('PENDING') === 0 ? `<div class="row-btns"><button class="btn sm danger" data-cancel="${esc(r.ReqID)}">${esc(t('Cancel request'))}</button></div>` : ''}</div>`).join('')
        : `<p class="muted">${esc(t('No requests.'))}</p>`}</div>`;

  const act = async (fn, okMsg) => { try { await fn(); toast(t(okMsg)); rosterMine(); } catch (e) { toast(e.message, 'err'); } };
  $('#rvBox').querySelectorAll('[data-acc]').forEach(b => (b.onclick = () => act(() => api('duty.respond', { ReqID: b.dataset.acc, accept: true }), 'Accepted. Waiting for manager approval.')));
  $('#rvBox').querySelectorAll('[data-dec]').forEach(b => (b.onclick = () => act(() => api('duty.respond', { ReqID: b.dataset.dec, accept: false }), 'Declined')));
  $('#rvBox').querySelectorAll('[data-cancel]').forEach(b => (b.onclick = () => act(() => api('duty.cancel', { ReqID: b.dataset.cancel }), 'Request cancelled')));
  $('#rvBox').querySelectorAll('[data-req]').forEach(b => (b.onclick = () => dutyRequestForm(b.dataset.req, byDate[b.dataset.req] || [], d.shifts)));
}

function dutyRequestForm(date, current, shifts) {
  openModal(t('Request change') + ' – ' + fmtDay(date), `
    <p class="muted">${esc(t('Your duty'))}: ${dutyChips(current)}</p>
    <label>${esc(t('What do you want?'))}<select name="Kind" id="rqKind">
      <option value="CHANGE">${esc(t('Change my duty time / day off'))}</option>
      <option value="SWAP">${esc(t('Swap duty with a colleague'))}</option></select></label>
    <div id="rqChange">
      <label>${esc(t('New duty'))}<select name="NewType" id="rqType">
        <option value="DUTY">${esc(t('Duty'))}</option><option value="OFF">${esc(t('Day off'))}</option></select></label>
      <div id="rqDuty"><label>${esc(t('Duty time'))}<select name="NewShiftID" id="rqShift">${shiftOptions(shifts, shifts[0] && shifts[0].ShiftID)}</select></label>
        <div class="row" id="rqCustom"><label>${esc(t('Start'))}<input type="time" name="NewStart"></label><label>${esc(t('End'))}<input type="time" name="NewEnd"></label></div></div>
    </div>
    <div id="rqSwap" hidden><label>${esc(t('Colleague'))}<select name="SwapUserID" id="rqWho"><option value="">${esc(t('Loading…'))}</option></select></label></div>
    <label>${esc(t('Reason'))}<input name="Reason" maxlength="200" required></label>`,
    async f => {
      const data = { Date: date, Kind: f.Kind, Reason: f.Reason };
      if (f.Kind === 'SWAP') { if (!f.SwapUserID) throw new Error(t('Choose a colleague.')); data.SwapUserID = f.SwapUserID; }
      else { data.NewType = f.NewType; data.NewShiftID = f.NewShiftID; if (!f.NewShiftID) { data.NewStart = f.NewStart; data.NewEnd = f.NewEnd; } }
      await api('duty.request', data);
      toast(t(f.Kind === 'SWAP' ? 'Sent to your colleague' : 'Request sent for approval'));
      rosterMine();
    });
  const sync = () => {
    const swap = $('#rqKind').value === 'SWAP';
    $('#rqChange').hidden = swap; $('#rqSwap').hidden = !swap;
    $('#rqDuty').hidden = $('#rqType').value !== 'DUTY';
    $('#rqCustom').hidden = !!$('#rqShift').value;
  };
  ['#rqKind', '#rqType', '#rqShift'].forEach(s => ($(s).onchange = sync)); sync();
  let loaded = false;
  $('#rqKind').addEventListener('change', async () => {
    if (loaded || $('#rqKind').value !== 'SWAP') return; loaded = true;
    try {
      const list = await api('roster.swapCandidates', { Date: date });
      $('#rqWho').innerHTML = `<option value="">${esc(t('Select…'))}</option>` +
        list.map(c => `<option value="${esc(c.UserID)}">${esc(c.Name)} – ${esc(txtBlocks(c.blocks))}</option>`).join('');
    } catch (e) { msg($('#modalMsg'), e.message); }
  });
}

/* --- staff: team roster (all staff of a branch, no admins, duty times only) --- */
async function rosterTeam(from = mondayOf(localDate()), labId = '') {
  const d = await api('roster.team', { from, LabID: labId });
  const days = Array.from({ length: 7 }, (_, i) => addDays(d.from, i));
  const color = id => (d.shifts.find(s => s.ShiftID === id) || {}).Color || '#0f766e';
  const cell = (u, ds) => {
    const list = d.entries.filter(e => e.UserID === u.UserID && e.Date === ds).sort((a, b) => String(a.Start).localeCompare(String(b.Start)));
    return `<td class="${ds === d.today ? 'today' : ''} ${u.UserID === S.user.UserID ? 'me' : ''}">${list.length ? list.map(b => b.Type === 'DUTY'
      ? `<span class="duty" style="--c:${esc(color(b.ShiftID))}">${esc(b.Start)}–${esc(b.End)}</span>` : chip(b.Type)).join('') : '<span class="plus">·</span>'}</td>`;
  };
  $('#rvBox').innerHTML = `<div class="card">
    <div class="toolbar">
      <button class="btn sm" id="tPrev">◀</button>
      <label>${esc(t('Week starting'))}<input type="date" id="tFrom" value="${esc(d.from)}"></label>
      <button class="btn sm" id="tNext">▶</button>
      <label>${esc(t('Branch / Center'))}<select id="tLab">${d.labs.map(l => `<option value="${esc(l.LabID)}" ${l.LabID === d.LabID ? 'selected' : ''}>${esc(l.Name)}</option>`).join('')}</select></label>
    </div>
    <div class="table-wrap"><table class="planner"><thead><tr><th class="sticky">${esc(t('Name'))}</th>
      ${days.map(ds => `<th class="${ds === d.today ? 'today' : ''}">${esc(fmtDay(ds, { weekday: 'short' }))}<br><span class="muted">${esc(fmtDay(ds, { day: 'numeric', month: 'short' }))}</span></th>`).join('')}</tr></thead>
      <tbody>${d.users.map(u => `<tr><td class="sticky">${esc(u.Name)}${u.UserID === S.user.UserID ? ` <span class="chip">${esc(t('You'))}</span>` : ''}</td>${days.map(ds => cell(u, ds)).join('')}</tr>`).join('')
        || `<tr><td colspan="8" class="muted">${esc(t('No staff.'))}</td></tr>`}</tbody></table></div></div>`;
  const reload = f => rosterTeam(mondayOf(f), $('#tLab').value).catch(e => toast(e.message, 'err'));
  $('#tFrom').onchange = () => reload($('#tFrom').value);
  $('#tLab').onchange = () => reload(d.from);
  $('#tPrev').onclick = () => reload(addDays(d.from, -7));
  $('#tNext').onclick = () => reload(addDays(d.from, 7));
}

/* --- manager: planner --- */
async function rosterPlan(from = mondayOf(localDate()), labId = '') {
  const d = await api('roster.range', { from, days: 7, LabID: labId });
  const days = Array.from({ length: 7 }, (_, i) => addDays(d.from, i));
  const color = id => (d.shifts.find(s => s.ShiftID === id) || {}).Color || '#0f766e';
  const cell = (u, ds) => {
    const list = d.entries.filter(e => e.UserID === u.UserID && e.Date === ds).sort((a, b) => String(a.Start).localeCompare(String(b.Start)));
    return `<td class="pcell ${ds === d.today ? 'today' : ''}" data-u="${esc(u.UserID)}" data-d="${ds}">${list.length ? list.map(b => b.Type === 'DUTY'
      ? `<span class="duty" style="--c:${esc(color(b.ShiftID))}">${esc(b.Start)}–${esc(b.End)}</span>` : chip(b.Type)).join('') : '<span class="plus">+</span>'}</td>`;
  };
  $('#rvBox').innerHTML = `<div class="card">
    <div class="toolbar">
      <button class="btn sm" id="pPrev">◀</button>
      <label>${esc(t('Week starting'))}<input type="date" id="pFrom" value="${esc(d.from)}"></label>
      <button class="btn sm" id="pNext">▶</button>
      <label>${esc(t('Branch / Center'))}<select id="pLab"><option value="">${esc(t('All my branches'))}</option>
        ${S.labs.map(l => `<option value="${esc(l.LabID)}" ${l.LabID === labId ? 'selected' : ''}>${esc(l.Name)}</option>`).join('')}</select></label>
      <button class="btn sm" id="pCopy">📋 ${esc(t('Copy to next week'))}</button>
    </div>
    <p class="muted small">${esc(t('Tap a box to set duty. One day can have up to 3 duties (split duty), or Off / Leave.'))}</p>
    <div class="table-wrap"><table class="planner"><thead><tr><th class="sticky">${esc(t('Name'))}</th>
      ${days.map(ds => `<th class="${ds === d.today ? 'today' : ''}">${esc(fmtDay(ds, { weekday: 'short' }))}<br><span class="muted">${esc(fmtDay(ds, { day: 'numeric', month: 'short' }))}</span></th>`).join('')}</tr></thead>
      <tbody>${d.users.map(u => `<tr><td class="sticky">${esc(u.Name)}<br><span class="muted">${esc(labName(u.LabID))}</span></td>${days.map(ds => cell(u, ds)).join('')}</tr>`).join('')
        || `<tr><td colspan="8" class="muted">${esc(t('No staff.'))}</td></tr>`}</tbody></table></div>
    ${d.shifts.length ? '' : `<p class="msg err">${esc(t('Add duty times first (Duty Times tab).'))}</p>`}
  </div>`;
  const reload = (f = $('#pFrom').value) => rosterPlan(mondayOf(f), $('#pLab').value).catch(e => toast(e.message, 'err'));
  $('#pFrom').onchange = () => reload();
  $('#pLab').onchange = () => reload();
  $('#pPrev').onclick = () => reload(addDays(d.from, -7));
  $('#pNext').onclick = () => reload(addDays(d.from, 7));
  $('#pCopy').onclick = async e => {
    if (!confirm(t('Copy this week to next week? Only empty days are filled.'))) return;
    try { const r = await busy(e.target, () => api('roster.copyWeek', { from: d.from, to: addDays(d.from, 7), LabID: labId })); toast(t('{n} duties copied', { n: r.added })); reload(addDays(d.from, 7)); }
    catch (err) { toast(err.message, 'err'); }
  };
  $('#rvBox').querySelectorAll('.pcell').forEach(td => (td.onclick = () => {
    const u = d.users.find(x => x.UserID === td.dataset.u);
    const list = d.entries.filter(e => e.UserID === u.UserID && e.Date === td.dataset.d);
    dayEditor(u, td.dataset.d, list, d.shifts, () => reload(d.from));
  }));
}

function dayEditor(u, date, list, shifts, done) {
  const type = list.length ? list[0].Type : 'DUTY';
  const duty = list.filter(b => b.Type === 'DUTY');
  const matches = b => { const s = b && shifts.find(x => x.ShiftID === b.ShiftID); return s && s.Start === b.Start && s.End === b.End ? s.ShiftID : ''; };
  const blockRow = (b, i) => `<div class="block" data-i="${i}">
      <select class="bShift">${shiftOptions(shifts, b ? matches(b) : (shifts[0] && shifts[0].ShiftID))}</select>
      <input type="time" class="bStart" value="${esc(b ? b.Start : '')}"><span>–</span><input type="time" class="bEnd" value="${esc(b ? b.End : '')}">
      <button type="button" class="icon-btn bDel" title="${esc(t('Remove'))}">✕</button></div>`;
  openModal(`${u.Name} – ${fmtDay(date)}`, `
    <label>${esc(t('This day'))}<select name="Type" id="dType">
      <option value="DUTY" ${type === 'DUTY' ? 'selected' : ''}>${esc(t('Duty'))}</option>
      <option value="OFF" ${type === 'OFF' ? 'selected' : ''}>${esc(t('OFF'))}</option>
      <option value="LEAVE" ${type === 'LEAVE' ? 'selected' : ''}>${esc(t('LEAVE'))}</option>
      <option value="CLEAR">${esc(t('Clear (no plan)'))}</option></select></label>
    <div id="dBlocks">${(duty.length ? duty : [null]).map(blockRow).join('')}</div>
    <button type="button" class="btn sm" id="dAdd">+ ${esc(t('Add another duty (split duty)'))}</button>
    <p class="muted small">${esc(t('Pick a duty time, or choose Custom time and type the times. Night duty: end time can be next morning.'))}</p>`,
    async f => {
      let blocks = [];
      if (f.Type === 'OFF' || f.Type === 'LEAVE') blocks = [{ Type: f.Type }];
      else if (f.Type === 'DUTY') blocks = [...$('#dBlocks').querySelectorAll('.block')].map(r => ({
        Type: 'DUTY', ShiftID: r.querySelector('.bShift').value, Start: r.querySelector('.bStart').value, End: r.querySelector('.bEnd').value
      }));
      await api('roster.saveDay', { UserID: u.UserID, Date: date, blocks });
      toast(t('Saved')); done();
    });
  const fill = (r, overwrite) => {   // picking a duty time fills its times
    const s = shifts.find(x => x.ShiftID === r.querySelector('.bShift').value);
    if (s && (overwrite || !r.querySelector('.bStart').value)) { r.querySelector('.bStart').value = s.Start; r.querySelector('.bEnd').value = s.End; }
    r.querySelector('.bStart').readOnly = !!s; r.querySelector('.bEnd').readOnly = !!s;
  };
  const bind = () => $('#dBlocks').querySelectorAll('.block').forEach(r => {
    r.querySelector('.bShift').onchange = () => fill(r, true);
    r.querySelector('.bDel').onclick = () => { if ($('#dBlocks').children.length > 1) r.remove(); };
    if (!r.dataset.bound) { r.dataset.bound = 1; fill(r, false); }
  });
  bind();
  const sync = () => { const duty = $('#dType').value === 'DUTY'; $('#dBlocks').hidden = !duty; $('#dAdd').hidden = !duty; };
  $('#dType').onchange = sync; sync();
  $('#dAdd').onclick = () => {
    if ($('#dBlocks').children.length >= 3) return toast(t('Maximum 3 duties per day.'), 'err');
    $('#dBlocks').insertAdjacentHTML('beforeend', blockRow(null, $('#dBlocks').children.length)); bind();
  };
}

/* --- manager: duty times --- */
async function rosterShifts() {
  const list = await api('shift.list');
  $('#rvBox').innerHTML = `<div class="card">
    <div class="toolbar"><h3 style="flex:1">${esc(t('Duty Times'))}</h3><button class="btn primary" id="addShift">+ ${esc(t('Add duty time'))}</button></div>
    <p class="muted small">${esc(t('Set each duty time once (e.g. Morning 07:00–13:00). Then use it in the Planner.'))}</p>
    <div class="table-wrap"><table><thead><tr><th>${esc(t('Name'))}</th><th>${esc(t('Time'))}</th><th>${esc(t('Branch / Center'))}</th><th>${esc(t('Status'))}</th><th></th></tr></thead><tbody>
    ${list.map(s => `<tr><td><span class="dot" style="background:${esc(s.Color)}"></span> ${esc(s.Name)}</td><td>${esc(s.Start)}–${esc(s.End)}</td>
      <td>${esc(s.LabID ? labName(s.LabID) : t('All branches'))}</td><td>${chip(s.Status)}</td>
      <td><button class="btn sm" data-sh="${esc(s.ShiftID)}">${esc(t('Edit'))}</button></td></tr>`).join('') || `<tr><td colspan="5" class="muted">${esc(t('No duty times yet.'))}</td></tr>`}
    </tbody></table></div></div>`;
  const form = s => openModal(s ? t('Edit') + ' ' + s.Name : t('Add duty time'), `
    <label>${esc(t('Name'))}<input name="Name" value="${esc(s?.Name)}" required maxlength="40" placeholder="${esc(t('e.g. Morning'))}"></label>
    <div class="row"><label>${esc(t('Start'))}<input type="time" name="Start" value="${esc(s?.Start)}" required></label>
      <label>${esc(t('End'))}<input type="time" name="End" value="${esc(s?.End)}" required></label>
      <label>${esc(t('Colour'))}<input type="color" name="Color" value="${esc(s?.Color || '#0f766e')}"></label></div>
    <label>${esc(t('Branch / Center'))}<select name="LabID"><option value="">${esc(t('All branches'))}</option>
      ${S.labs.map(l => `<option value="${esc(l.LabID)}" ${s?.LabID === l.LabID ? 'selected' : ''}>${esc(l.Name)}</option>`).join('')}</select></label>
    <label>${esc(t('Status'))}<select name="Status"><option value="ACTIVE">${esc(t('ACTIVE'))}</option><option value="INACTIVE" ${s?.Status === 'INACTIVE' ? 'selected' : ''}>${esc(t('INACTIVE'))}</option></select></label>`,
    async f => { await api('shift.save', { ShiftID: s?.ShiftID || '', ...f }); toast(t('Saved')); rosterShifts(); });
  $('#addShift').onclick = () => form(null);
  $('#rvBox').querySelectorAll('[data-sh]').forEach(b => (b.onclick = () => form(list.find(s => s.ShiftID === b.dataset.sh))));
}

/* --- manager: requests --- */
async function rosterRequests(status = 'PENDING') {
  const list = await api('duty.list', { status });
  $('#rvBox').innerHTML = `<div class="card">
    <div class="toolbar"><h3 style="flex:1">${esc(t('Duty change requests'))}</h3>
      <label>${esc(t('Show'))}<select id="rqFilter"><option value="PENDING">${esc(t('Pending'))}</option><option value="ALL" ${status === 'ALL' ? 'selected' : ''}>${esc(t('All'))}</option></select></label></div>
    ${list.length ? list.map(r => `<div class="req">${reqChip(r.Status)} <b>${esc(r.Name)}</b> · ${esc(fmtDay(r.Date))}<br>
      ${r.Kind === 'SWAP'
        ? `🔁 ${esc(t('Swap with {name}', { name: r.SwapName }))}<br><span class="muted">${esc(r.Name)}: ${esc(txtBlocks(r.current))} ⇄ ${esc(r.SwapName)}: ${esc(txtBlocks(r.swapCurrent))}</span>`
        : `✏ ${esc(txtBlocks(r.current))} → <b>${esc(r.NewType === 'OFF' ? t('Day off') : `${r.NewStart}–${r.NewEnd}`)}</b>`}
      <br><span class="muted">${esc(t('Reason'))}: ${esc(r.Reason)}${r.DecidedBy ? ' · ' + esc(r.DecidedBy) : ''}${r.DecisionNote ? ': ' + esc(r.DecisionNote) : ''}</span>
      ${r.Status === 'PENDING_ADMIN' ? `<div class="row-btns"><button class="btn sm primary" data-ok="${esc(r.ReqID)}">${esc(t('Approve'))}</button>
        <button class="btn sm danger" data-no="${esc(r.ReqID)}">${esc(t('Reject'))}</button></div>` : ''}</div>`).join('')
      : `<p class="muted">${esc(t('No requests.'))}</p>`}</div>`;
  $('#rqFilter').onchange = e => rosterRequests(e.target.value).catch(err => toast(err.message, 'err'));
  const decide = async (id, approve) => {
    const note = approve ? '' : (prompt(t('Reason for rejecting (optional)')) || '');
    try { await api('duty.decide', { ReqID: id, approve, note }); toast(t(approve ? 'Approved. Roster updated.' : 'Rejected')); rosterRequests(status); }
    catch (e) { toast(e.message, 'err'); }
  };
  $('#rvBox').querySelectorAll('[data-ok]').forEach(b => (b.onclick = () => decide(b.dataset.ok, true)));
  $('#rvBox').querySelectorAll('[data-no]').forEach(b => (b.onclick = () => decide(b.dataset.no, false)));
}

/* ================= ATTENDANCE > REPORTS ================= */
async function renderReport(date = localDate(), labId = '') {
  const d = await api('att.report', { Date: date, LabID: labId });
  const s = d.summary, editable = can('att_edit');
  $('#content').innerHTML = `
    <div class="card">
      <div class="toolbar">
        <label>${esc(t('Date'))}<input type="date" id="repDate" value="${esc(d.date)}"></label>
        <label>${esc(t('Branch / Center'))}<select id="repLab"><option value="">${esc(t('All my branches'))}</option>
          ${S.labs.map(l => `<option value="${esc(l.LabID)}" ${l.LabID === labId ? 'selected' : ''}>${esc(l.Name)}</option>`).join('')}</select></label>
      </div>
      <div class="stats">
        <div class="stat">${esc(t('Staff'))}<b>${s.total}</b></div>
        <div class="stat">${esc(t('PRESENT'))}<b style="color:var(--ok)">${s.PRESENT || 0}</b></div>
        <div class="stat">${esc(t('LATE'))}<b style="color:var(--warn)">${s.LATE || 0}</b></div>
        <div class="stat">${esc(t('ABSENT'))}<b style="color:var(--danger)">${s.ABSENT || 0}</b></div>
        <div class="stat">${esc(t('OFF'))} / ${esc(t('LEAVE'))}<b>${(s.OFF || 0) + (s.LEAVE || 0)}</b></div>
      </div>
      <div class="table-wrap"><table><thead><tr><th>${esc(t('Name'))}</th><th>${esc(t('Duty'))}</th><th>${esc(t('In'))}</th><th>${esc(t('Out'))}</th><th>${esc(t('Worked'))}</th><th>${esc(t('Distance'))}</th><th>${esc(t('Status'))}</th><th>${esc(t('Note'))}</th>${editable ? '<th></th>' : ''}</tr></thead><tbody>
      ${d.rows.map(r => `<tr><td>${esc(r.Name)}<br><span class="muted">${esc(r.LabName)}</span></td><td>${esc(txtBlocks(r.Duty ? r.Duty.split(', ') : []))}</td>
        <td>${timeOf(r.CheckIn)}</td><td>${timeOf(r.CheckOut)}${r.Sessions > 1 ? ` <span class="muted">(${r.Sessions}×)</span>` : ''}</td>
        <td>${hrs(r.WorkedMinutes === '' ? '' : Number(r.WorkedMinutes))}</td><td>${r.Distance !== '' ? esc(r.Distance) + ' m' : '—'}</td>
        <td>${chip(r.Status)}</td><td>${esc(r.Note)}</td>
        ${editable ? `<td><button class="btn sm" data-edit="${esc(r.UserID)}">${esc(t('Edit'))}</button></td>` : ''}</tr>`).join('') || `<tr><td colspan="9" class="muted">${esc(t('No staff.'))}</td></tr>`}
      </tbody></table></div>
    </div>`;
  $('#repDate').onchange = $('#repLab').onchange = () => renderReport($('#repDate').value, $('#repLab').value).catch(e => toast(e.message, 'err'));
  $('#content').querySelectorAll('[data-edit]').forEach(b => (b.onclick = () => {
    const r = d.rows.find(x => x.UserID === b.dataset.edit);
    openModal(`${t('Edit attendance')} – ${r.Name}`, `
      <label>${esc(t('Date'))}<input name="Date" type="date" value="${esc(d.date)}" required></label>
      <div class="row"><label>${esc(t('Check in'))}<input name="CheckIn" type="time" value="${r.CheckIn ? timeOf(r.CheckIn) : ''}" required></label>
      <label>${esc(t('Check out'))}<input name="CheckOut" type="time" value="${r.CheckOut ? timeOf(r.CheckOut) : ''}"></label></div>
      <label>${esc(t('Reason (required)'))}<input name="Note" maxlength="200" required placeholder="${esc(t('e.g. forgot to check out'))}"></label>
      ${r.Sessions > 1 ? `<p class="muted small">${esc(t('This changes the first check-in of the day.'))}</p>` : ''}`,
      async f => { await api('att.adjust', { UserID: r.UserID, ...f }); toast(t('Saved')); renderReport(d.date, labId); });
  }));
}

/* ================= ADMIN > LAB DETAILS (Super Admin) ================= */
async function renderLabInfo() {
  const i = S.info || {};
  let logo = i.logo || '';
  $('#content').innerHTML = `<form class="card" id="infoForm">
    <h3>${esc(t('Lab Details'))}</h3>
    <p class="muted small">${esc(t('Shown on the login page and at the top of the app.'))}</p>
    <div class="logo-edit"><div class="logo big" id="logoPrev"></div>
      <div><label class="btn sm" style="margin:0">📷 ${esc(t('Choose logo'))}<input type="file" id="logoFile" accept="image/*" hidden></label>
      <button type="button" class="btn sm danger" id="logoDel">${esc(t('Remove logo'))}</button></div></div>
    <label>${esc(t('Laboratory name'))}<input name="LAB_NAME" value="${esc(i.name && i.name !== APP_NAME ? i.name : '')}" required maxlength="80"></label>
    <label>${esc(t('Address'))}<input name="ADDRESS" value="${esc(i.address)}" maxlength="200"></label>
    <div class="row"><label>${esc(t('Telephone'))}<input name="PHONE" type="tel" value="${esc(i.phone)}" maxlength="40"></label>
      <label>${esc(t('Email'))}<input name="EMAIL" type="email" value="${esc(i.email)}" maxlength="80"></label></div>
    <label>${esc(t('Welcome message after login (optional)'))}<input name="WELCOME" value="${esc(i.welcome)}" maxlength="200" placeholder="${esc(t('e.g. Have a great day at work!'))}"></label>
    <button class="btn primary block">${esc(t('Save'))}</button><p class="msg" id="infoMsg"></p></form>
  <form class="card" id="policyForm">
    <h3>${esc(t('Leave rules'))}</h3>
    <p class="muted small">${esc(t('policy.note'))}</p>
    <div class="row"><label>${esc(t('Medical leave per year (extra, optional)'))}<input name="LEAVE_MEDICAL" type="number" min="0" max="60" value="${esc(S.leavePolicy.medical ?? 0)}"></label>
      <label>${esc(t('Maternity leave (working days)'))}<input name="LEAVE_MATERNITY" type="number" min="84" max="200" value="${esc(S.leavePolicy.maternity ?? 84)}"></label></div>
    <button class="btn primary block">${esc(t('Save'))}</button><p class="msg" id="polMsg"></p></form>`;
  $('#policyForm').onsubmit = async e => {
    e.preventDefault();
    try { S.leavePolicy = await busy(e.target.querySelector('button.block'), () => api('leave.policy', Object.fromEntries(new FormData(e.target).entries()))); msg($('#polMsg'), t('Saved'), 'ok'); }
    catch (err) { msg($('#polMsg'), err.message); }
  };
  const prev = () => ($('#logoPrev').innerHTML = logo ? `<img src="${esc(logo)}" alt="">` : '⚗');
  prev();
  $('#logoFile').onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    try { logo = await resizeImage(file, 256); prev(); } catch (err) { msg($('#infoMsg'), t('Could not read this image.')); }
  };
  $('#logoDel').onclick = () => { logo = ''; prev(); };
  $('#infoForm').onsubmit = async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target).entries());
    try {
      const info = await busy(e.target.querySelector('button.block'), () => api('settings.save', { ...f, logo }));
      localStorage.setItem('lm_brand', JSON.stringify(info)); applyBrand(info);
      msg($('#infoMsg'), t('Saved'), 'ok');
    } catch (err) { msg($('#infoMsg'), err.message); }
  };
}

/** Shrink a picture so it fits in the sheet (max 256 px). PNG keeps transparency; falls back to JPG if too big. */
function resizeImage(file, max) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
      let url = c.toDataURL('image/png');
      if (url.length > 150000) { g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); url = c.toDataURL('image/jpeg', 0.85); }
      URL.revokeObjectURL(img.src); resolve(url);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

/* ================= ADMIN > STAFF ================= */
async function renderStaff() {
  const list = await api('user.list', { role: 'STAFF' });
  const myLabs = S.labs.filter(l => isSuper() || (S.user.ManagedLabs || '').split(',').some(x => x === 'ALL' || x === l.LabID));
  $('#content').innerHTML = `
    <div class="card">
      <div class="toolbar"><h3 style="flex:1">${esc(t('Staff'))} (${list.length})</h3>
        <button class="btn primary" id="addStaff" ${myLabs.length ? '' : 'disabled'}>+ ${esc(t('Add staff'))}</button></div>
      <div class="table-wrap"><table><thead><tr><th>${esc(t('Name'))}</th><th>${esc(t('Phone'))}</th><th>${esc(t('Branch / Center'))}</th><th>${esc(t('Phone linked'))}</th><th>${esc(t('Status'))}</th><th></th></tr></thead><tbody>
      ${list.map(u => `<tr><td>${esc(u.Name)}<br><span class="muted">${esc(u.UserID)}</span></td><td>${esc(u.Phone)}</td><td>${esc(labName(u.LabID))}</td>
        <td>${u.hasDevice ? `<span title="${esc(u.DeviceInfo)}">✅ ${esc(t('Yes'))}</span>` : '— ' + esc(t('Not yet'))}</td>
        <td>${chip(u.Status)}</td>
        <td class="actions"><button class="btn sm" data-edit="${esc(u.UserID)}">${esc(t('Edit'))}</button>
          <button class="btn sm" data-pin="${esc(u.UserID)}">${esc(t('Reset PIN'))}</button>
          ${u.hasDevice ? `<button class="btn sm danger" data-reset="${esc(u.UserID)}">${esc(t('Reset phone'))}</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="6" class="muted">${esc(t('No staff yet.'))}</td></tr>`}
      </tbody></table></div>
    </div>`;
  const form = u => openModal(u ? `${t('Edit')} ${u.Name}` : t('Add staff'), `
      <label>${esc(t('Full name'))}<input name="Name" value="${esc(u?.Name)}" required maxlength="80"></label>
      <label>${esc(t('Phone number (used to log in)'))}<input name="Phone" type="tel" value="${esc(u?.Phone)}" required></label>
      <label>${esc(t('Branch / Center'))}<select name="LabID" required><option value="">${esc(t('Select…'))}</option>
        ${myLabs.map(l => `<option value="${esc(l.LabID)}" ${u?.LabID === l.LabID ? 'selected' : ''}>${esc(l.Name)}</option>`).join('')}</select></label>
      <label>${esc(t('Date of joining (for leave)'))}<input name="JoinDate" type="date" value="${esc(u?.JoinDate || '')}" max="${localDate()}" ${u ? '' : 'required'}></label>
      <label>${esc(t('Status'))}<select name="Status"><option value="ACTIVE">${esc(t('ACTIVE'))}</option><option value="INACTIVE" ${u?.Status === 'INACTIVE' ? 'selected' : ''}>${esc(t('INACTIVE'))}</option></select></label>
      ${u ? '' : `<label>${esc(t('Starting PIN (staff must change it)'))}<input name="pin" type="text" inputmode="numeric" required placeholder="4821"></label>`}
      ${!u && can('access_manage') ? `<fieldset><legend>${esc(t('Access'))}</legend>${presetBar('staff')}${featureChecks(S.features.filter(f => f.staff && can(f.key)), defaultPerms())}</fieldset>` : ''}`,
    async f => { await api('staff.save', { UserID: u?.UserID || '', ...f }); toast(t('Saved')); refresh(); }, u ? [] : ['Permissions']);
  $('#addStaff').onclick = () => { form(null); bindFeatureToggles($('#modalBody')); };
  bindRowButtons(list, form);
}

function bindRowButtons(list, form) {
  $('#content').querySelectorAll('[data-edit]').forEach(b => (b.onclick = () => form(list.find(u => u.UserID === b.dataset.edit))));
  $('#content').querySelectorAll('[data-pin]').forEach(b => (b.onclick = () => {
    const u = list.find(x => x.UserID === b.dataset.pin);
    const temp = String(Math.floor(100000 + Math.random() * 900000));
    openModal(`${t('Reset PIN')} – ${u.Name}`, `
      <p class="muted">${esc(t('Use this when {name} forgot their PIN. Give them the new PIN; they must change it at next login.', { name: u.Name }))}</p>
      <label>${esc(t('New temporary PIN'))}<input name="pin" inputmode="numeric" value="${temp}" required></label>`,
      async f => { await api('user.resetPin', { UserID: u.UserID, pin: f.pin }); toast(t('PIN reset. New PIN: {pin}', { pin: f.pin })); refresh(); });
  }));
  $('#content').querySelectorAll('[data-reset]').forEach(b => (b.onclick = async () => {
    const u = list.find(x => x.UserID === b.dataset.reset);
    if (!confirm(t('Reset {name}\'s phone? The old phone stops working. The NEXT phone they log in with becomes their only phone.', { name: u.Name }))) return;
    try { await api('user.resetDevice', { UserID: u.UserID }); toast(t('Phone reset')); refresh(); } catch (e) { toast(e.message, 'err'); }
  }));
}

/* ================= ADMIN > BRANCHES & CENTERS ================= */
async function renderLabs() {
  S.labs = await api('lab.list');
  $('#content').innerHTML = `
    <div class="card">
      <div class="toolbar"><h3 style="flex:1">${esc(t('Branches & Centers'))}</h3><button class="btn primary" id="addLab">+ ${esc(t('Add branch / center'))}</button></div>
      <div class="table-wrap"><table><thead><tr><th>${esc(t('Name'))}</th><th>${esc(t('Type'))}</th><th>${esc(t('Location'))}</th><th>${esc(t('Radius'))}</th><th>${esc(t('Shift'))}</th><th>${esc(t('Status'))}</th><th></th></tr></thead><tbody>
      ${S.labs.map(l => `<tr><td>${esc(l.Name)}<br><span class="muted">${esc(l.LabID)}</span></td>
        <td>${esc(t(l.Type === 'CENTER' ? 'Collecting center' : 'Branch'))}</td>
        <td><a target="_blank" rel="noopener" href="https://www.google.com/maps?q=${esc(l.Latitude)},${esc(l.Longitude)}">${esc(t('Map'))} ↗</a></td>
        <td>${esc(l.RadiusMeters)} m</td><td>${esc(l.StartTime || '—')} – ${esc(l.EndTime || '')}</td>
        <td>${chip(l.Status)}</td>
        <td><button class="btn sm" data-lab="${esc(l.LabID)}">${esc(t('Edit'))}</button></td></tr>`).join('') || `<tr><td colspan="7" class="muted">${esc(t('Add your first branch.'))}</td></tr>`}
      </tbody></table></div>
    </div>`;
  const form = l => {
    openModal(l ? `${t('Edit')} ${l.Name}` : t('Add branch / center'), `
      <label>${esc(t('Name'))}<input name="Name" value="${esc(l?.Name)}" required maxlength="80" placeholder="${esc(t('e.g. Kandy Branch'))}"></label>
      <label>${esc(t('Type'))}<select name="Type"><option value="BRANCH">${esc(t('Branch'))}</option>
        <option value="CENTER" ${l?.Type === 'CENTER' ? 'selected' : ''}>${esc(t('Collecting center'))}</option></select></label>
      <div class="row"><label>${esc(t('Latitude'))}<input name="Latitude" id="fLat" value="${esc(l?.Latitude)}" required></label>
      <label>${esc(t('Longitude'))}<input name="Longitude" id="fLng" value="${esc(l?.Longitude)}" required></label></div>
      <button type="button" class="btn sm" id="useLoc" style="margin-top:8px">📍 ${esc(t('Use my current location (stand inside the branch / center)'))}</button>
      <label>${esc(t('Allowed radius (meters)'))}<input name="RadiusMeters" type="number" min="20" max="5000" value="${esc(l?.RadiusMeters || 100)}" required></label>
      <div class="row"><label>${esc(t('Shift start'))}<input name="StartTime" type="time" value="${esc(l?.StartTime)}"></label>
      <label>${esc(t('Shift end'))}<input name="EndTime" type="time" value="${esc(l?.EndTime)}"></label>
      <label>${esc(t('Late after (grace min)'))}<input name="GraceMinutes" type="number" min="0" value="${esc(l?.GraceMinutes || 10)}"></label></div>
      <label>${esc(t('Status'))}<select name="Status"><option value="ACTIVE">${esc(t('ACTIVE'))}</option><option value="INACTIVE" ${l?.Status === 'INACTIVE' ? 'selected' : ''}>${esc(t('INACTIVE'))}</option></select></label>`,
      async f => {
        await api('lab.save', { LabID: l?.LabID || '', ...f });
        const me = await api('me'); S.user = me.user;
        toast(t('Saved')); refresh();
      });
    $('#useLoc').onclick = async e => {
      try {
        await busy(e.target, async () => {
          const p = await getLocation();
          $('#fLat').value = p.lat.toFixed(6); $('#fLng').value = p.lng.toFixed(6);
          msg($('#modalMsg'), t('Location set (accuracy ±{m} m).', { m: Math.round(p.accuracy) }), 'ok');
        });
      } catch (err) { msg($('#modalMsg'), err.message); }
    };
  };
  $('#addLab').onclick = () => form(null);
  $('#content').querySelectorAll('[data-lab]').forEach(b => (b.onclick = () => form(S.labs.find(l => l.LabID === b.dataset.lab))));
}

/* ================= ADMIN > LAB ADMINS (Super Admin) ================= */
const featLabel = k => t((S.features.find(f => f.key === k) || {}).label || k);
const defaultPerms = () => S.features.filter(f => f.def).map(f => f.key);

function featureChecks(features, selected) {
  const groups = [...new Set(features.map(f => f.group))];
  return groups.map(g => `<div class="feat-group"><div class="feat-head">${esc(t(g))}
      <button type="button" class="link" data-all="${esc(g)}">${esc(t('all'))}</button>·<button type="button" class="link" data-none="${esc(g)}">${esc(t('none'))}</button></div>
    <div class="checks">${features.filter(f => f.group === g).map(f =>
      `<label><input type="checkbox" name="Permissions" value="${esc(f.key)}" data-g="${esc(g)}" ${selected.includes(f.key) ? 'checked' : ''}> ${esc(t(f.label))}</label>`).join('')}</div></div>`).join('')
    || `<p class="muted">${esc(t('No features you can give.'))}</p>`;
}
/** Quick access buttons: "Basic staff" = the normal staff features. Then tick more if needed. */
const PRESETS = {
  staff: [['basic', 'Basic staff'], ['none', 'Clear all']],
  admin: [['basic', 'Basic staff'], ['manager', 'Branch manager (all)'], ['none', 'Clear all']]
};
function presetBar(kind) {
  return `<div class="presets"><span class="muted small">${esc(t('Quick set'))}:</span>${PRESETS[kind].map(([k, l]) =>
    `<button type="button" class="btn sm" data-preset="${k}">${esc(t(l))}</button>`).join('')}</div>`;
}
function bindFeatureToggles(root) {
  root.querySelectorAll('[data-preset]').forEach(b => (b.onclick = () => {
    const basic = defaultPerms();
    root.querySelectorAll('input[name=Permissions]').forEach(c => {
      c.checked = b.dataset.preset === 'manager' ? true : b.dataset.preset === 'basic' ? basic.includes(c.value) : false;
    });
  }));
  root.querySelectorAll('[data-all],[data-none]').forEach(b => (b.onclick = () => {
    const g = b.dataset.all || b.dataset.none;
    root.querySelectorAll(`input[data-g="${CSS.escape(g)}"]`).forEach(c => (c.checked = !!b.dataset.all));
  }));
}

async function renderAdmins() {
  const [admins, staff] = await Promise.all([api('user.list', { role: 'ADMIN' }), api('user.list', { role: 'STAFF' })]);
  $('#content').innerHTML = `
    <div class="card">
      <div class="toolbar"><h3 style="flex:1">${esc(t('Lab Admins'))}</h3><button class="btn primary" id="addAdmin">+ ${esc(t('Add admin'))}</button></div>
      <div class="table-wrap"><table><thead><tr><th>${esc(t('Name'))}</th><th>${esc(t('Phone'))}</th><th>${esc(t('Manages'))}</th><th>${esc(t('Features'))}</th><th>${esc(t('Status'))}</th><th></th></tr></thead><tbody>
      ${admins.map(u => `<tr><td>${esc(u.Name)}</td><td>${esc(u.Phone)}</td>
        <td>${u.ManagedLabs === 'ALL' ? esc(t('All branches')) : esc((u.ManagedLabs || '').split(',').filter(Boolean).map(labName).join(', ') || '—')}
          ${u.ManagedStaff ? `<br><span class="muted">+ ${u.ManagedStaff.split(',').length} ${esc(t('staff'))}</span>` : ''}</td>
        <td style="white-space:normal;min-width:160px">${esc(u.perms.filter(k => !defaultPerms().includes(k)).map(featLabel).join(', ') || t('Personal only'))}</td>
        <td>${chip(u.Status)}</td>
        <td class="actions"><button class="btn sm" data-edit="${esc(u.UserID)}">${esc(t('Edit'))}</button>
          <button class="btn sm" data-pin="${esc(u.UserID)}">${esc(t('Reset PIN'))}</button>
          ${u.hasDevice ? `<button class="btn sm danger" data-reset="${esc(u.UserID)}">${esc(t('Reset phone'))}</button>` : ''}</td></tr>`).join('') || `<tr><td colspan="6" class="muted">${esc(t('No admins yet.'))}</td></tr>`}
      </tbody></table></div>
    </div>`;
  const checks = (name, items, selected) => `<div class="checks">${items.map(([v, txt]) =>
    `<label><input type="checkbox" name="${name}" value="${esc(v)}" ${selected.includes(v) ? 'checked' : ''}> ${esc(txt)}</label>`).join('') || `<span class="muted">${esc(t('None'))}</span>`}</div>`;
  const form = u => {
    const sel = k => (u?.[k] || '').split(',').filter(Boolean);
    openModal(u ? `${t('Edit')} ${u.Name}` : t('Add Lab Admin'), `
      <label>${esc(t('Full name'))}<input name="Name" value="${esc(u?.Name)}" required maxlength="80"></label>
      <label>${esc(t('Phone number'))}<input name="Phone" type="tel" value="${esc(u?.Phone)}" required></label>
      <label>${esc(t('Own branch (for their own attendance)'))}<select name="LabID"><option value="">${esc(t('None'))}</option>
        ${S.labs.map(l => `<option value="${esc(l.LabID)}" ${u?.LabID === l.LabID ? 'selected' : ''}>${esc(l.Name)}</option>`).join('')}</select></label>
      <label>${esc(t('Date of joining (for leave)'))}<input name="JoinDate" type="date" value="${esc(u?.JoinDate || '')}" max="${localDate()}"></label>
      <fieldset><legend>${esc(t('What can this admin use?'))}</legend>${presetBar('admin')}${featureChecks(S.features, u ? u.perms : defaultPerms())}</fieldset>
      <fieldset><legend>${esc(t('Which branches\' staff can they access?'))}</legend>${checks('ManagedLabs', [['ALL', t('All branches')], ...S.labs.map(l => [l.LabID, l.Name])], sel('ManagedLabs'))}</fieldset>
      <fieldset><legend>${esc(t('…and/or these individual staff'))}</legend>${checks('ManagedStaff', staff.map(s => [s.UserID, `${s.Name} (${labName(s.LabID)})`]), sel('ManagedStaff'))}</fieldset>
      <label>${esc(t('Status'))}<select name="Status"><option value="ACTIVE">${esc(t('ACTIVE'))}</option><option value="INACTIVE" ${u?.Status === 'INACTIVE' ? 'selected' : ''}>${esc(t('INACTIVE'))}</option></select></label>
      ${u ? '' : `<label>${esc(t('Starting PIN (admin must change it)'))}<input name="pin" type="text" inputmode="numeric" required></label>`}`,
      async f => { await api('admin.save', { UserID: u?.UserID || '', ...f }); toast(t('Saved')); refresh(); },
      ['Permissions', 'ManagedLabs', 'ManagedStaff']);
    bindFeatureToggles($('#modalBody'));
  };
  $('#addAdmin').onclick = () => form(null);
  bindRowButtons(admins, form);
}

/* ================= ADMIN > STAFF ACCESS ================= */
async function renderAccess(selectedId = '') {
  const staff = await api('user.list', { role: 'STAFF' });
  const giveable = S.features.filter(f => f.staff && can(f.key));
  if (!staff.length) { $('#content').innerHTML = `<div class="card"><p class="muted">${esc(t('No staff yet. Add staff in Admin › Staff first.'))}</p></div>`; return; }
  const cur = staff.find(u => u.UserID === selectedId) || staff[0];
  $('#content').innerHTML = `
    <div class="card">
      <h3>${esc(t('Staff access'))}</h3>
      <p class="muted">${esc(t('Choose a staff member, then tick what they can use.'))} ${isSuper() ? '' : esc(t('You can only give features that you have yourself.'))}</p>
      <label>${esc(t('Staff member'))}<select id="accUser">${staff.map(u =>
        `<option value="${esc(u.UserID)}" ${u.UserID === cur.UserID ? 'selected' : ''}>${esc(u.Name)} · ${esc(labName(u.LabID))}</option>`).join('')}</select></label>
      <form id="accForm">
        ${presetBar('staff')}
        ${featureChecks(giveable, cur.perms)}
        <button class="btn primary block">${esc(t('Save access for {name}', { name: cur.Name }))}</button>
        <p class="msg" id="accMsg2"></p>
      </form>
    </div>
    <div class="card">
      <h3>${esc(t('Overview'))}</h3>
      <div class="table-wrap"><table><thead><tr><th>${esc(t('Staff'))}</th>${giveable.map(f => `<th>${esc(t(f.label))}</th>`).join('')}</tr></thead><tbody>
        ${staff.map(u => `<tr><td>${esc(u.Name)}</td>${giveable.map(f => `<td>${u.perms.includes(f.key) ? '✅' : '·'}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div>
    </div>`;
  bindFeatureToggles($('#accForm'));
  $('#accUser').onchange = e => renderAccess(e.target.value).catch(err => toast(err.message, 'err'));
  $('#accForm').onsubmit = async e => {
    e.preventDefault();
    const perms = new FormData(e.target).getAll('Permissions');
    try {
      await busy(e.target.querySelector('button.block'), () => api('user.setAccess', { UserID: cur.UserID, Permissions: perms }));
      toast(t('Access saved')); renderAccess(cur.UserID);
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
  const L = { P: t('P'), L: t('L'), A: t('A'), O: t('O'), LV: t('LV') };

  const rows = d.users.map(u => {
    const rec = d.days[u.UserID] || {}, off = (d.off || {})[u.UserID] || {};
    let P = 0, Lt = 0, A = 0, W = 0;
    const cells = days.map(dd => {
      const date = `${d.month}-${dd}`, r = rec[dd];
      if (r) {
        if (r.s === 'LATE') Lt++; else P++;
        W += Number(r.w || 0);
        return `<td class="mcell ${r.s === 'LATE' ? 'mL' : 'mP'}" title="${esc(date)}  ${esc(t('In'))} ${esc(r.i || '—')}  ${esc(t('Out'))} ${esc(r.o || '—')}${r.n > 1 ? ' (' + r.n + '×)' : ''}">${r.s === 'LATE' ? L.L : L.P}</td>`;
      }
      if (off[dd]) return `<td class="mcell mO" title="${esc(date)} ${esc(t(off[dd]))}">${off[dd] === 'LEAVE' ? L.LV : L.O}</td>`;
      if (date < d.today && (!u.Since || date >= u.Since)) { A++; return `<td class="mcell mA" title="${esc(date)} ${esc(t('ABSENT'))}">${L.A}</td>`; }
      return `<td class="mcell ${dow(dd) === 0 ? 'mSun' : ''}"></td>`;
    }).join('');
    return `<tr><td class="sticky">${esc(u.Name)}${showLab ? `<br><span class="muted">${esc(labName(u.LabID))}</span>` : ''}</td>${cells}
      <td><b>${P}</b></td><td><b>${Lt}</b></td><td><b>${A}</b></td><td>${hrs(W)}</td></tr>`;
  }).join('');

  $('#content').innerHTML = `
    <div class="card">
      <div class="toolbar">
        <label>${esc(t('Month'))}<input type="month" id="mMonth" value="${esc(d.month)}"></label>
        ${showLab ? `<label>${esc(t('Branch / Center'))}<select id="mLab"><option value="">${esc(t('All my branches'))}</option>
          ${S.labs.map(l => `<option value="${esc(l.LabID)}" ${l.LabID === labId ? 'selected' : ''}>${esc(l.Name)}</option>`).join('')}</select></label>` : ''}
      </div>
      <p class="muted small"><span class="mkey mP">${L.P}</span> ${esc(t('PRESENT'))} <span class="mkey mL">${L.L}</span> ${esc(t('LATE'))} <span class="mkey mA">${L.A}</span> ${esc(t('ABSENT'))} <span class="mkey mO">${L.O}</span> ${esc(t('OFF'))} <span class="mkey mO">${L.LV}</span> ${esc(t('LEAVE'))}</p>
      <div class="table-wrap"><table class="month"><thead><tr><th class="sticky">${esc(t('Name'))}</th>
        ${days.map(dd => `<th class="${dow(dd) === 0 ? 'mSun' : ''}">${Number(dd)}<br><span class="muted">${esc(fmtDay(`${d.month}-${dd}`, { weekday: 'narrow' }))}</span></th>`).join('')}
        <th>${L.P}</th><th>${L.L}</th><th>${L.A}</th><th>${esc(t('Hours'))}</th></tr></thead>
        <tbody>${rows || `<tr><td colspan="${nDays + 5}" class="muted">${esc(t('No staff.'))}</td></tr>`}</tbody></table></div>
    </div>`;
  const reload = () => renderMonthly($('#mMonth').value, $('#mLab') ? $('#mLab').value : '').catch(e => toast(e.message, 'err'));
  $('#mMonth').onchange = reload;
  if ($('#mLab')) $('#mLab').onchange = reload;
  $('#content').querySelectorAll('td.mcell[title]').forEach(td => (td.onclick = () => toast(td.title)));
}

/* ================= PROFILE > MY ATTENDANCE SUMMARY ================= */
async function renderSummary(month = localDate().slice(0, 7)) {
  const list = await api('att.myHistory', { month });
  const dates = [...new Set(list.map(r => r.Date))];
  const present = list.filter(r => r.Status === 'PRESENT').length;
  const late = list.filter(r => r.Status === 'LATE').length;
  const worked = list.reduce((s, r) => s + Number(r.WorkedMinutes || 0), 0);
  const ins = list.filter(r => r.CheckIn).map(r => { const [h, mm] = r.CheckIn.slice(11, 16).split(':').map(Number); return h * 60 + mm; });
  const avgIn = ins.length ? Math.round(ins.reduce((a, b) => a + b, 0) / ins.length) : null;
  $('#content').innerHTML = `
    <div class="card">
      <div class="toolbar"><h3 style="flex:1">${esc(t('My Attendance Summary'))}</h3>
        <label>${esc(t('Month'))}<input type="month" id="sMonth" value="${esc(month)}"></label></div>
      <div class="stats">
        <div class="stat">${esc(t('Days worked'))}<b>${dates.length}</b></div>
        <div class="stat">${esc(t('On time'))}<b style="color:var(--ok)">${present}</b></div>
        <div class="stat">${esc(t('LATE'))}<b style="color:var(--warn)">${late}</b></div>
        <div class="stat">${esc(t('Total hours'))}<b>${hrs(worked)}</b></div>
        <div class="stat">${esc(t('Avg. check-in'))}<b>${avgIn == null ? '—' : pad(Math.floor(avgIn / 60)) + ':' + pad(avgIn % 60)}</b></div>
      </div>
    </div>
    <div class="card"><h3>${esc(t('Daily records'))}</h3>${historyTable(list)}</div>`;
  $('#sMonth').onchange = e => renderSummary(e.target.value).catch(err => toast(err.message, 'err'));
}

/* ================= PROFILE > ACCOUNT ================= */
async function renderAccount() {
  $('#content').innerHTML = `
    <div class="card">
      <h3>${esc(S.user.Name)}</h3>
      <p class="muted">${esc(roleName(S.user.Role))} · ${esc(S.user.Phone)} · ${esc(S.lab ? S.lab.Name : '—')}</p>
    </div>
    <div class="card"><h3>${esc(t('Language'))}</h3>
      <div class="seg"><button data-l="si" class="${getLang() === 'si' ? 'active' : ''}">සිංහල</button><button data-l="en" class="${getLang() === 'en' ? 'active' : ''}">English</button></div></div>
    <form class="card" id="accPin">
      <h3>${esc(t('Change PIN'))}</h3>
      <label>${esc(t('Current PIN'))}<input name="oldPin" type="password" inputmode="numeric" required></label>
      <label>${esc(t('New PIN'))}<input name="newPin" type="password" inputmode="numeric" required></label>
      <button class="btn primary block">${esc(t('Change PIN'))}</button><p class="msg" id="accMsg"></p>
    </form>
    <div class="card"><button class="btn danger block" id="logoutBtn" style="margin-top:0">${esc(t('Log out'))}</button></div>`;
  $('#content').querySelectorAll('[data-l]').forEach(b => (b.onclick = () => { setLang(b.dataset.l); applyStatic(); renderLangButtons(); startApp(true); }));
  $('#accPin').onsubmit = async e => {
    e.preventDefault(); const f = new FormData(e.target);
    try { await busy(e.target.querySelector('button.block'), () => api('changePin', { oldPin: f.get('oldPin'), newPin: f.get('newPin') })); e.target.reset(); toast(t('PIN changed')); }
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

/* ================= PROFILE > LEAVE BALANCE ================= */
const LEAVE_TYPES = ['ANNUAL', 'CASUAL', 'MEDICAL', 'MATERNITY', 'NOPAY'];
const LEAVE_NAME = { ANNUAL: 'Annual leave', CASUAL: 'Casual leave', MEDICAL: 'Medical leave', MATERNITY: 'Maternity leave', NOPAY: 'No-pay leave' };
const LEAVE_STATUS = { PENDING: 'Waiting for approval', APPROVED: 'Approved', REJECTED: 'Rejected', CANCELLED: 'Cancelled' };
const leaveChip = s => `<span class="chip ${s === 'PENDING' ? 'LATE' : s === 'APPROVED' ? 'PRESENT' : 'ABSENT'}">${esc(t(LEAVE_STATUS[s] || s))}</span>`;
const dnum = n => (Math.round(Number(n || 0) * 2) / 2).toString();
const rangeText = l => (l.From === l.To ? fmtDay(l.From) : `${fmtDay(l.From)} – ${fmtDay(l.To)}`) + (l.Half ? ` (${t(l.Half === 'AM' ? 'Morning half' : 'Afternoon half')})` : '');

function ruleText(b) {
  const jm = Number(b.joinDate.slice(5, 7));
  if (b.rule === 'first_year') return t('rule.first', { date: b.joinDate });
  if (b.rule === 'second_year') return t('rule.second', { date: b.joinDate, days: jm <= 3 ? 14 : jm <= 6 ? 10 : jm <= 9 ? 7 : 4 });
  if (b.rule === 'before_join') return t('rule.before');
  return t('rule.full');
}

async function renderLeaveBalance(year = new Date().getFullYear()) {
  const d = await api('leave.mine', { year });
  const b = d.balance;
  const cards = ['ANNUAL', 'CASUAL', 'MEDICAL'].filter(tp => tp !== 'MEDICAL' || b.types.MEDICAL.entitled > 0).map(tp => {
    const x = b.types[tp], pct = x.entitled ? Math.min(100, (x.used / x.entitled) * 100) : 0;
    return `<div class="leave-card"><div class="lc-head">${esc(t(LEAVE_NAME[tp]))}</div>
      <div class="lc-left"><b>${dnum(x.left)}</b> <span class="muted">/ ${dnum(x.entitled)} ${esc(t('days left'))}</span></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="muted small">${esc(t('Used'))} ${dnum(x.used)}${x.pending ? ` · ${esc(t('Waiting'))} ${dnum(x.pending)}` : ''}</div></div>`;
  }).join('');
  $('#content').innerHTML = `
    <div class="card">
      <div class="toolbar"><h3 style="flex:1">${esc(t('Leave Balance'))}</h3>
        <label>${esc(t('Year'))}<select id="lbYear">${[year - 1, year, year + 1].map(y => `<option ${y === year ? 'selected' : ''}>${y}</option>`).join('')}</select></label></div>
      <div class="leave-cards">${cards}</div>
      <p class="muted small">📅 ${esc(t('Date of joining'))}: <b>${esc(fmtDay(b.joinDate, { day: 'numeric', month: 'long' }))} ${esc(b.joinDate.slice(0, 4))}</b><br>${esc(ruleText(b))}</p>
      <p class="muted small">${esc(t('Maternity leave'))}: ${esc(String(b.types.MATERNITY.perBirth))} ${esc(t('working days per birth'))} · ${esc(t('No-pay leave'))}: ${esc(t('with approval'))}</p>
      ${can('leave_request') ? `<button class="btn primary block" id="goApply">+ ${esc(t('Apply for leave'))}</button>` : ''}
    </div>
    <div class="card"><h3>${esc(t('Leave taken'))} ${year}</h3>${leaveList(d.requests.filter(r => r.From.slice(0, 4) === String(year)), false)}</div>`;
  $('#lbYear').onchange = e => renderLeaveBalance(Number(e.target.value)).catch(err => toast(err.message, 'err'));
  if ($('#goApply')) $('#goApply').onclick = () => leaveForm(d, () => renderLeaveBalance(year));
}

function leaveList(list, withActions, manager) {
  if (!list.length) return `<p class="muted">${esc(t('No requests.'))}</p>`;
  return list.map(l => `<div class="req">${leaveChip(l.Status)} ${manager ? `<b>${esc(l.Name)}</b> · ` : ''}<b>${esc(t(LEAVE_NAME[l.Type]))}</b> · ${esc(dnum(l.Days))} ${esc(t('days'))}
    <br>${esc(rangeText(l))}${manager && l.balance ? balanceLine(l) : ''}<br><span class="muted">${esc(l.Reason)}${l.DecidedBy ? ' · ' + esc(l.DecidedBy) : ''}${l.DecisionNote ? ': ' + esc(l.DecisionNote) : ''}</span>
    ${withActions && !manager && l.Status === 'PENDING' ? `<div class="row-btns"><button class="btn sm danger" data-lcancel="${esc(l.LeaveID)}">${esc(t('Cancel request'))}</button></div>` : ''}
    ${manager && l.Status === 'PENDING' ? `<div class="row-btns"><button class="btn sm primary" data-lok="${esc(l.LeaveID)}">${esc(t('Approve'))}</button><button class="btn sm danger" data-lno="${esc(l.LeaveID)}">${esc(t('Reject'))}</button></div>` : ''}
    ${manager && l.Status === 'APPROVED' ? `<div class="row-btns"><button class="btn sm danger" data-lrev="${esc(l.LeaveID)}">${esc(t('Cancel this leave'))}</button></div>` : ''}</div>`).join('');
}

/** Manager view: the person's balance for that year, and what is left after this request. */
function balanceLine(l) {
  const b = l.balance.types, x = b[l.Type];
  const part = tp => b[tp] && (tp !== 'MEDICAL' || b[tp].entitled > 0)
    ? `${t(LEAVE_NAME[tp])}: <b>${dnum(b[tp].left)}</b>/${dnum(b[tp].entitled)}` : '';
  let after = '';
  if (x && x.entitled !== undefined && l.Status === 'PENDING') {
    const rest = x.entitled - x.used - l.Days;
    after = ` · <span class="${rest < 0 ? 'neg' : 'pos'}">${esc(t('After approval'))}: <b>${dnum(rest)}</b> ${esc(t('left'))}</span>`;
  }
  return `<div class="balbox">📊 ${['ANNUAL', 'CASUAL', 'MEDICAL'].map(part).filter(Boolean).join(' · ')}
    ${b.NOPAY.used ? ` · ${esc(t('No-pay leave'))}: ${dnum(b.NOPAY.used)}` : ''}${after}
    <span class="muted small"> (${esc(l.balance.year)} · ${esc(t('Date of joining'))} ${esc(l.balance.joinDate)})</span></div>`;
}

/** Apply form (staff) or record form (manager, with userList). */
function leaveForm(d, done, userList) {
  const bal = d && d.balance ? d.balance.types : null;
  const types = LEAVE_TYPES.filter(tp => tp !== 'MEDICAL' || !bal || bal.MEDICAL.entitled > 0);
  const opt = tp => {
    const x = bal && bal[tp];
    const extra = x && x.entitled !== undefined ? ` (${dnum(Math.max(0, x.entitled - x.used - x.pending))} ${t('left')})` : '';
    return `<option value="${tp}">${esc(t(LEAVE_NAME[tp]) + extra)}</option>`;
  };
  openModal(t(userList ? 'Record leave' : 'Apply for leave'), `
    ${userList ? `<label>${esc(t('Staff member'))}<select name="UserID" required>${userList.map(u => `<option value="${esc(u.UserID)}">${esc(u.Name)}</option>`).join('')}</select></label>` : ''}
    <label>${esc(t('Leave type'))}<select name="Type" id="lvType">${types.map(opt).join('')}</select></label>
    <div class="row"><label>${esc(t('From'))}<input type="date" name="From" id="lvFrom" required value="${localDate()}"></label>
      <label>${esc(t('To'))}<input type="date" name="To" id="lvTo" required value="${localDate()}"></label></div>
    <label id="lvHalfBox">${esc(t('Half day?'))}<select name="Half"><option value="">${esc(t('Full day'))}</option>
      <option value="AM">${esc(t('Morning half'))}</option><option value="PM">${esc(t('Afternoon half'))}</option></select></label>
    ${userList ? `<label>${esc(t('Days (leave empty to count automatically)'))}<input name="Days" type="number" step="0.5" min="0.5"></label>` : ''}
    <label>${esc(t('Reason'))}<input name="Reason" maxlength="200" ${userList ? '' : 'required'}></label>
    <p class="muted small">${esc(t('Days marked OFF on your roster are not counted.'))}</p>`,
    async f => {
      await api(userList ? 'leave.record' : 'leave.request', f);
      toast(t(userList ? 'Saved' : 'Request sent for approval')); done();
    });
  const sync = () => {
    if ($('#lvTo').value < $('#lvFrom').value) $('#lvTo').value = $('#lvFrom').value;
    $('#lvHalfBox').hidden = $('#lvFrom').value !== $('#lvTo').value || $('#lvType').value === 'MATERNITY';
  };
  ['#lvFrom', '#lvTo', '#lvType'].forEach(s => ($(s).onchange = sync)); sync();
}

/* ================= PROFILE > LEAVE REQUEST ================= */
async function renderLeave() {
  const views = [];
  if (can('leave_request')) views.push(['mine', 'My leave']);
  if (can('leave_approve')) views.push(['approve', 'Approvals'], ['balances', 'Staff balances']);
  if (!views.some(v => v[0] === S.lv)) S.lv = views[0][0];
  const seg = views.length > 1 ? `<div class="seg">${views.map(([k, l]) => `<button data-lv="${k}" class="${k === S.lv ? 'active' : ''}">${esc(t(l))}</button>`).join('')}</div>` : '';
  $('#content').innerHTML = seg + `<div id="lvBox"><div class="loading">${esc(t('Loading…'))}</div></div>`;
  $('#content').querySelectorAll('[data-lv]').forEach(b => (b.onclick = () => { S.lv = b.dataset.lv; renderLeave(); }));
  try { await { mine: leaveMine, approve: leaveApprovals, balances: leaveBalances }[S.lv](); }
  catch (err) { $('#lvBox').innerHTML = `<div class="card"><p class="msg err">${esc(err.message)}</p></div>`; }
}

async function leaveMine() {
  const d = await api('leave.mine');
  const x = d.balance.types;
  $('#lvBox').innerHTML = `<div class="card">
      <div class="stats">
        <div class="stat">${esc(t('Annual leave'))}<b>${dnum(x.ANNUAL.left)}</b></div>
        <div class="stat">${esc(t('Casual leave'))}<b>${dnum(x.CASUAL.left)}</b></div>
        ${x.MEDICAL.entitled > 0 ? `<div class="stat">${esc(t('Medical leave'))}<b>${dnum(x.MEDICAL.left)}</b></div>` : ''}
      </div>
      <button class="btn primary block" id="lvApply">+ ${esc(t('Apply for leave'))}</button></div>
    <div class="card"><h3>${esc(t('My requests'))}</h3>${leaveList(d.requests, true)}</div>`;
  $('#lvApply').onclick = () => leaveForm(d, leaveMine);
  $('#lvBox').querySelectorAll('[data-lcancel]').forEach(b => (b.onclick = async () => {
    try { await api('leave.cancel', { LeaveID: b.dataset.lcancel }); toast(t('Request cancelled')); leaveMine(); } catch (e) { toast(e.message, 'err'); }
  }));
}

async function leaveApprovals(status = 'PENDING') {
  const [list, staff] = await Promise.all([api('leave.list', { status }), api('user.list', { role: 'STAFF' })]);
  $('#lvBox').innerHTML = `<div class="card">
    <div class="toolbar"><h3 style="flex:1">${esc(t('Leave requests'))}</h3>
      <label>${esc(t('Show'))}<select id="lvFilter">${['PENDING', 'APPROVED', 'ALL'].map(s => `<option value="${s}" ${s === status ? 'selected' : ''}>${esc(t(s === 'ALL' ? 'All' : s === 'PENDING' ? 'Pending' : 'Approved'))}</option>`).join('')}</select></label>
      <button class="btn sm" id="lvRecord">+ ${esc(t('Record leave'))}</button></div>
    ${leaveList(list, true, true)}</div>`;
  $('#lvFilter').onchange = e => leaveApprovals(e.target.value).catch(err => toast(err.message, 'err'));
  $('#lvRecord').onclick = () => leaveForm(null, () => leaveApprovals(status), staff);
  const go = async (fn, ok) => { try { await fn(); toast(t(ok)); leaveApprovals(status); } catch (e) { toast(e.message, 'err'); } };
  $('#lvBox').querySelectorAll('[data-lok]').forEach(b => (b.onclick = () => {
    const l = list.find(x => x.LeaveID === b.dataset.lok);
    openModal(`${t('Approve')} – ${l.Name}`, `
      <p><b>${esc(t(LEAVE_NAME[l.Type]))}</b> · ${esc(rangeText(l))}</p>
      ${balanceLine(l)}
      <label>${esc(t('Number of leave days to approve'))}<input name="Days" type="number" step="0.5" min="0.5" value="${esc(dnum(l.Days))}" required></label>
      <p class="muted small">${esc(l.Reason)}</p>`,
      async f => { await api('leave.decide', { LeaveID: l.LeaveID, approve: true, Days: f.Days }); toast(t('Approved. Roster updated.')); leaveApprovals(status); });
  }));
  $('#lvBox').querySelectorAll('[data-lno]').forEach(b => (b.onclick = () => {
    const note = prompt(t('Reason for rejecting (optional)')); if (note === null) return;
    go(() => api('leave.decide', { LeaveID: b.dataset.lno, approve: false, note }), 'Rejected');
  }));
  $('#lvBox').querySelectorAll('[data-lrev]').forEach(b => (b.onclick = () => {
    if (!confirm(t('Cancel this approved leave? The days go back to the balance.'))) return;
    go(() => api('leave.revoke', { LeaveID: b.dataset.lrev }), 'Leave cancelled');
  }));
}

async function leaveBalances(year = new Date().getFullYear(), labId = '') {
  const d = await api('leave.balances', { year, LabID: labId });
  const med = d.rows.some(r => r.balance.types.MEDICAL.entitled > 0);
  const cell = x => `<td><b>${dnum(x.left)}</b><span class="muted"> / ${dnum(x.entitled)}</span>${x.pending ? `<br><span class="muted small">${esc(t('Waiting'))} ${dnum(x.pending)}</span>` : ''}</td>`;
  $('#lvBox').innerHTML = `<div class="card">
    <div class="toolbar">
      <label>${esc(t('Year'))}<select id="bYear">${[year - 1, year, year + 1].map(y => `<option ${y === year ? 'selected' : ''}>${y}</option>`).join('')}</select></label>
      <label>${esc(t('Branch / Center'))}<select id="bLab"><option value="">${esc(t('All my branches'))}</option>
        ${S.labs.map(l => `<option value="${esc(l.LabID)}" ${l.LabID === labId ? 'selected' : ''}>${esc(l.Name)}</option>`).join('')}</select></label></div>
    <p class="muted small">${esc(t('Days left / entitled'))}</p>
    <div class="table-wrap"><table><thead><tr><th>${esc(t('Name'))}</th><th>${esc(t('Date of joining'))}</th><th>${esc(t('Annual leave'))}</th><th>${esc(t('Casual leave'))}</th>${med ? `<th>${esc(t('Medical leave'))}</th>` : ''}<th>${esc(t('No-pay leave'))}</th></tr></thead><tbody>
      ${d.rows.map(r => `<tr><td>${esc(r.Name)}<br><span class="muted">${esc(labName(r.LabID))}</span></td><td>${esc(r.balance.joinDate)}</td>
        ${cell(r.balance.types.ANNUAL)}${cell(r.balance.types.CASUAL)}${med ? cell(r.balance.types.MEDICAL) : ''}<td>${dnum(r.balance.types.NOPAY.used)}</td></tr>`).join('')
        || `<tr><td colspan="6" class="muted">${esc(t('No staff.'))}</td></tr>`}</tbody></table></div></div>`;
  const reload = () => leaveBalances(Number($('#bYear').value), $('#bLab').value).catch(e => toast(e.message, 'err'));
  $('#bYear').onchange = reload; $('#bLab').onchange = reload;
}
