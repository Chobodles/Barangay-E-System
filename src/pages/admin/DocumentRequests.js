import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/admin/AdminLayout';
import StatusBadge from '../../components/ui/StatusBadge';
import supabase from '../../lib/supabase';
import { formatDate, formatCurrency } from '../../utils/helpers';
import { useToast } from '../../components/ui/Toast';
import { Search, Plus, Printer, X, Lock, Unlock } from 'lucide-react';

function UpdateModal({ record, onClose, onSave }) {
  const [status, setStatus] = useState(record.status);
  const [locked, setLocked] = useState(record.status === 'Released');
  const [saving, setSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [releaseDate, setReleaseDate] = useState(record.date_released || new Date().toISOString().split('T')[0]);
  const toast = useToast();

  const res = record.resident_information;
  const doc = record.documents;
  const refNum = record.document_reference_number?.[0]?.reference_number;

  const handleUnlock = async () => {
    setSaving(true);
    const { error } = await supabase
      .from('document_request')
      .update({ date_released: null, status: 'Pending' })
      .eq('request_id', record.request_id);
    if (error) { toast('Unlock failed', 'error'); setSaving(false); return; }
    setLocked(false); setStatus('Pending'); setSaving(false);
    toast('Record unlocked for editing');
  };

  const handleSave = async () => {
    if (status === 'Released') { setShowConfirm(true); return; }
    setSaving(true);
    const { error } = await supabase
      .from('document_request')
      .update({ status })
      .eq('request_id', record.request_id);
    if (error) { toast('Save failed', 'error'); setSaving(false); return; }
    toast('Status updated successfully');
    setSaving(false);
    onSave();
  };

  const handleRelease = async () => {
    setSaving(true);
    const { error } = await supabase
      .from('document_request')
      .update({ status: 'Released', date_released: releaseDate })
      .eq('request_id', record.request_id);
    if (error) { toast('Save failed', 'error'); setSaving(false); return; }
    toast('Document marked as Released');
    setSaving(false); setShowConfirm(false);
    onSave();
  };

  const InfoRow = ({ label, value }) => (
    <div>
      <p style={{ fontSize: 11, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{label}</p>
      <p style={{ fontSize: 14, color: 'var(--gray-800)' }}>{value || '—'}</p>
    </div>
  );

  if (showConfirm) return (
    <div className="modal-overlay">
      <div className="modal modal-sm">
        <div className="modal-header">
          <h2>Confirm Release</h2>
          <button className="modal-close-btn" onClick={() => setShowConfirm(false)}><X size={14} /></button>
        </div>
        <div className="modal-body">
          <p style={{ marginBottom: 16, color: 'var(--gray-600)' }}>Please confirm the release date for this document.</p>
          <div className="form-group">
            <label className="form-label">Date Released</label>
            <input type="date" className="form-control" value={releaseDate}
              onChange={e => setReleaseDate(e.target.value)}
              max={new Date().toISOString().split('T')[0]} />
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={() => setShowConfirm(false)}>Cancel</button>
          <button className="btn btn-success" onClick={handleRelease} disabled={saving}>
            {saving ? <><span className="spinner" /> Saving...</> : 'Confirm Release'}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal modal-lg">
        <div className="modal-header">
          <h2>Document Request — {refNum}</h2>
          <button className="modal-close-btn" onClick={onClose}><X size={14} /></button>
        </div>
        <div className="modal-body">
          <h4 style={{ fontFamily: 'Playfair Display, serif', color: 'var(--navy)', marginBottom: 12, fontSize: 14 }}>Resident Information</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 20 }}>
            <InfoRow label="Resident ID" value={res?.resident_id} />
            <InfoRow label="Full Name" value={`${res?.first_name || ''} ${res?.last_name || ''}`} />
            <InfoRow label="Sex" value={res?.sex === 'M' ? 'Male' : res?.sex === 'F' ? 'Female' : 'Other'} />
            <InfoRow label="Birthdate" value={formatDate(res?.birthday)} />
            <InfoRow label="Contact" value={res?.contact_number} />
            <InfoRow label="Civil Status" value={res?.civil_status} />
          </div>

          <div className="divider" />
          <h4 style={{ fontFamily: 'Playfair Display, serif', color: 'var(--navy)', marginBottom: 12, fontSize: 14 }}>Request Information</h4>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 20 }}>
            <InfoRow label="Document Type" value={doc?.document_name} />
            <InfoRow label="Category" value={doc?.category} />
            <InfoRow label="Quantity" value={record.quantity} />
            <InfoRow label="Purpose" value={record.purpose} />
            <InfoRow label="Date Requested" value={formatDate(record.date)} />
            <InfoRow label="Date Released" value={record.date_released ? formatDate(record.date_released) : 'Not yet released'} />
            <InfoRow label="Processing Fee" value={formatCurrency(doc?.price)} />
          </div>

          <div className="divider" />
          <h4 style={{ fontFamily: 'Playfair Display, serif', color: 'var(--navy)', marginBottom: 12, fontSize: 14 }}>Update Status</h4>
          {locked && (
            <div className="locked-banner">
              <Lock size={14} />
              This record is locked (Released). Unlock to make changes.
              <button className="btn btn-outline btn-sm" style={{ marginLeft: 'auto' }} onClick={handleUnlock} disabled={saving}>
                <Unlock size={12} /> Unlock to Edit
              </button>
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Status</label>
            <select className="form-control" value={status}
              onChange={e => setStatus(e.target.value)} disabled={locked} style={{ maxWidth: 220 }}>
              <option>Pending</option>
              <option>Processing</option>
              <option>Ready</option>
              <option>Released</option>
            </select>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Close</button>
          {!locked && (
            <button className="btn btn-success" onClick={handleSave} disabled={saving}>
              {saving ? <><span className="spinner" /> Saving...</> : 'Save Changes'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DocumentRequests() {
  const [records, setRecords] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showDateRange, setShowDateRange] = useState(false);
  const [selected, setSelected] = useState(null);
  const [counts, setCounts] = useState({ total: 0, pending: 0, processing: 0, ready: 0 });
  const navigate = useNavigate();
  const debounceRef = useRef();

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('document_request')
      .select(`*, resident_information(*), documents(*), document_reference_number(reference_number)`)
      .order('created_at', { ascending: false });
    if (data) {
      setRecords(data);
      setCounts({
        total: data.length,
        pending: data.filter(r => r.status === 'Pending').length,
        processing: data.filter(r => r.status === 'Processing').length,
        ready: data.filter(r => r.status === 'Ready').length,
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
          r.resident_information?.first_name?.toLowerCase().includes(q) ||
          r.resident_information?.last_name?.toLowerCase().includes(q) ||
          r.purpose?.toLowerCase().includes(q) ||
          r.status?.toLowerCase().includes(q) ||
          r.documents?.document_name?.toLowerCase().includes(q) ||
          r.document_reference_number?.[0]?.reference_number?.toLowerCase().includes(q)
        );
      }
      if (statusFilter) f = f.filter(r => r.status === statusFilter);
      if (dateFrom) f = f.filter(r => r.date >= dateFrom);
      if (dateTo) f = f.filter(r => r.date <= dateTo);
      setFiltered(f);
    }, 300);
  }, [search, statusFilter, dateFrom, dateTo, records]);

  const resetFilters = () => { setSearch(''); setStatusFilter(''); setDateFrom(''); setDateTo(''); setShowDateRange(false); };

  const printAll = () => {
    const win = window.open('', '_blank');
    const rows = records.map(r => `
      <tr>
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
    win.document.write(`<!DOCTYPE html><html><head><title>Document Requests</title>
      <style>body{font-family:Arial,sans-serif;font-size:11px;margin:20px}
      h2{font-size:16px;margin-bottom:4px}.sub{color:#666;margin-bottom:16px}
      table{width:100%;border-collapse:collapse}th,td{border:1px solid #ddd;padding:6px;text-align:left}
      th{background:#f3f4f6;font-weight:700}.summary{display:flex;gap:20px;margin-bottom:16px;font-size:12px}
      .s{background:#f3f4f6;padding:8px 12px;border-radius:6px}
      @media print{button{display:none}}</style></head><body>
      <h2>Barangay Tugtug — Document Requests Report</h2>
      <p class="sub">Printed: ${new Date().toLocaleString('en-PH')}</p>
      <div class="summary">
        <div class="s">Total: <strong>${counts.total}</strong></div>
        <div class="s">Pending: <strong>${counts.pending}</strong></div>
        <div class="s">Processing: <strong>${counts.processing}</strong></div>
        <div class="s">Ready: <strong>${counts.ready}</strong></div>
      </div>
      <table><thead><tr><th>ID</th><th>Reference No.</th><th>Name</th><th>Sex</th><th>Contact</th>
      <th>Purpose</th><th>Date</th><th>Document Type</th><th>Qty</th><th>Status</th></tr></thead>
      <tbody>${rows}</tbody></table>
      <br/><button onclick="window.print()">🖨 Print / Save as PDF</button>
      </body></html>`);
    win.document.close();
    setTimeout(() => win.print(), 600);
  };

  return (
    <AdminLayout>
      <div className="page-header">
        <h1>Document Requests</h1>
        <p>Manage and update document request records.</p>
      </div>

      <div className="summary-cards">
        {[
          ['Total Requests', counts.total],
          ['Pending', counts.pending],
          ['Processing', counts.processing],
          ['Ready for Pickup', counts.ready],
        ].map(([label, val]) => (
          <div key={label} className="summary-card">
            <div className="summary-card-value">{val}</div>
            <div className="summary-card-label">{label}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', flex: 1 }}>
            <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)' }} />
              <input className="form-control" style={{ paddingLeft: 34 }} placeholder="Search name, reference, document…"
                value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            {['Processing', 'Pending', 'Ready', 'Released'].map(s => (
              <button key={s} className={`btn btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setStatusFilter(statusFilter === s ? '' : s)}>{s}</button>
            ))}
            <button className={`btn btn-sm ${showDateRange ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setShowDateRange(p => !p)}>Date Range</button>
            <button className="btn btn-outline btn-sm" onClick={resetFilters}>Display All</button>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-outline btn-sm" onClick={printAll}><Printer size={14} /> Print All</button>
            <button className="btn btn-primary btn-sm" onClick={() => {
              sessionStorage.setItem('brgy_from_admin', '1');
              navigate('/document-request');
            }}><Plus size={14} /> New Request</button>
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
                  <th>ID</th><th>Reference No.</th><th>Full Name</th><th>Sex</th><th>Contact</th>
                  <th>Purpose</th><th>Date</th><th>Document Type</th><th>Qty</th><th>Status</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => {
                  const isReleased = r.status === 'Released';
                  return (
                    <tr key={r.request_id} style={{ opacity: isReleased ? 0.6 : 1 }}>
                      <td style={{ color: 'var(--gray-400)', fontSize: 12 }}>{r.request_id}</td>
                      <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{r.document_reference_number?.[0]?.reference_number || '—'}</td>
                      <td style={{ fontWeight: 500 }}>{r.resident_information?.first_name} {r.resident_information?.last_name}</td>
                      <td>{r.resident_information?.sex === 'M' ? 'Male' : r.resident_information?.sex === 'F' ? 'Female' : 'Other'}</td>
                      <td>{r.resident_information?.contact_number}</td>
                      <td style={{ maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.purpose}</td>
                      <td>{formatDate(r.date)}</td>
                      <td>{r.documents?.document_name}</td>
                      <td>{r.quantity}</td>
                      <td><StatusBadge status={r.status} /></td>
                      <td>
                        <button
                          className={`btn btn-sm ${isReleased ? 'btn-purple' : 'btn-success'}`}
                          onClick={() => setSelected(r)}>
                          {isReleased ? 'View/Unlock' : 'Update'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {selected && (
        <UpdateModal
          record={selected}
          onClose={() => setSelected(null)}
          onSave={() => { setSelected(null); fetchRecords(); }}
        />
      )}
    </AdminLayout>
  );
}
