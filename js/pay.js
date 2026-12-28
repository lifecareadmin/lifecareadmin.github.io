// STEP 13 — Over Time + Payroll + Payslips screens (uses helpers from app.js: t, esc, api, openModal, …)

const money = n => Number(n || 0).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const OT_STATUS = { PENDING: 'Waiting for approval', APPROVED: 'Approved', REJECTED: 'Rejected', CANCELLED: 'Cancelled' };
const otChip = s => `<span class="chip ${s === 'PENDING' ? 'LATE' : s === 'APPROVED' ? 'PRESENT' : 'ABSENT'}">${esc(t(OT_STATUS[s] || s))}</span>`;
const kindName = k => t(k === 'HOLIDAY' ? 'Rest day / holiday (×2)' : 'Normal (×1.5)');
const monthNow = () => localDate().slice(0, 7);
const monthName = m => (getLang() === 'si' ? SI_MONTHS[Number(m.slice(5, 7)) - 1] : new Date(m + '-15T12:00:00').toLocaleDateString('en-GB', { month: 'long' })) + ' ' + m.slice(0, 4);

/* ================= ATTENDANCE > OVER TIME ================= */
async function renderOT() {
  const views = [];
  if (can('ot_request')) views.push(['mine', 'My OT']);
  if (can('ot_approve')) views.push(['approve', 'OT Approvals']);
  if (!views.some(v => v[0] === S.ov)) S.ov = views[0][0];
  const seg = views.length > 1 ? `<div class="seg">${views.map(([k, l]) => `<button data-ov="${k}" class="${k === S.ov ? 'active' : ''}">${esc(t(l))}</button>`).join('')}</div>` : '';
  $('#content').innerHTML = seg + `<div id="ovBox"><div class="loading">${esc(t('Loading…'))}</div></div>`;
  $('#content').querySelectorAll('[data-ov]').forEach(b => (b.onclick = () => { S.ov = b.dataset.ov; renderOT(); }));
  try { await (S.ov === 'mine' ? otMine() : otApprovals()); }
  catch (err) { $('#ovBox').innerHTML = `<div class="card"><p class="msg err">${esc(err.message)}</p></div>`; }
}

function otList(list, manager) {
  if (!list.length) return `<p class="muted">${esc(t('No requests.'))}</p>`;
  return list.map(o => `<div class="req">${otChip(o.Status)} ${manager ? `<b>${esc(o.Name)}</b> · ` : ''}<b>${esc(fmtDay(o.Date))}</b> · <b>${hrs(o.Minutes)}</b>
    <span class="muted">(${esc(kindName(o.Kind))})</span>
    ${o.AutoMinutes !== '' ? `<br><span class="muted small">${esc(t('From attendance'))}: ${hrs(o.AutoMinutes)}</span>` : ''}
    <br><span class="muted">${esc(o.Reason)}${o.DecidedBy ? ' · ' + esc(o.DecidedBy) : ''}${o.DecisionNote ? ': ' + esc(o.DecisionNote) : ''}</span>
    ${!manager && o.Status === 'PENDING' ? `<div class="row-btns"><button class="btn sm danger" data-ocancel="${esc(o.OTID)}">${esc(t('Cancel request'))}</button></div>` : ''}
    ${manager && o.Status === 'PENDING' ? `<div class="row-btns"><button class="btn sm primary" data-ook="${esc(o.OTID)}">${esc(t('Approve'))}</button><button class="btn sm danger" data-ono="${esc(o.OTID)}">${esc(t('Reject'))}</button></div>` : ''}
    ${manager && o.Status === 'APPROVED' ? `<div class="row-btns"><button class="btn sm danger" data-orev="${esc(o.OTID)}">${esc(t('Cancel this OT'))}</button></div>` : ''}</div>`).join('');
}

const hmInputs = (min = 0) => `<div class="row"><label>${esc(t('Hours'))}<input type="number" name="H" min="0" max="16" value="${Math.floor(min / 60)}"></label>
  <label>${esc(t('Minutes'))}<select name="M">${[0, 15, 30, 45].map(m => `<option ${m === Math.round((min % 60) / 15) * 15 ? 'selected' : ''}>${m}</option>`).join('')}</select></label></div>`;
const toMinutes = f => Number(f.H || 0) * 60 + Number(f.M || 0);

