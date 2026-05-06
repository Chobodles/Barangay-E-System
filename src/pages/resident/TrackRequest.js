import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import ResidentLayout from '../../components/resident/ResidentLayout';
import supabase from '../../lib/supabase';
import { formatDate, formatTime, formatCurrency } from '../../utils/helpers';
import { Search } from 'lucide-react';

function ProgressStep({ label, step, current }) {
  const done = current > step;
  const active = current === step;
  return (
    <div className={`progress-step ${done ? 'completed' : ''} ${active ? 'active' : ''}`}>
      <div className="progress-step-circle">{done ? '✓' : step}</div>
      <div className="progress-step-label">{label}</div>
    </div>
  );
}

function BlotterResult({ data }) {
  const { ref, blotter, details } = data;
  const stepMap = { Pending: 1, Scheduled: 2, Resolved: 3, Escalated: 3 };
  const step = stepMap[blotter.status] || 1;

  const schedules = [
    { date: details?.schedule_date_1, time: details?.schedule_time_1, details: details?.schedule_details_1, outcome: details?.schedule_outcome_1 },
    { date: details?.schedule_date_2, time: details?.schedule_time_2, details: details?.schedule_details_2, outcome: details?.schedule_outcome_2 },
    { date: details?.schedule_date_3, time: details?.schedule_time_3, details: details?.schedule_details_3, outcome: details?.schedule_outcome_3 },
  ].filter(s => s.date);

  return (
    <div style={{ background: 'white', borderRadius: 16, overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.14)' }}>
      <div style={{ background: 'var(--navy)', padding: '24px 28px', color: 'white' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <p style={{ fontSize: 11, opacity: 0.6, textTransform: 'uppercase', letterSpacing: 1 }}>Reference Number</p>
            <h2 style={{ fontFamily: 'monospace', fontSize: 22, letterSpacing: 2 }}>{ref}</h2>
          </div>
          <span className={`badge badge-${blotter.status.toLowerCase()}`} style={{ fontSize: 12 }}>{blotter.status}</span>
        </div>
      </div>

      <div style={{ padding: 28 }}>
        <div className="progress-steps" style={{ marginBottom: 28 }}>
          <ProgressStep label="Submitted" step={1} current={step} />
          <ProgressStep label="Scheduled" step={2} current={step} />
          <ProgressStep label={blotter.status === 'Escalated' ? 'Escalated' : 'Resolved'} step={3} current={step} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
          {[
            ['Complainee', blotter.full_name],
            ['Complaint Against', blotter.complaint_against],
            ['Complaint Type', blotter.complaint_type],
            ['Date of Incident', formatDate(blotter.petsa)],
            ['Time of Incident', formatTime(blotter.oras)],
            ['Date Filed', formatDate(blotter.date_submitted)],
            ['Processing Fee', 'Free'],
          ].map(([label, value]) => (
            <div key={label}>
              <p style={{ fontSize: 11, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{label}</p>
              <p style={{ fontSize: 14, color: 'var(--gray-800)', fontWeight: 500 }}>{value || '—'}</p>
            </div>
          ))}
        </div>

        {blotter.complaint_details && (
          <div style={{ background: 'var(--gray-50)', borderRadius: 8, padding: 14, marginBottom: 20 }}>
            <p style={{ fontSize: 11, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600, marginBottom: 6 }}>Complaint Details</p>
            <p style={{ fontSize: 13, color: 'var(--gray-700)', lineHeight: 1.7 }}>{blotter.complaint_details}</p>
          </div>
        )}

        {schedules.length > 0 && (
          <>
            <p style={{ fontSize: 12, color: 'var(--gray-500)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 }}>Hearing Schedule(s)</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {schedules.map((s, i) => (
                <div key={i} style={{
                  border: '1px solid var(--gray-200)', borderRadius: 8, padding: '12px 16px',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                }}>
                  <div>
                    <p style={{ fontWeight: 600, fontSize: 13 }}>Hearing {i + 1} — {formatDate(s.date)} at {formatTime(s.time)}</p>
                    {s.details && <p style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 2 }}>{s.details}</p>}
                  </div>
                  {s.outcome && <span className={`badge badge-${s.outcome.toLowerCase().includes('resolved') ? 'resolved' : s.outcome.toLowerCase().includes('escalated') ? 'escalated' : 'scheduled'}`}>{s.outcome}</span>}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function DocumentResult({ data }) {
  const { ref, request, resident, document: doc } = data;
  const stepMap = { Pending: 1, Processing: 2, Ready: 3, Released: 3 };
  const step = stepMap[request.status] || 1;

  return (
    <div style={{ background: 'white', borderRadius: 16, overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.14)' }}>
      <div style={{ background: 'var(--navy)', padding: '24px 28px', color: 'white' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <p style={{ fontSize: 11, opacity: 0.6, textTransform: 'uppercase', letterSpacing: 1 }}>Reference Number</p>
            <h2 style={{ fontFamily: 'monospace', fontSize: 22, letterSpacing: 2 }}>{ref}</h2>
          </div>
          <span className={`badge badge-${request.status.toLowerCase()}`} style={{ fontSize: 12 }}>{request.status}</span>
        </div>
      </div>

      <div style={{ padding: 28 }}>
        <div className="progress-steps" style={{ marginBottom: 28 }}>
          <ProgressStep label="Submitted" step={1} current={step} />
          <ProgressStep label="Processing" step={2} current={step} />
          <ProgressStep label={request.status === 'Released' ? 'Released' : 'Ready'} step={3} current={step} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          {[
            ['Resident Name', `${resident.first_name} ${resident.last_name}`],
            ['Document Type', doc?.document_name],
            ['Purpose', request.purpose],
            ['Quantity', request.quantity],
            ['Date Requested', formatDate(request.date)],
            ['Date Released', request.date_released ? formatDate(request.date_released) : 'Not yet released'],
            ['Processing Fee', formatCurrency(doc?.price)],
          ].map(([label, value]) => (
            <div key={label}>
              <p style={{ fontSize: 11, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: 600 }}>{label}</p>
              <p style={{ fontSize: 14, color: 'var(--gray-800)', fontWeight: 500 }}>{value || '—'}</p>
            </div>
          ))}
        </div>

        {request.status === 'Ready' && (
          <div style={{
            marginTop: 20, background: '#d1fae5', border: '1px solid #6ee7b7',
            borderRadius: 8, padding: 14, color: '#065f46', fontSize: 13
          }}>
            🎉 <strong>Your document is ready!</strong> Please visit the Barangay Hall to pick it up. Bring this reference number and a valid ID.
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrackRequest() {
  const [refInput, setRefInput] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const ref = params.get('ref');
    if (ref) { setRefInput(ref.toUpperCase()); searchRef(ref.toUpperCase()); }
    // eslint-disable-next-line
  }, []);

  const searchRef = async (ref) => {
    const val = (ref || refInput).trim().toUpperCase();
    if (!val) { setError('Please enter a reference number.'); return; }
    setLoading(true); setError(''); setResult(null);

    try {
      if (val.startsWith('BRGY-')) {
        const { data: refRow } = await supabase
          .from('blotter_reference_number').select('*').eq('reference_number', val).single();
        if (!refRow) throw new Error('not_found');
        const { data: blotter } = await supabase
          .from('blotter').select('*').eq('blotter_id', refRow.blotter_id).single();
        const { data: details } = await supabase
          .from('blotter_details').select('*').eq('blotter_id', refRow.blotter_id).single();
        setResult({ type: 'blotter', ref: val, blotter, details });
      } else if (val.startsWith('DOC-')) {
        const { data: refRow } = await supabase
          .from('document_reference_number').select('*').eq('reference_number', val).single();
        if (!refRow) throw new Error('not_found');
        const { data: request } = await supabase
          .from('document_request').select('*').eq('request_id', refRow.request_id).single();
        const { data: resident } = await supabase
          .from('resident_information').select('*').eq('resident_id', request.resident_id).single();
        const { data: document } = await supabase
          .from('documents').select('*').eq('document_id', request.document_id).single();
        setResult({ type: 'document', ref: val, request, resident, document });
      } else {
        setError('Invalid format. Use BRGY-YYYY-XXXX for blotter or DOC-YYYY-XXXX for documents.');
      }
    } catch (e) {
      if (e.message === 'not_found') setError('No record found with that reference number.');
      else setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ResidentLayout>
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 32, color: 'white' }}>
          <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: 30, marginBottom: 8 }}>Track Your Request</h1>
          <p style={{ color: 'rgba(255,255,255,0.7)' }}>Enter your reference number to check the status of your request.</p>
        </div>

        <div style={{
          background: 'white', borderRadius: 12, padding: 20,
          boxShadow: '0 4px 20px rgba(0,0,0,0.15)', marginBottom: 24
        }}>
          <div style={{ display: 'flex', gap: 10 }}>
            <input
              className="form-control"
              value={refInput}
              onChange={e => setRefInput(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && searchRef()}
              placeholder="e.g. BRGY-2025-1234 or DOC-2025-5678"
              style={{ fontSize: 15, flex: 1 }}
            />
            <button className="btn btn-primary" onClick={() => searchRef()} disabled={loading}>
              {loading ? <span className="spinner" /> : <Search size={16} />}
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>
          {error && <p style={{ color: 'var(--danger)', fontSize: 13, marginTop: 8 }}>{error}</p>}
        </div>

        {result && (
          result.type === 'blotter'
            ? <BlotterResult data={result} />
            : <DocumentResult data={result} />
        )}

        {!result && !loading && (
          <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.5)', fontSize: 13 }}>
            <p>Enter a reference number above to see your request status.</p>
          </div>
        )}
      </div>
    </ResidentLayout>
  );
}
