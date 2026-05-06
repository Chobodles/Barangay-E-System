import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/admin/AdminLayout';
import StatusBadge from '../../components/ui/StatusBadge';
import supabase from '../../lib/supabase';
import { formatDate, formatTime, SCHEDULE_OUTCOMES, CONTINUE_OUTCOMES, TERMINAL_OUTCOMES } from '../../utils/helpers';
import { useToast } from '../../components/ui/Toast';
import { Search, Plus, Printer, X, Lock, Unlock, ChevronDown } from 'lucide-react';

function getNextSchedule(details, status) {
  if (!details || ['Resolved', 'Escalated'].includes(status)) return '—';
  for (let i = 1; i <= 3; i++) {
    const d = details[`schedule_date_${i}`];
    const o = details[`schedule_outcome_${i}`];
    if (d && !o) return formatDate(d);
  }
  for (let i = 3; i >= 1; i--) {
    const d = details[`schedule_date_${i}`];
    if (d) return `${formatDate(d)} (pending)`;
  }
  return '—';
}

function ScheduleBlock({ slot, data, onChange, locked, disabled }) {
  const [expanded, setExpanded] = useState(!locked);
  const prefix = `schedule_${['', 'date', 'time', 'details', 'outcome'].slice(1).map(k => `${k}_${slot}`)}`;
  const dateKey = `schedule_date_${slot}`;
  const timeKey = `schedule_time_${slot}`;
  const detailsKey = `schedule_details_${slot}`;
  const outcomeKey = `schedule_outcome_${slot}`;

  if (disabled) return (
    <div style={{ padding: '12px 16px', background: 'var(--gray-50)', borderRadius: 8, border: '1px dashed var(--gray-200)', color: 'var(--gray-400)', fontSize: 13 }}>
      Schedule {slot} — Locked (complete previous hearing first)
    </div>
  );

  return (
    <div style={{ border: '1px solid var(--gray-200)', borderRadius: 8, overflow: 'hidden' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', background: 'var(--gray-50)', cursor: 'pointer' }}
        onClick={() => setExpanded(p => !p)}>
        <span style={{ fontWeight: 600, fontSize: 13 }}>
          Hearing {slot} {data[dateKey] ? `— ${formatDate(data[dateKey])}` : ''}
          {data[outcomeKey] && <StatusBadge status={data[outcomeKey].includes('Resolved') ? 'resolved' : data[outcomeKey].includes('Escalated') ? 'escalated' : 'scheduled'} />}
        </span>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {locked && (
            <button className="btn btn-outline btn-sm" onClick={e => { e.stopPropagation(); onChange('__unlock__', slot); }}>
              <Unlock size={12} /> Edit
            </button>
          )}
          <ChevronDown size={14} style={{ transform: expanded ? 'rotate(180deg)' : '', transition: '0.2s' }} />
        </div>
      </div>
      {expanded && (
        <div style={{ padding: 16 }}>
          <div className="form-grid form-grid-2" style={{ marginBottom: 12 }}>
            <div className="form-group">
              <label className="form-label">Date</label>
              <input type="date" className="form-control" value={data[dateKey] || ''}
                onChange={e => onChange(dateKey, e.target.value)} disabled={locked} />
            </div>
            <div className="form-group">
              <label className="form-label">Time</label>
              <input type="time" className="form-control" value={data[timeKey] || ''}
                onChange={e => onChange(timeKey, e.target.value)} disabled={locked} />
            </div>
          </div>
          <div className="form-group" style={{ marginBottom: 12 }}>
            <label className="form-label">Details / Notes</label>
            <textarea className="form-control" rows={2} value={data[detailsKey] || ''}
              onChange={e => onChange(detailsKey, e.target.value)} disabled={locked} />
          </div>
          <div className="form-group">
            <label className="form-label">Outcome</label>
            <select className="form-control" value={data[outcomeKey] || ''}
              onChange={e => onChange(outcomeKey, e.target.value)} disabled={locked} style={{ maxWidth: 260 }}>
              <option value="">-- Select outcome --</option>
              {SCHEDULE_OUTCOMES.map(o => <option key={o}>{o}</option>)}
            </select>
          </div>
        </div>
      )}
    </div>
  );
}

function BlotterModal({ record, onClose, onSave }) {
  const [details, setDetails] = useState({ ...record.blotter_details_obj });
  const [status, setStatus] = useState(record.status);
  const [locked, setLocked] = useState(record.status === 'Resolved' || record.status === 'Escalated');
  const [lockedSlots, setLockedSlots] = useState({ 1: !!record.blotter_details_obj?.schedule_outcome_1, 2: true, 3: true });
  const [saving, setSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmData, setConfirmData] = useState({ date: new Date().toISOString().split('T')[0], notes: '', kagawad: '', secretary: '' });
  const toast = useToast();

  const refNum = record.blotter_reference_number?.[0]?.reference_number;

  // Compute which slots are unlocked
  const slot2Available = CONTINUE_OUTCOMES.includes(details.schedule_outcome_1);
  const slot3Available = CONTINUE_OUTCOMES.includes(details.schedule_outcome_2);
  const terminalReached = TERMINAL_OUTCOMES.includes(details.schedule_outcome_1) ||
    TERMINAL_OUTCOMES.includes(details.schedule_outcome_2) ||
    TERMINAL_OUTCOMES.includes(details.schedule_outcome_3);

  useEffect(() => {
    setLockedSlots({
      1: !!details.schedule_outcome_1,
      2: !slot2Available || !!details.schedule_outcome_2,
      3: !slot3Available || !!details.schedule_outcome_3,
    });
  }, [details, slot2Available, slot3Available]);

  const handleChange = (key, val) => {
    if (key === '__unlock__') {
      setLockedSlots(p => ({ ...p, [val]: false }));
      return;
    }
    setDetails(p => ({ ...p, [key]: val }));
  };

  const handleSaveSchedules = async () => {
    setSaving(true);
    const shouldAutoEscalate = slot3Available && CONTINUE_OUTCOMES.includes(details.schedule_outcome_3);
    const autoStatus = TERMINAL_OUTCOMES.includes(details.schedule_outcome_1) || TERMINAL_OUTCOMES.includes(details.schedule_outcome_2) || TERMINAL_OUTCOMES.includes(details.schedule_outcome_3)
      ? (details.schedule_outcome_1?.includes('Escalated') || details.schedule_outcome_2?.includes('Escalated') || details.schedule_outcome_3?.includes('Escalated') || shouldAutoEscalate ? 'Escalated' : 'Resolved')
      : record.status === 'Pending' && details.schedule_date_1 ? 'Scheduled' : record.status;

    const { error } = await supabase.from('blotter_details').update({
      schedule_date_1: details.schedule_date_1 || null,
      schedule_time_1: details.schedule_time_1 || null,
      schedule_details_1: details.schedule_details_1 || null,
      schedule_outcome_1: details.schedule_outcome_1 || null,
      schedule_date_2: details.schedule_date_2 || null,
      schedule_time_2: details.schedule_time_2 || null,
      schedule_details_2: details.schedule_details_2 || null,
      schedule_outcome_2: details.schedule_outcome_2 || null,
      schedule_date_3: details.schedule_date_3 || null,
      schedule_time_3: details.schedule_time_3 || null,
      schedule_details_3: details.schedule_details_3 || null,
      schedule_outcome_3: details.schedule_outcome_3 || null,
    }).eq('blotter_id', record.blotter_id);

    if (autoStatus !== record.status) {
      await supabase.from('blotter').update({ status: autoStatus }).eq('blotter_id', record.blotter_id);
    }
    if (error) { toast('Save failed', 'error'); setSaving(false); return; }
    toast('Schedules saved');
    setSaving(false);
    onSave();
  };

  const handleStatusSave = async () => {
    if (status === 'Resolved' || status === 'Escalated') { setShowConfirm(true); return; }
    setSaving(true);
    await supabase.from('blotter').update({ status }).eq('blotter_id', record.blotter_id);
    toast('Status updated');
    setSaving(false);
    onSave();
  };

  const handleUnlock = async () => {
    setSaving(true);
    await supabase.from('blotter').update({ status: 'Scheduled' }).eq('blotter_id', record.blotter_id);
    setLocked(false); setStatus('Scheduled'); setSaving(false);
    toast('Record unlocked');
  };

  const handleConfirmResolve = async () => {
    setSaving(true);
    const isEscalated = status === 'Escalated';
    await supabase.from('blotter').update({ status }).eq('blotter_id', record.blotter_id);
    await supabase.from('blotter_details').update({
      resolution_notes: confirmData.notes,
      presiding_kagawad: confirmData.kagawad,
      secretary_name: confirmData.secretary,
      [isEscalated ? 'date_escalated' : 'date_resolved']: confirmData.date,
    }).eq('blotter_id', record.blotter_id);
    toast(`Blotter marked as ${status}`);
    setSaving(false);
    setShowConfirm(false);
    onSave();
  };

  const printRecord = () => {
    const win = window.open('', '_blank');
    win.document.write(`<!DOCTYPE html><html><head><title>Blotter - ${refNum}</title>
      <style>
        body{font-family:Arial,sans-serif;font-size:12px;margin:30px;color:#111}
        h2{text-align:center;font-size:16px;margin-bottom:2px}
        .sub{text-align:center;color:#555;margin-bottom:20px;font-size:11px}
        table{width:100%;border-collapse:collapse;margin-bottom:16px}
        td{padding:6px 10px;border:1px solid #ccc;vertical-align:top}
        .label{font-weight:700;width:160px;background:#f9f9f9}
        .section{font-weight:700;background:#f3f4f6;font-size:13px;padding:8px 10px}
        .sig-line{border-bottom:1px solid #333;display:inline-block;width:200px;margin-top:20px}
        @media print{button{display:none}}
      </style></head><body>
      <h2>BARANGAY TUGTUG</h2>
      <p class="sub">Blotter Record — ${refNum}</p>
      <table>
        <tr><td class="section" colspan="4">COMPLAINEE INFORMATION</td></tr>
        <tr><td class="label">Full Name</td><td>${record.full_name}</td><td class="label">Age</td><td>${record.age}</td></tr>
        <tr><td class="label">Civil Status</td><td>${record.civil_status}</td><td class="label">Occupation</td><td>${record.occupation || ''}</td></tr>
        <tr><td class="label">Address</td><td colspan="3">${record.address}</td></tr>
        <tr><td class="label">Date of Incident</td><td>${formatDate(record.petsa)}</td><td class="label">Time</td><td>${formatTime(record.oras)}</td></tr>
        <tr><td class="label">Complaint Against</td><td>${record.complaint_against}</td><td class="label">Type</td><td>${record.complaint_type}</td></tr>
        <tr><td class="label">Details</td><td colspan="3">${record.complaint_details}</td></tr>
        <tr><td class="label">Status</td><td colspan="3">${record.status}</td></tr>
      </table>
      ${record.blotter_details_obj?.date_resolved || record.blotter_details_obj?.date_escalated ? `
      <table>
        <tr><td class="section" colspan="4">RESOLUTION DETAILS</td></tr>
        <tr><td class="label">Resolution Notes</td><td colspan="3">${record.blotter_details_obj.resolution_notes || ''}</td></tr>
        <tr><td class="label">Presiding Kagawad</td><td>${record.blotter_details_obj.presiding_kagawad || ''}</td>
            <td class="label">Secretary</td><td>${record.blotter_details_obj.secretary_name || ''}</td></tr>
        <tr><td class="label">Date ${record.status === 'Escalated' ? 'Escalated' : 'Resolved'}</td>
            <td colspan="3">${formatDate(record.blotter_details_obj.date_resolved || record.blotter_details_obj.date_escalated)}</td></tr>
      </table>` : ''}
      <br/>
      <div style="display:flex;justify-content:space-between;margin-top:30px">
        <div style="text-align:center"><div class="sig-line"></div><br/>Complainant's Signature</div>
        <div style="text-align:center"><div class="sig-line"></div><br/>Witness 1</div>
        <div style="text-align:center"><div class="sig-line"></div><br/>Witness 2</div>
        <div style="text-align:center"><div class="sig-line"></div><br/>Kagawad on Duty</div>
      </div>
      <br/><button onclick="window.print()">🖨 Print / Save as PDF</button>
      </body></html>`);
    win.document.close();
    setTimeout(() => win.print(), 600);
  };

  if (showConfirm) return (
    <div className="modal-overlay">
      <div className="modal modal-sm">
        <div className="modal-header">
          <h2>Confirm {status}</h2>
          <button className="modal-close-btn" onClick={() => setShowConfirm(false)}><X size={14} /></button>
        </div>
        <div className="modal-body">
          <div className="form-grid" style={{ gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Date {status}</label>
              <input type="date" className="form-control" value={confirmData.date}
                onChange={e => setConfirmData(p => ({ ...p, date: e.target.value }))}
                max={new Date().toISOString().split('T')[0]} />
            </div>
            <div className="form-group">
              <label className="form-label">Resolution Notes</label>
              <textarea className="form-control" rows={3} value={confirmData.notes}
                onChange={e => setConfirmData(p => ({ ...p, notes: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Presiding Kagawad</label>
              <input className="form-control" value={confirmData.kagawad}
                onChange={e => setConfirmData(p => ({ ...p, kagawad: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Secretary Name</label>
              <input className="form-control" value={confirmData.secretary}
                onChange={e => setConfirmData(p => ({ ...p, secretary: e.target.value }))} />
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={() => setShowConfirm(false)}>Cancel</button>
          <button className={`btn ${status === 'Escalated' ? 'btn-purple' : 'btn-success'}`}
            onClick={handleConfirmResolve} disabled={saving}>
            {saving ? <><span className="spinner" /> Saving...</> : `Confirm ${status}`}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <h2>Blotter — {refNum}</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-outline btn-sm" onClick={printRecord}><Printer size={12} /> Print</button>
            <button className="modal-close-btn" onClick={onClose}><X size={14} /></button>
          </div>
        </div>
        <div className="modal-body">
          {/* Section 1 - Complainee Info */}
          <h4 style={{ fontFamily: 'Playfair Display, serif', color: 'var(--navy)', marginBottom: 12, fontSize: 14 }}>1. Complainee Information</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, marginBottom: 20 }}>
            {[
              ['Reference No.', refNum],
              ['Full Name', record.full_name],
              ['Age', record.age],
              ['Civil Status', record.civil_status],
              ['Address', record.address],
              ['Occupation', record.occupation],
              ['Date of Incident', formatDate(record.petsa)],
              ['Time of Incident', formatTime(record.oras)],
              ['Complaint Against', record.complaint_against],
              ['Complaint Type', record.complaint_type],
              ['Date Submitted', formatDate(record.date_submitted)],
            ].map(([l, v]) => (
              <div key={l}>
                <p style={{ fontSize: 11, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{l}</p>
                <p style={{ fontSize: 13 }}>{v || '—'}</p>
              </div>
            ))}
          </div>
          {record.complaint_details && (
            <div style={{ background: 'var(--gray-50)', borderRadius: 8, padding: 12, marginBottom: 20 }}>
              <p style={{ fontSize: 11, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600, marginBottom: 4 }}>Complaint Details</p>
              <p style={{ fontSize: 13, lineHeight: 1.7 }}>{record.complaint_details}</p>
            </div>
          )}

          <div className="divider" />

          {/* Section 2 - Schedules */}
          <h4 style={{ fontFamily: 'Playfair Display, serif', color: 'var(--navy)', marginBottom: 12, fontSize: 14 }}>2. Schedule Management</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 20 }}>
            <ScheduleBlock slot={1} data={details} onChange={handleChange} locked={lockedSlots[1]} disabled={false} />
            <ScheduleBlock slot={2} data={details} onChange={handleChange} locked={lockedSlots[2]} disabled={!slot2Available && !details.schedule_date_2} />
            <ScheduleBlock slot={3} data={details} onChange={handleChange} locked={lockedSlots[3]} disabled={!slot3Available && !details.schedule_date_3} />
          </div>
          {!terminalReached && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 20 }}>
              <button className="btn btn-primary btn-sm" onClick={handleSaveSchedules} disabled={saving}>
                {saving ? <><span className="spinner" /> Saving...</> : 'Save Schedules'}
              </button>
            </div>
          )}

          {/* Section 3 - Resolution (if resolved/escalated) */}
          {(record.blotter_details_obj?.resolution_notes || record.blotter_details_obj?.date_resolved || record.blotter_details_obj?.date_escalated) && (
            <>
              <div className="divider" />
              <h4 style={{ fontFamily: 'Playfair Display, serif', color: 'var(--navy)', marginBottom: 12, fontSize: 14 }}>3. Resolution Details</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
                {[
                  ['Resolution Notes', record.blotter_details_obj?.resolution_notes],
                  ['Presiding Kagawad', record.blotter_details_obj?.presiding_kagawad],
                  ['Secretary Name', record.blotter_details_obj?.secretary_name],
                  ['Date Resolved/Escalated', formatDate(record.blotter_details_obj?.date_resolved || record.blotter_details_obj?.date_escalated)],
                ].map(([l, v]) => (
                  <div key={l}>
                    <p style={{ fontSize: 11, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{l}</p>
                    <p style={{ fontSize: 13 }}>{v || '—'}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="divider" />

          {/* Section 4 - Status Update */}
          <h4 style={{ fontFamily: 'Playfair Display, serif', color: 'var(--navy)', marginBottom: 12, fontSize: 14 }}>4. Status Update</h4>
          {locked && (
            <div className="locked-banner">
              <Lock size={14} />
              This record is locked ({record.status}). Unlock to make changes.
              <button className="btn btn-outline btn-sm" style={{ marginLeft: 'auto' }} onClick={handleUnlock} disabled={saving}>
                <Unlock size={12} /> Unlock
              </button>
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Status</label>
            <select className="form-control" value={status}
              onChange={e => setStatus(e.target.value)} disabled={locked} style={{ maxWidth: 220 }}>
              <option>Pending</option>
              <option>Scheduled</option>
              <option>Resolved</option>
              <option>Escalated</option>
            </select>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Close</button>
          {!locked && (
            <button className="btn btn-success" onClick={handleStatusSave} disabled={saving}>
              {saving ? <><span className="spinner" /> Saving...</> : 'Save Status'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function BlotterDashboard() {
  const [records, setRecords] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showDateRange, setShowDateRange] = useState(false);
  const [selected, setSelected] = useState(null);
  const [counts, setCounts] = useState({ total: 0, scheduled: 0, pending: 0, resolved: 0 });
  const navigate = useNavigate();
  const debounceRef = useRef();

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('blotter')
      .select(`*, blotter_details(*), blotter_reference_number(reference_number)`)
      .order('created_at', { ascending: false });
    if (data) {
      const enriched = data.map(b => ({ ...b, blotter_details_obj: b.blotter_details?.[0] || {} }));
      setRecords(enriched);
      setCounts({
        total: data.length,
        pending: data.filter(r => r.status === 'Pending').length,
        scheduled: data.filter(r => r.status === 'Scheduled').length,
        resolved: data.filter(r => r.status === 'Resolved').length,
      });
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      let f = [...records];
      if (search) {
        const q = search.toLowerCase();
        f = f.filter(r =>
          r.full_name?.toLowerCase().includes(q) ||
          r.complaint_against?.toLowerCase().includes(q) ||
          r.complaint_type?.toLowerCase().includes(q) ||
          r.blotter_reference_number?.[0]?.reference_number?.toLowerCase().includes(q) ||
          r.status?.toLowerCase().includes(q)
        );
      }
      if (statusFilter) f = f.filter(r => r.status === statusFilter);
      if (dateFrom) f = f.filter(r => r.petsa >= dateFrom);
      if (dateTo) f = f.filter(r => r.petsa <= dateTo);
      setFiltered(f);
    }, 300);
  }, [search, statusFilter, dateFrom, dateTo, records]);

  const resetFilters = () => { setSearch(''); setStatusFilter(''); setDateFrom(''); setDateTo(''); setShowDateRange(false); };

  const printAll = () => {
    const win = window.open('', '_blank');
    const rows = records.map(r => `
      <tr>
        <td>${r.blotter_reference_number?.[0]?.reference_number || ''}</td>
        <td>${r.full_name}</td>
        <td>${r.complaint_against}</td>
        <td>${r.complaint_type}</td>
        <td>${formatDate(r.petsa)}</td>
        <td>${r.status}</td>
        <td>${getNextSchedule(r.blotter_details_obj, r.status)}</td>
      </tr>`).join('');
    win.document.write(`<!DOCTYPE html><html><head><title>Blotter Records</title>
      <style>body{font-family:Arial,sans-serif;font-size:11px;margin:20px}
      h2{font-size:16px}table{width:100%;border-collapse:collapse}
      th,td{border:1px solid #ddd;padding:6px}th{background:#f3f4f6;font-weight:700}
      .summary{display:flex;gap:20px;margin-bottom:16px}.s{background:#f3f4f6;padding:6px 12px;border-radius:6px}
      @media print{button{display:none}}</style></head><body>
      <h2>Barangay Tugtug — Blotter Records Report</h2>
      <p>Printed: ${new Date().toLocaleString('en-PH')}</p>
      <div class="summary">
        <div class="s">Total: <strong>${counts.total}</strong></div>
        <div class="s">Pending: <strong>${counts.pending}</strong></div>
        <div class="s">Scheduled: <strong>${counts.scheduled}</strong></div>
        <div class="s">Resolved: <strong>${counts.resolved}</strong></div>
      </div>
      <table><thead><tr><th>Reference No.</th><th>Complainee</th><th>Complaint Against</th><th>Type</th><th>Date Filed</th><th>Status</th><th>Next Schedule</th></tr></thead>
      <tbody>${rows}</tbody></table>
      <br/><button onclick="window.print()">🖨 Print / Save as PDF</button></body></html>`);
    win.document.close();
    setTimeout(() => win.print(), 600);
  };

  return (
    <AdminLayout>
      <div className="page-header">
        <h1>Blotter Dashboard</h1>
        <p>Manage blotter cases, hearings, and resolutions.</p>
      </div>

      <div className="summary-cards">
        {[['Total Cases', counts.total], ['Pending', counts.pending], ['Scheduled', counts.scheduled], ['Resolved', counts.resolved]].map(([l, v]) => (
          <div key={l} className="summary-card">
            <div className="summary-card-value">{v}</div>
            <div className="summary-card-label">{l}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', flex: 1 }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)' }} />
              <input className="form-control" style={{ paddingLeft: 34 }} placeholder="Search name, reference, type…"
                value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            {['Pending', 'Scheduled', 'Resolved', 'Escalated'].map(s => (
              <button key={s} className={`btn btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setStatusFilter(statusFilter === s ? '' : s)}>{s}</button>
            ))}
            <button className={`btn btn-sm ${statusFilter === 'Scheduled' ? 'btn-gold' : 'btn-outline'}`}
              onClick={() => setStatusFilter('Scheduled')}>Hearings</button>
            <button className={`btn btn-sm ${showDateRange ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setShowDateRange(p => !p)}>Date Range</button>
            <button className="btn btn-outline btn-sm" onClick={resetFilters}>Display All</button>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-outline btn-sm" onClick={printAll}><Printer size={14} /> Print All</button>
            <button className="btn btn-primary btn-sm" onClick={() => { sessionStorage.setItem('brgy_from_admin', '1'); navigate('/blotter'); }}>
              <Plus size={14} /> New Report
            </button>
          </div>
        </div>

        {showDateRange && (
          <div style={{ padding: '12px 24px', background: 'var(--gray-50)', display: 'flex', gap: 12, alignItems: 'center' }}>
            <label className="form-label" style={{ marginBottom: 0 }}>From:</label>
            <input type="date" className="form-control" style={{ width: 160 }} value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
            <label className="form-label" style={{ marginBottom: 0 }}>To:</label>
            <input type="date" className="form-control" style={{ width: 160 }} value={dateTo} onChange={e => setDateTo(e.target.value)} />
          </div>
        )}

        <div className="table-wrapper">
          {loading ? (
            <div className="loading-state"><span className="spinner spinner-dark" /><p>Loading records…</p></div>
          ) : filtered.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--gray-400)' }}>No records found.</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Reference No.</th><th>Complainee</th><th>Complaint Against</th>
                  <th>Type</th><th>Date Filed</th><th>Status</th><th>Next Schedule</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => (
                  <tr key={r.blotter_id}>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{r.blotter_reference_number?.[0]?.reference_number || '—'}</td>
                    <td style={{ fontWeight: 500 }}>{r.full_name}</td>
                    <td>{r.complaint_against}</td>
                    <td>{r.complaint_type}</td>
                    <td>{formatDate(r.petsa)}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td style={{ fontSize: 12, color: 'var(--gray-500)' }}>{getNextSchedule(r.blotter_details_obj, r.status)}</td>
                    <td>
                      <button className="btn btn-sm btn-success" onClick={() => setSelected(r)}>Update</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {selected && (
        <BlotterModal
          record={selected}
          onClose={() => setSelected(null)}
          onSave={() => { setSelected(null); fetchRecords(); }}
        />
      )}
    </AdminLayout>
  );
}