async function otMine(month = monthNow()) {
  const d = await api('ot.mine', { month });
  $('#ovBox').innerHTML = `<div class="card">
      <div class="toolbar"><h3 style="flex:1">${esc(t('My OT'))}</h3><label>${esc(t('Month'))}<input type="month" id="oMonth" value="${esc(d.month)}"></label></div>
      <div class="stats"><div class="stat">${esc(t('Normal (×1.5)'))}<b>${hrs(d.approvedNormal)}</b></div>
        <div class="stat">${esc(t('Rest day / holiday (×2)'))}<b>${hrs(d.approvedHoliday)}</b></div></div>
      <p class="muted small">${esc(t('Approved OT is paid with this month\'s salary.'))}</p>
      <button class="btn primary block" id="oClaim">+ ${esc(t('Claim OT'))}</button></div>
    <div class="card"><h3>${esc(t('My requests'))}</h3>${otList(d.list, false)}</div>`;
  $('#oMonth').onchange = e => otMine(e.target.value).catch(err => toast(err.message, 'err'));
  $('#oClaim').onclick = () => otForm(null, () => otMine(month));
  $('#ovBox').querySelectorAll('[data-ocancel]').forEach(b => (b.onclick = async () => {
    try { await api('ot.cancel', { OTID: b.dataset.ocancel }); toast(t('Request cancelled')); otMine(month); } catch (e) { toast(e.message, 'err'); }
  }));
}

/** Claim (staff) or record (manager, with staff list). The app suggests the extra time from attendance. */
function otForm(staffList, done) {
  openModal(t(staffList ? 'Record OT' : 'Claim OT'), `
    ${staffList ? `<label>${esc(t('Staff member'))}<select name="UserID" id="otWho">${staffList.map(u => `<option value="${esc(u.UserID)}">${esc(u.Name)}</option>`).join('')}</select></label>` : ''}
    <label>${esc(t('Date'))}<input type="date" name="Date" id="otDate" max="${localDate()}" value="${addDays(localDate(), -1)}" required></label>
    <div id="otSug" class="sug muted small"></div>
    <div id="otHM">${hmInputs(0)}</div>
    <label>${esc(t('Type'))}<select name="Kind" id="otKind"><option value="NORMAL">${esc(t('Normal (×1.5)'))}</option><option value="HOLIDAY">${esc(t('Rest day / holiday (×2)'))}</option></select></label>
    <label>${esc(t('Reason'))}<input name="Reason" maxlength="200" ${staffList ? '' : 'required'}></label>`,
    async f => {
      const min = toMinutes(f);
      await api(staffList ? 'ot.record' : 'ot.request', { UserID: f.UserID, Date: f.Date, Minutes: min, Kind: f.Kind, Reason: f.Reason });
      toast(t(staffList ? 'Saved' : 'Request sent for approval')); done();
    });
  const load = async () => {
    const box = $('#otSug'); if (!box) return;
    box.textContent = t('Loading…');
    try {
      const s = await api(staffList ? 'ot.suggestFor' : 'ot.suggest', { Date: $('#otDate').value, UserID: staffList ? $('#otWho').value : undefined });
      box.innerHTML = `${esc(t('Worked'))}: <b>${hrs(s.worked)}</b> · ${esc(t('Planned duty'))}: <b>${hrs(s.planned)}</b> · ${esc(t('Extra'))}: <b>${hrs(s.extra)}</b>`;
      $('#otHM').innerHTML = hmInputs(s.extra);
      $('#otKind').value = s.kind;
    } catch (e) { box.textContent = e.message; }
  };
  $('#otDate').onchange = load;
  if ($('#otWho')) $('#otWho').onchange = load;
  load();
}

