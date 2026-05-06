import React, { useState, useEffect, useRef } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import StatusBadge from '../../components/ui/StatusBadge';
import supabase from '../../lib/supabase';
import { formatDate } from '../../utils/helpers';
import { Search, Printer } from 'lucide-react';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function DocHistory() {
  const [records, setRecords] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(false);
  const [years, setYears] = useState([]);
  const [selYear, setSelYear] = useState(new Date().getFullYear());
  const [selMonth, setSelMonth] = useState(new Date().getMonth() + 1);
  const [search, setSearch] = useState('');
  const [counts, setCounts] = useState({ total: 0, pending: 0, processing: 0, ready: 0, released: 0 });
  const debounceRef = useRef();

  useEffect(() => {
    supabase.from('document_request').select('date').then(({ data }) => {
      if (data) {
        const yrs = [...new Set(data.map(r => new Date(r.date).getFullYear()))].sort((a, b) => b - a);
        setYears(yrs.length ? yrs : [new Date().getFullYear()]);
      }
    });
    fetchRecords(selYear, selMonth);
    // eslint-disable-next-line
  }, []);

  const fetchRecords = async (year, month) => {
    setLoading(true);
    const from = `${year}-${String(month).padStart(2, '0')}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const to = `${year}-${String(month).padStart(2, '0')}-${lastDay}`;
    const { data } = await supabase
      .from('document_request')
      .select(`*, resident_information(*), documents(*), document_reference_number(reference_number)`)
      .gte('date', from).lte('date', to)
      .order('date', { ascending: false });
    if (data) {
      setRecords(data);
      updateCounts(data);
    }
    setLoading(false);
  };

  const updateCounts = (data) => {
    setCounts({
      total: data.length,
      pending: data.filter(r => r.status === 'Pending').length,
      processing: data.filter(r => r.status === 'Processing').length,
      ready: data.filter(r => r.status === 'Ready').length,
      released: data.filter(r => r.status === 'Released').length,
    });
  };

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (!search) { setFiltered(records); return; }
      const q = search.toLowerCase();
      setFiltered(records.filter(r =>
        r.resident_information?.first_name?.toLowerCase().includes(q) ||
        r.resident_information?.last_name?.toLowerCase().includes(q) ||
        r.document_reference_number?.[0]?.reference_number?.toLowerCase().includes(q) ||
        r.documents?.document_name?.toLowerCase().includes(q) ||
        r.status?.toLowerCase().includes(q)
      ));
    }, 300);
  }, [search, records]);

  useEffect(() => { setFiltered(records); updateCounts(records); }, [records]);

  const handleApply = () => { setSearch(''); fetchRecords(selYear, selMonth); };

  const handleDisplayAll = async () => {
    setSearch('');
    setLoading(true);
    const { data } = await supabase
      .from('document_request')
      .select(`*, resident_information(*), documents(*), document_reference_number(reference_number)`)
      .order('date', { ascending: false });
    if (data) { setRecords(data); updateCounts(data); }
    setLoading(false);
  };

  const printReport = () => {
    const win = window.open('', '_blank');
    const rows = filtered.map(r => `<tr>
      <td>${r.request_id}</td>
      <td>${r.document_reference_number?.[0]?.reference_number || ''}</td>
      <td>${r.resident_information?.first_name || ''} ${r.resident_information?.last_name || ''}</td>
      <td>${r.resident_information?.sex || ''}</td>
      <td>${r.resident_information?.contact_number || ''}</td>
      <td>${r.purpose || ''}</td>
      <td>${formatDate(r.date)}</td>
      <td>${r.documents?.document_name || ''}</td>
      <td>${r.quantity}</td>
      <td>${r.status}</td>
    </tr>`).join('');
    win.document.write(`<!DOCTYPE html><html><head><title>Document History</title>
      <style>body{font-family:Arial,sans-serif;font-size:10px;margin:20px}
      h2{font-size:15px}table{width:100%;border-collapse:collapse}
      th,td{border:1px solid #ddd;padding:5px}th{background:#f3f4f6;font-weight:700}
      .summary{display:flex;gap:12px;margin-bottom:12px}.s{background:#f3f4f6;padding:5px 10px;border-radius:4px}
      @media print{button{display:none}}</style></head><body>
      <h2>Barangay Tugtug — Document Request History</h2>
      <p>${MONTHS[selMonth - 1]} ${selYear} | Printed: ${new Date().toLocaleString('en-PH')}</p>
      <div class="summary">
        <div class="s">Total: <strong>${counts.total}</strong></div>
        <div class="s">Pending: <strong>${counts.pending}</strong></div>
        <div class="s">Processing: <strong>${counts.processing}</strong></div>
        <div class="s">Ready: <strong>${counts.ready}</strong></div>
        <div class="s">Released: <strong>${counts.released}</strong></div>
      </div>
      <table><thead><tr><th>ID</th><th>Ref No.</th><th>Name</th><th>Sex</th><th>Contact</th>
      <th>Purpose</th><th>Date</th><th>Document</th><th>Qty</th><th>Status</th></tr></thead>
      <tbody>${rows}</tbody></table>
      <br/><button onclick="window.print()">🖨 Print / Save as PDF</button></body></html>`);
    win.document.close();
    setTimeout(() => win.print(), 500);
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
        <select className="form-control" style={{ width: 120 }} value={selMonth} onChange={e => setSelMonth(Number(e.target.value))}>
          {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
        <select className="form-control" style={{ width: 100 }} value={selYear} onChange={e => setSelYear(Number(e.target.value))}>
          {years.map(y => <option key={y}>{y}</option>)}
        </select>
        <button className="btn btn-primary btn-sm" onClick={handleApply}>Apply</button>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)' }} />
          <input className="form-control" style={{ paddingLeft: 34 }} placeholder="Search within results…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button className="btn btn-outline btn-sm" onClick={handleDisplayAll}>Display All</button>
        <button className="btn btn-outline btn-sm" onClick={printReport}><Printer size={14} /> Print</button>
      </div>

      {/* Summary chips */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {[['Total', counts.total, '#e0e7ff'], ['Pending', counts.pending, '#fef3c7'], ['Processing', counts.processing, '#dbeafe'], ['Ready', counts.ready, '#d1fae5'], ['Released', counts.released, '#ede9fe']].map(([l, v, bg]) => (
          <div key={l} style={{ background: bg, borderRadius: 20, padding: '4px 14px', fontSize: 12, fontWeight: 600 }}>
            {l}: {v}
          </div>
        ))}
      </div>

      <div className="table-wrapper">
        {loading ? (
          <div className="loading-state"><span className="spinner spinner-dark" /></div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--gray-400)' }}>No records found for this period.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>ID</th><th>Reference No.</th><th>Full Name</th><th>Sex</th><th>Contact</th>
                <th>Purpose</th><th>Date</th><th>Document Type</th><th>Qty</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => (
                <tr key={r.request_id}>
                  <td style={{ fontSize: 12, color: 'var(--gray-400)' }}>{r.request_id}</td>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{r.document_reference_number?.[0]?.reference_number || '—'}</td>
                  <td>{r.resident_information?.first_name} {r.resident_information?.last_name}</td>
                  <td>{r.resident_information?.sex === 'M' ? 'Male' : r.resident_information?.sex === 'F' ? 'Female' : 'Other'}</td>
                  <td>{r.resident_information?.contact_number}</td>
                  <td style={{ maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.purpose}</td>
                  <td>{formatDate(r.date)}</td>
                  <td>{r.documents?.document_name}</td>
                  <td>{r.quantity}</td>
                  <td><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function BlotterHistory() {
  const [records, setRecords] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(false);
  const [years, setYears] = useState([]);
  const [selYear, setSelYear] = useState(new Date().getFullYear());
  const [selMonth, setSelMonth] = useState(new Date().getMonth() + 1);
  const [search, setSearch] = useState('');
  const [counts, setCounts] = useState({ total: 0, pending: 0, scheduled: 0, resolved: 0, escalated: 0 });
  const debounceRef = useRef();

  useEffect(() => {
    supabase.from('blotter').select('petsa').then(({ data }) => {
      if (data) {
        const yrs = [...new Set(data.filter(r => r.petsa).map(r => new Date(r.petsa).getFullYear()))].sort((a, b) => b - a);
        setYears(yrs.length ? yrs : [new Date().getFullYear()]);
      }
    });
    fetchRecords(selYear, selMonth);
    // eslint-disable-next-line
  }, []);

  const fetchRecords = async (year, month) => {
    setLoading(true);
    const from = `${year}-${String(month).padStart(2, '0')}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const to = `${year}-${String(month).padStart(2, '0')}-${lastDay}`;
    const { data } = await supabase
      .from('blotter')
      .select(`*, blotter_details(*), blotter_reference_number(reference_number)`)
      .gte('petsa', from).lte('petsa', to)
      .order('petsa', { ascending: false });
    if (data) {
      const enriched = data.map(b => ({ ...b, blotter_details_obj: b.blotter_details?.[0] || {} }));
      setRecords(enriched);
      updateCounts(enriched);
    }
    setLoading(false);
  };

  const updateCounts = (data) => {
    setCounts({
      total: data.length,
      pending: data.filter(r => r.status === 'Pending').length,
      scheduled: data.filter(r => r.status === 'Scheduled').length,
      resolved: data.filter(r => r.status === 'Resolved').length,
      escalated: data.filter(r => r.status === 'Escalated').length,
    });
  };

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      if (!search) { setFiltered(records); return; }
      const q = search.toLowerCase();
      setFiltered(records.filter(r =>
        r.full_name?.toLowerCase().includes(q) ||
        r.complaint_against?.toLowerCase().includes(q) ||
        r.complaint_type?.toLowerCase().includes(q) ||
        r.blotter_reference_number?.[0]?.reference_number?.toLowerCase().includes(q) ||
        r.status?.toLowerCase().includes(q)
      ));
    }, 300);
  }, [search, records]);

  useEffect(() => { setFiltered(records); updateCounts(records); }, [records]);

  const handleApply = () => { setSearch(''); fetchRecords(selYear, selMonth); };

  const handleDisplayAll = async () => {
    setSearch('');
    setLoading(true);
    const { data } = await supabase
      .from('blotter')
      .select(`*, blotter_details(*), blotter_reference_number(reference_number)`)
      .order('petsa', { ascending: false });
    if (data) {
      const enriched = data.map(b => ({ ...b, blotter_details_obj: b.blotter_details?.[0] || {} }));
      setRecords(enriched);
      updateCounts(enriched);
    }
    setLoading(false);
  };

  const getNextSchedule = (details, status) => {
    if (!details || ['Resolved', 'Escalated'].includes(status)) return '—';
    for (let i = 1; i <= 3; i++) {
      const d = details[`schedule_date_${i}`];
      const o = details[`schedule_outcome_${i}`];
      if (d && !o) return formatDate(d);
    }
    return '—';
  };

  const printReport = () => {
    const win = window.open('', '_blank');
    const rows = filtered.map(r => `<tr>
      <td>${r.blotter_reference_number?.[0]?.reference_number || ''}</td>
      <td>${r.full_name}</td>
      <td>${r.complaint_against}</td>
      <td>${r.complaint_type}</td>
      <td>${formatDate(r.petsa)}</td>
      <td>${r.status}</td>
      <td>${getNextSchedule(r.blotter_details_obj, r.status)}</td>
    </tr>`).join('');
    win.document.write(`<!DOCTYPE html><html><head><title>Blotter History</title>
      <style>body{font-family:Arial,sans-serif;font-size:10px;margin:20px}
      h2{font-size:15px}table{width:100%;border-collapse:collapse}
      th,td{border:1px solid #ddd;padding:5px}th{background:#f3f4f6;font-weight:700}
      .summary{display:flex;gap:12px;margin-bottom:12px}.s{background:#f3f4f6;padding:5px 10px;border-radius:4px}
      @media print{button{display:none}}</style></head><body>
      <h2>Barangay Tugtug — Blotter History</h2>
      <p>${MONTHS[selMonth - 1]} ${selYear} | Printed: ${new Date().toLocaleString('en-PH')}</p>
      <div class="summary">
        <div class="s">Total: <strong>${counts.total}</strong></div>
        <div class="s">Pending: <strong>${counts.pending}</strong></div>
        <div class="s">Scheduled: <strong>${counts.scheduled}</strong></div>
        <div class="s">Resolved: <strong>${counts.resolved}</strong></div>
        <div class="s">Escalated: <strong>${counts.escalated}</strong></div>
      </div>
      <table><thead><tr><th>Ref No.</th><th>Name</th><th>Complaint Against</th><th>Type</th><th>Date Filed</th><th>Status</th><th>Next Schedule</th></tr></thead>
      <tbody>${rows}</tbody></table>
      <br/><button onclick="window.print()">🖨 Print / Save as PDF</button></body></html>`);
    win.document.close();
    setTimeout(() => win.print(), 500);
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
        <select className="form-control" style={{ width: 120 }} value={selMonth} onChange={e => setSelMonth(Number(e.target.value))}>
          {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
        <select className="form-control" style={{ width: 100 }} value={selYear} onChange={e => setSelYear(Number(e.target.value))}>
          {years.map(y => <option key={y}>{y}</option>)}
        </select>
        <button className="btn btn-primary btn-sm" onClick={handleApply}>Apply</button>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)' }} />
          <input className="form-control" style={{ paddingLeft: 34 }} placeholder="Search within results…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <button className="btn btn-outline btn-sm" onClick={handleDisplayAll}>Display All</button>
        <button className="btn btn-outline btn-sm" onClick={printReport}><Printer size={14} /> Print</button>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {[['Total', counts.total, '#e0e7ff'], ['Pending', counts.pending, '#fef3c7'], ['Scheduled', counts.scheduled, '#dbeafe'], ['Resolved', counts.resolved, '#d1fae5'], ['Escalated', counts.escalated, '#ede9fe']].map(([l, v, bg]) => (
          <div key={l} style={{ background: bg, borderRadius: 20, padding: '4px 14px', fontSize: 12, fontWeight: 600 }}>
            {l}: {v}
          </div>
        ))}
      </div>

      <div className="table-wrapper">
        {loading ? (
          <div className="loading-state"><span className="spinner spinner-dark" /></div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--gray-400)' }}>No records found for this period.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Reference No.</th><th>Full Name</th><th>Complaint Against</th>
                <th>Type</th><th>Date Filed</th><th>Status</th><th>Next Schedule</th>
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
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default function RecordHistory() {
  const [tab, setTab] = useState(() => sessionStorage.getItem('brgy_history_tab') || 'documents');
  const setActiveTab = (t) => { sessionStorage.setItem('brgy_history_tab', t); setTab(t); };

  return (
    <AdminLayout>
      <div className="page-header">
        <h1>Record History</h1>
        <p>Browse historical records by month and year.</p>
      </div>
      <div className="tab-bar">
        <button className={`tab-btn ${tab === 'documents' ? 'active' : ''}`} onClick={() => setActiveTab('documents')}>
          Document Request History
        </button>
        <button className={`tab-btn ${tab === 'blotter' ? 'active' : ''}`} onClick={() => setActiveTab('blotter')}>
          Blotter History
        </button>
      </div>
      <div className="card">
        <div className="card-body">
          {tab === 'documents' ? <DocHistory /> : <BlotterHistory />}
        </div>
      </div>
    </AdminLayout>
  );
}