async function otApprovals(status = 'PENDING') {
  const [list, staff] = await Promise.all([api('ot.list', { status }), api('user.list', { role: 'STAFF' })]);
  $('#ovBox').innerHTML = `<div class="card">
    <div class="toolbar"><h3 style="flex:1">${esc(t('OT Approvals'))}</h3>
      <label>${esc(t('Show'))}<select id="oFilter">${['PENDING', 'APPROVED', 'ALL'].map(s => `<option value="${s}" ${s === status ? 'selected' : ''}>${esc(t(s === 'ALL' ? 'All' : s === 'PENDING' ? 'Pending' : 'Approved'))}</option>`).join('')}</select></label>
      <button class="btn sm" id="oRecord">+ ${esc(t('Record OT'))}</button></div>
    ${otList(list, true)}</div>`;
  $('#oFilter').onchange = e => otApprovals(e.target.value).catch(err => toast(err.message, 'err'));
  $('#oRecord').onclick = () => otForm(staff, () => otApprovals(status));
  $('#ovBox').querySelectorAll('[data-ook]').forEach(b => (b.onclick = () => {
    const o = list.find(x => x.OTID === b.dataset.ook);
    openModal(`${t('Approve')} – ${o.Name}, ${fmtDay(o.Date)}`, `
      <p class="muted small">${esc(t('Requested'))}: <b>${hrs(o.Minutes)}</b>${o.AutoMinutes !== '' ? ` · ${esc(t('From attendance'))}: <b>${hrs(o.AutoMinutes)}</b>` : ''}</p>
      ${hmInputs(o.Minutes)}
      <label>${esc(t('Type'))}<select name="Kind"><option value="NORMAL">${esc(t('Normal (×1.5)'))}</option><option value="HOLIDAY" ${o.Kind === 'HOLIDAY' ? 'selected' : ''}>${esc(t('Rest day / holiday (×2)'))}</option></select></label>`,
      async f => { await api('ot.decide', { OTID: o.OTID, approve: true, Minutes: toMinutes(f), Kind: f.Kind }); toast(t('Approved')); otApprovals(status); });
  }));
  $('#ovBox').querySelectorAll('[data-ono]').forEach(b => (b.onclick = async () => {
    const note = prompt(t('Reason for rejecting (optional)')); if (note === null) return;
    try { await api('ot.decide', { OTID: b.dataset.ono, approve: false, note }); toast(t('Rejected')); otApprovals(status); } catch (e) { toast(e.message, 'err'); }
  }));
  $('#ovBox').querySelectorAll('[data-orev]').forEach(b => (b.onclick = async () => {
    if (!confirm(t('Cancel this approved OT?'))) return;
    try { await api('ot.revoke', { OTID: b.dataset.orev }); toast(t('Cancelled')); otApprovals(status); } catch (e) { toast(e.message, 'err'); }
  }));
}

/* ================= PAYROLL > STAFF (monthly payroll + salary details) ================= */
async function renderPayroll() {
  const views = [['run', 'Monthly payroll'], ['salary', 'Salary details']];
  if (!views.some(v => v[0] === S.pv)) S.pv = 'run';
  $('#content').innerHTML = `<div class="seg">${views.map(([k, l]) => `<button data-pv="${k}" class="${k === S.pv ? 'active' : ''}">${esc(t(l))}</button>`).join('')}</div>
    <div id="pvBox"><div class="loading">${esc(t('Loading…'))}</div></div>`;
  $('#content').querySelectorAll('[data-pv]').forEach(b => (b.onclick = () => { S.pv = b.dataset.pv; renderPayroll(); }));
  try { await (S.pv === 'run' ? payRun() : paySalary()); }
  catch (err) { $('#pvBox').innerHTML = `<div class="card"><p class="msg err">${esc(err.message)}</p></div>`; }
}

async function paySalary() {
  const list = await api('pay.staff');
  $('#pvBox').innerHTML = `<div class="card">
    <h3>${esc(t('Salary details'))}</h3>
    <p class="muted small">${esc(t('Tick "On payroll" and enter the basic salary for everyone who gets a salary.'))}</p>
    <div class="table-wrap"><table><thead><tr><th>${esc(t('Name'))}</th><th>${esc(t('On payroll'))}</th><th class="num">${esc(t('Basic salary'))}</th>
      <th class="num">${esc(t('Allowance (EPF)'))}</th><th class="num">${esc(t('Other allowance'))}</th><th>${esc(t('EPF No.'))}</th><th>${esc(t('Bank'))}</th><th></th></tr></thead><tbody>
    ${list.map(p => `<tr><td>${esc(p.Name)}<br><span class="muted">${esc(labName(p.LabID))} · ${esc(roleName(p.Role))}</span></td>
      <td>${p.OnPayroll ? '✅' : '—'}</td><td class="num">${money(p.Basic)}</td><td class="num">${money(p.AllowEPF)}</td><td class="num">${money(p.AllowOther)}</td>
      <td>${esc(p.EPFEnabled ? p.EPFNo || '—' : t('No EPF'))}</td><td>${esc(p.Bank || '—')}${p.AccountNo ? `<br><span class="muted">${esc(p.AccountNo)}</span>` : ''}</td>
      <td><button class="btn sm" data-ps="${esc(p.UserID)}">${esc(t('Edit'))}</button></td></tr>`).join('') || `<tr><td colspan="8" class="muted">${esc(t('No staff.'))}</td></tr>`}
    </tbody></table></div></div>`;
  $('#pvBox').querySelectorAll('[data-ps]').forEach(b => (b.onclick = () => {
    const p = list.find(x => x.UserID === b.dataset.ps);
    openModal(`${t('Salary details')} – ${p.Name}`, `
      <label class="check"><input type="checkbox" name="OnPayroll" ${p.OnPayroll ? 'checked' : ''}> ${esc(t('On payroll'))}</label>
      <label>${esc(t('Basic salary (Rs.)'))}<input name="Basic" type="number" min="0" step="0.01" value="${esc(p.Basic || '')}"></label>
      <div class="row"><label>${esc(t('Allowance with EPF (e.g. BRA)'))}<input name="AllowEPF" type="number" min="0" step="0.01" value="${esc(p.AllowEPF || '')}"></label>
        <label>${esc(t('Allowance without EPF (e.g. travel)'))}<input name="AllowOther" type="number" min="0" step="0.01" value="${esc(p.AllowOther || '')}"></label></div>
      <label class="check"><input type="checkbox" name="EPFEnabled" ${p.EPFEnabled ? 'checked' : ''}> ${esc(t('EPF / ETF applies'))}</label>
      <label>${esc(t('EPF No.'))}<input name="EPFNo" value="${esc(p.EPFNo)}" maxlength="30"></label>
      <div class="row"><label>${esc(t('Bank'))}<input name="Bank" value="${esc(p.Bank)}" maxlength="60"></label>
        <label>${esc(t('Branch'))}<input name="BankBranch" value="${esc(p.BankBranch)}" maxlength="60"></label></div>
      <div class="row"><label>${esc(t('Account No.'))}<input name="AccountNo" value="${esc(p.AccountNo)}" maxlength="30" inputmode="numeric"></label>
        <label>${esc(t('Account name'))}<input name="AccountName" value="${esc(p.AccountName)}" maxlength="80"></label></div>`,
      async f => {
        await api('pay.staffSave', { ...f, UserID: p.UserID, OnPayroll: !!f.OnPayroll, EPFEnabled: !!f.EPFEnabled });
        toast(t('Saved')); paySalary();
      });
  }));
}

async function payRun(month = (S.payMonth || monthNow()), labId = '') {
  S.payMonth = month;
  const d = await api('pay.month', { month, LabID: labId });
  const tot = k => d.rows.reduce((s, r) => s + Number(r[k] || 0), 0);
  $('#pvBox').innerHTML = `<div class="card">
    <div class="toolbar">
      <label>${esc(t('Month'))}<input type="month" id="pMonth" value="${esc(d.month)}"></label>
      <label>${esc(t('Branch / Center'))}<select id="pLab2"><option value="">${esc(t('All my branches'))}</option>
        ${S.labs.map(l => `<option value="${esc(l.LabID)}" ${l.LabID === labId ? 'selected' : ''}>${esc(l.Name)}</option>`).join('')}</select></label>
    </div>
    <p>${d.final ? `<span class="chip PRESENT">✔ ${esc(t('FINAL – staff can see payslips'))}</span>` : d.rows.length ? `<span class="chip LATE">${esc(t('DRAFT – not final yet'))}</span>` : `<span class="muted">${esc(t('Not calculated yet.'))}</span>`}
      <span class="muted small">${esc(t('{n} people on payroll', { n: d.onPayroll }))}</span></p>
    ${d.missing.length && !d.final ? `<p class="muted small">⚠ ${esc(t('Not calculated'))}: ${esc(d.missing.join(', '))}</p>` : ''}
    <div class="row-btns wrap">
      ${!d.final ? `<button class="btn primary" id="pCalc">🧮 ${esc(t(d.rows.length ? 'Re-calculate' : 'Calculate'))}</button>` : ''}
      ${!d.final && d.rows.length ? `<button class="btn" id="pFinal">🔒 ${esc(t('Finalize'))}</button>` : ''}
      ${d.final && isSuper() ? `<button class="btn danger" id="pReopen">${esc(t('Open again'))}</button>` : ''}
      ${d.rows.length ? `<button class="btn" id="pPreview">👁 ${esc(t(d.final ? 'All payslips' : 'Preview all payslips'))}</button>` : ''}
      ${d.rows.length ? `<button class="btn" id="csvBank">⬇ ${esc(t('Bank list'))}</button><button class="btn" id="csvEpf">⬇ ${esc(t('EPF / ETF list'))}</button><button class="btn" id="csvAll">⬇ ${esc(t('Full sheet'))}</button>` : ''}
    </div>
    <p class="muted small">${esc(t('payroll.help'))}</p>
    ${d.rows.length ? `<div class="table-wrap"><table class="pay"><thead><tr><th>${esc(t('Name'))}</th><th class="num">${esc(t('Salary'))}</th><th class="num">${esc(t('OT'))}</th>
      <th class="num">${esc(t('No-pay'))}</th><th class="num">${esc(t('Bonus / Other'))}</th><th class="num">${esc(t('Gross'))}</th><th class="num">EPF 8%</th><th class="num">APIT</th>
      <th class="num">${esc(t('Deductions'))}</th><th class="num">${esc(t('Net pay'))}</th><th></th></tr></thead><tbody>
      ${d.rows.map(r => `<tr><td>${esc(r.Name)}<br><span class="muted small">${esc(t('Days'))} ${r.DaysWorked} · ${esc(t('LATE'))} ${r.LateCount}</span></td>
        <td class="num">${money(r.Basic + r.AllowEPF + r.AllowOther)}</td><td class="num">${money(r.OTAmount)}<br><span class="muted small">${hrs(r.OTNormalMin + r.OTHolidayMin)}</span></td>
        <td class="num">${r.NoPayAmount ? '-' + money(r.NoPayAmount) : '—'}</td><td class="num">${r.Additions ? money(r.Additions) : '—'}</td>
        <td class="num"><b>${money(r.Gross)}</b></td><td class="num">${money(r.EPF8)}</td><td class="num">${r.APIT ? money(r.APIT) : '—'}</td>
        <td class="num">${r.Deductions ? money(r.Deductions) : '—'}</td><td class="num"><b>${money(r.Net)}</b></td>
        <td class="actions">${r.Status !== 'FINAL' ? `<button class="btn sm" data-padj="${esc(r.PayID)}">${esc(t('Bonus / Deduct'))}</button>` : ''}<button class="btn sm" data-pslip="${esc(r.PayID)}">${esc(t('Payslip'))}</button></td></tr>`).join('')}
      <tr class="total"><td>${esc(t('Total'))}</td><td class="num">${money(tot('Basic') + tot('AllowEPF') + tot('AllowOther'))}</td><td class="num">${money(tot('OTAmount'))}</td>
        <td class="num">${money(tot('NoPayAmount'))}</td><td class="num">${money(tot('Additions'))}</td><td class="num">${money(tot('Gross'))}</td><td class="num">${money(tot('EPF8'))}</td>
        <td class="num">${money(tot('APIT'))}</td><td class="num">${money(tot('Deductions'))}</td><td class="num">${money(tot('Net'))}</td><td></td></tr>
      </tbody></table></div>
      <div class="stats"><div class="stat">${esc(t('Employer EPF 12%'))}<b>${money(tot('EPF12'))}</b></div><div class="stat">${esc(t('ETF 3%'))}<b>${money(tot('ETF3'))}</b></div>
        <div class="stat">${esc(t('Total EPF to pay (20%)'))}<b>${money(tot('EPF8') + tot('EPF12'))}</b></div><div class="stat">${esc(t('Total cost'))}<b>${money(tot('Gross') + tot('EPF12') + tot('ETF3'))}</b></div></div>` : ''}
  </div>`;
  const reload = () => payRun($('#pMonth').value, $('#pLab2').value).catch(e => toast(e.message, 'err'));
  $('#pMonth').onchange = reload; $('#pLab2').onchange = reload;
  const act = async (btn, action, confirmText) => {
    if (confirmText && !confirm(confirmText)) return;
    try { await busy(btn, () => api(action, { month: d.month, LabID: labId })); toast(t('Saved')); reload(); } catch (e) { toast(e.message, 'err'); }
  };
  if ($('#pCalc')) $('#pCalc').onclick = e => act(e.target, 'pay.calculate');
  if ($('#pFinal')) $('#pFinal').onclick = e => act(e.target, 'pay.finalize', t('Finalize {m}? After this, staff can see payslips and the numbers cannot change.', { m: monthName(d.month) }));
  if ($('#pReopen')) $('#pReopen').onclick = e => act(e.target, 'pay.reopen', t('Open this month again? Staff will not see these payslips until you finalize again.'));
  if ($('#pPreview')) $('#pPreview').onclick = () => printPayslips(d.rows, S.info, d.config);
  if ($('#csvBank')) $('#csvBank').onclick = () => downloadCSV(`bank-${d.month}.csv`, [['Name', 'Bank', 'Account No', 'Net pay'],
    ...d.rows.map(r => [r.Name, r.Bank, r.AccountNo, r.Net.toFixed(2)])]);
  if ($('#csvEpf')) $('#csvEpf').onclick = () => downloadCSV(`epf-etf-${d.month}.csv`, [['Name', 'EPF No', 'Total earnings', 'Employee 8%', 'Employer 12%', 'Total EPF', 'ETF 3%'],
    ...d.rows.filter(r => r.EPFBase > 0).map(r => [r.Name, r.EPFNo, r.EPFBase.toFixed(2), r.EPF8.toFixed(2), r.EPF12.toFixed(2), (r.EPF8 + r.EPF12).toFixed(2), r.ETF3.toFixed(2)])]);
  if ($('#csvAll')) $('#csvAll').onclick = () => downloadCSV(`payroll-${d.month}.csv`, [['Name', 'Basic', 'Allowance EPF', 'Allowance other', 'OT hours', 'OT amount', 'No-pay days', 'No-pay amount', 'Bonus', 'Gross', 'EPF 8%', 'EPF 12%', 'ETF 3%', 'APIT', 'Deductions', 'Net', 'Status'],
    ...d.rows.map(r => [r.Name, r.Basic, r.AllowEPF, r.AllowOther, ((r.OTNormalMin + r.OTHolidayMin) / 60).toFixed(2), r.OTAmount, r.NoPayDays, r.NoPayAmount, r.Additions, r.Gross, r.EPF8, r.EPF12, r.ETF3, r.APIT, r.Deductions, r.Net, r.Status])]);
  $('#pvBox').querySelectorAll('[data-padj]').forEach(b => (b.onclick = () => {
    const r = d.rows.find(x => x.PayID === b.dataset.padj);
    openModal(`${t('Bonus / Deduct')} – ${r.Name}`, `
      <div class="row"><label>${esc(t('Bonus / other addition (Rs.)'))}<input name="Additions" type="number" min="0" step="0.01" value="${esc(r.Additions || '')}"></label>
        <label>${esc(t('Note'))}<input name="AdditionsNote" value="${esc(r.AdditionsNote)}" maxlength="150" placeholder="${esc(t('e.g. Incentive'))}"></label></div>
      <div class="row"><label>${esc(t('Deduction (Rs.)'))}<input name="Deductions" type="number" min="0" step="0.01" value="${esc(r.Deductions || '')}"></label>
        <label>${esc(t('Note'))}<input name="DeductionsNote" value="${esc(r.DeductionsNote)}" maxlength="150" placeholder="${esc(t('e.g. Salary advance'))}"></label></div>`,
      async f => { await api('pay.adjust', { PayID: r.PayID, ...f }); toast(t('Saved')); reload(); });
  }));
  $('#pvBox').querySelectorAll('[data-pslip]').forEach(b => (b.onclick = () => printPayslip(d.rows.find(x => x.PayID === b.dataset.pslip), S.info, d.config)));
}

function downloadCSV(name, rows) {
  const csv = '\ufeff' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
}

/* ================= PAYROLL > PAY SETUP ================= */
async function renderPaySetup() {
  const c = await api('pay.setup');
  const row = (r, i, last) => `<tr><td>${last ? esc(t('Above')) : `<input type="number" class="aUp" value="${esc(r[0])}" min="1">`}</td>
    <td><input type="number" class="aRate" value="${esc(r[1])}" min="0" max="60" step="0.5"></td><td><input type="number" class="aLess" value="${esc(r[2])}" min="0"></td></tr>`;
  $('#content').innerHTML = `<form class="card" id="psForm">
    <h3>${esc(t('Pay Setup'))}</h3>
    <fieldset><legend>${esc(t('Over Time'))}</legend>
      <div class="row"><label>${esc(t('Hourly rate = monthly salary ÷'))}<input name="otDivisor" type="number" value="${esc(c.otDivisor)}" min="100" max="400"></label>
        <label>${esc(t('Normal OT ×'))}<input name="otNormal" type="number" step="0.1" value="${esc(c.otNormal)}"></label>
        <label>${esc(t('Rest day / holiday OT ×'))}<input name="otHoliday" type="number" step="0.1" value="${esc(c.otHoliday)}"></label></div>
      <p class="muted small">${esc(t('ot.law'))}</p></fieldset>
    <fieldset><legend>${esc(t('No-pay'))}</legend>
      <label>${esc(t('One no-pay day = monthly salary ÷'))}<input name="noPayDivisor" type="number" value="${esc(c.noPayDivisor)}" min="20" max="31"></label></fieldset>
    <fieldset><legend>EPF / ETF</legend>
      <div class="row"><label>${esc(t('EPF employee %'))}<input name="epfEmp" type="number" step="0.5" value="${esc(c.epfEmp)}"></label>
        <label>${esc(t('EPF employer %'))}<input name="epfEr" type="number" step="0.5" value="${esc(c.epfEr)}"></label>
        <label>ETF %<input name="etf" type="number" step="0.5" value="${esc(c.etf)}"></label></div>
      <p class="muted small">${esc(t('epf.law'))}</p></fieldset>
    <fieldset><legend>APIT (PAYE)</legend>
      <label>${esc(t('Deduct APIT'))}<select name="apitOn"><option value="ON">${esc(t('Yes'))}</option><option value="OFF" ${c.apitOn ? '' : 'selected'}>${esc(t('No'))}</option></select></label>
      <div class="table-wrap"><table class="apit"><thead><tr><th>${esc(t('Monthly income up to (Rs.)'))}</th><th>${esc(t('Rate %'))}</th><th>${esc(t('Minus (Rs.)'))}</th></tr></thead>
        <tbody id="aRows">${c.apitTable.map((r, i) => row(r, i, i === c.apitTable.length - 1)).join('')}</tbody></table></div>
      <p class="muted small">${esc(t('apit.law'))}</p></fieldset>
    <button class="btn primary block">${esc(t('Save'))}</button><p class="msg" id="psMsg"></p></form>`;
  $('#psForm').onsubmit = async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target).entries());
    const rows = [...$('#aRows').querySelectorAll('tr')];
    f.apitTable = rows.map((tr, i) => [i === rows.length - 1 ? null : Number(tr.querySelector('.aUp').value), Number(tr.querySelector('.aRate').value), Number(tr.querySelector('.aLess').value)]);
    try { await busy(e.target.querySelector('button.block'), () => api('pay.setupSave', f)); msg($('#psMsg'), t('Saved'), 'ok'); }
    catch (err) { msg($('#psMsg'), err.message); }
  };
}

/* ================= PROFILE > PAYSLIPS ================= */
async function renderPayslips() {
  const d = await api('pay.myslips');
  $('#content').innerHTML = `<div class="card"><h3>${esc(t('Payslips'))}</h3>
    ${d.slips.length ? d.slips.map(r => `<div class="dayrow"><div style="flex:1"><b>${esc(monthName(r.Month))}</b><br><span class="muted">${esc(t('Net pay'))}: Rs. ${money(r.Net)}</span></div>
      <button class="btn sm primary" data-slip="${esc(r.PayID)}">${esc(t('View / Print'))}</button></div>`).join('')
      : `<p class="muted">${esc(t('No payslips yet. They appear after the month\'s payroll is finalized.'))}</p>`}</div>`;
  $('#content').querySelectorAll('[data-slip]').forEach(b => (b.onclick = () => printPayslip(d.slips.find(x => x.PayID === b.dataset.slip), d.info, d.config)));
}

/** One payslip (HTML part). A DRAFT one gets a "Draft" mark. */
function payslipBody(r, info, cfg) {
  info = info || {};
  const line = (label, v, neg) => (Number(v) ? `<tr><td>${esc(label)}</td><td class="n">${neg ? '(' : ''}${money(v)}${neg ? ')' : ''}</td></tr>` : '');
  const earn = [line(t('Basic salary'), r.Basic), line(t('Allowance (EPF)'), r.AllowEPF), line(t('Other allowance'), r.AllowOther),
    line(`${t('OT')} ${hrs(r.OTNormalMin)} ×${cfg.otNormal}${r.OTHolidayMin ? ` + ${hrs(r.OTHolidayMin)} ×${cfg.otHoliday}` : ''}`, r.OTAmount),
    line(`${t('Bonus / Other')}${r.AdditionsNote ? ' – ' + r.AdditionsNote : ''}`, r.Additions),
    line(`${t('No-pay')} (${r.NoPayDays} ${t('days')})`, r.NoPayAmount, true)].join('');
  const ded = [line(`EPF ${cfg.epfEmp}%`, r.EPF8), line('APIT', r.APIT), line(`${t('Deductions')}${r.DeductionsNote ? ' – ' + r.DeductionsNote : ''}`, r.Deductions)].join('');
  return `<section class="slip">${r.Status !== 'FINAL' ? `<div class="draft">${esc(t('DRAFT – not final yet'))}</div>` : ''}
  <div class="head">${info.logo ? `<img src="${esc(info.logo)}" alt="">` : ''}<div><h1>${esc(info.name || APP_NAME)}</h1>
    <div class="muted">${esc([info.address, info.phone].filter(Boolean).join(' · '))}</div></div></div>
  <h2>${esc(t('Payslip'))} – ${esc(monthName(r.Month))}</h2>
  <div class="grid"><div>${esc(t('Name'))}: <b>${esc(r.Name)}</b></div><div>${esc(t('EPF No.'))}: <b>${esc(r.EPFNo || '—')}</b></div>
    <div>${esc(t('Days worked'))}: <b>${r.DaysWorked}</b></div><div>${esc(t('Leave days'))}: <b>${r.LeaveDays}</b></div></div>
  <h2>${esc(t('Earnings'))}</h2><table>${earn}<tr class="tot"><td>${esc(t('Gross'))}</td><td class="n">${money(r.Gross)}</td></tr></table>
  <h2>${esc(t('Deductions'))}</h2><table>${ded || `<tr><td>—</td><td></td></tr>`}<tr class="tot"><td>${esc(t('Total deductions'))}</td><td class="n">${money(r.EPF8 + r.APIT + r.Deductions)}</td></tr></table>
  <table style="margin-top:12px"><tr class="tot net"><td>${esc(t('Net pay'))}</td><td class="n">Rs. ${money(r.Net)}</td></tr></table>
  <p class="muted">${esc(t('Paid by employer'))}: EPF ${cfg.epfEr}% Rs. ${money(r.EPF12)} · ETF ${cfg.etf}% Rs. ${money(r.ETF3)}${r.Bank ? ` · ${esc(t('Bank'))}: ${esc(r.Bank)} ${esc(r.AccountNo)}` : ''}</p></section>`;
}

/** Opens payslips in a new page (one per printed page). Choose "Save as PDF" in the print window to keep them. */
function printPayslips(rows, info, cfg) {
  const html = `<!DOCTYPE html><html lang="${getLang()}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(t('Payslip'))} ${esc(rows[0] ? rows[0].Month : '')}${rows.length === 1 ? ' – ' + esc(rows[0].Name) : ''}</title><style>
  body{font:14px/1.5 system-ui,"Noto Sans Sinhala",sans-serif;color:#111;max-width:640px;margin:20px auto;padding:0 16px}
  .slip{position:relative;padding-bottom:24px;margin-bottom:28px;border-bottom:2px dashed #ccc;page-break-after:always;break-after:page}
  .slip:last-of-type{border-bottom:0}
  .draft{position:absolute;top:128px;right:0;transform:rotate(-8deg);border:3px solid #dc2626;color:#dc2626;font-weight:800;padding:4px 10px;border-radius:8px;opacity:.85}
  .head{display:flex;gap:14px;align-items:center;border-bottom:2px solid #0f766e;padding-bottom:10px}
  .head img{width:64px;height:64px;object-fit:contain}.head h1{font-size:18px;margin:0}.muted{color:#555;font-size:12px}
  h2{font-size:16px;margin:16px 0 6px}table{width:100%;border-collapse:collapse}td{padding:5px 4px;border-bottom:1px solid #eee}
  .n{text-align:right;white-space:nowrap}.tot td{font-weight:700;border-top:2px solid #111}.net{background:#e0f2f1;font-size:17px}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:4px 16px;margin-top:10px}
  .bar{position:sticky;top:0;background:#fff;padding:10px 0;display:flex;gap:10px;align-items:center;z-index:2}.btn{padding:10px 18px;font-size:15px}
  @media print{.bar{display:none}.slip{border-bottom:0}}</style></head><body>
  <div class="bar"><button class="btn" onclick="print()">🖨 ${esc(t('Print / Save as PDF'))}</button>
    ${rows.length > 1 ? `<span class="muted">${esc(t('{n} payslips', { n: rows.length }))}</span>` : ''}</div>
  ${rows.map(r => payslipBody(r, info, cfg)).join('')}</body></html>`;
  const w = window.open('', '_blank');
  if (!w) { toast(t('Allow pop-ups to see the payslip.'), 'err'); return; }
  w.document.open(); w.document.write(html); w.document.close();
}
function printPayslip(r, info, cfg) { printPayslips([r], info, cfg); }
