import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '../../components/admin/AdminLayout';
import supabase from '../../lib/supabase';
import StatusBadge from '../../components/ui/StatusBadge';
import { formatDate } from '../../utils/helpers';
import { ChevronLeft, ChevronRight } from 'lucide-react';

function Calendar({ blotterRecords }) {
  const [current, setCurrent] = useState(new Date());

  const year = current.getFullYear();
  const month = current.getMonth();
  const today = new Date();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Build set of hearing dates
  const hearingDates = new Set();
  blotterRecords.forEach(b => {
    ['schedule_date_1', 'schedule_date_2', 'schedule_date_3'].forEach(key => {
      if (b.blotter_details?.[key]) {
        const d = new Date(b.blotter_details[key]);
        hearingDates.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
      }
    });
  });

  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const dayNames = ['Su','Mo','Tu','We','Th','Fr','Sa'];

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="card" style={{ height: '100%' }}>
      <div className="card-header">
        <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: 16, color: 'var(--navy)' }}>
          Hearing Calendar
        </h3>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn btn-outline btn-sm"
            onClick={() => setCurrent(new Date(year, month - 1, 1))}>
            <ChevronLeft size={14} />
          </button>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--gray-700)', padding: '5px 8px' }}>
            {monthNames[month]} {year}
          </span>
          <button className="btn btn-outline btn-sm"
            onClick={() => setCurrent(new Date(year, month + 1, 1))}>
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
      <div className="card-body">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, marginBottom: 8 }}>
          {dayNames.map(d => (
            <div key={d} style={{ textAlign: 'center', fontSize: 11, fontWeight: 700, color: 'var(--gray-400)', padding: '4px 0' }}>{d}</div>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2 }}>
          {cells.map((day, i) => {
            if (!day) return <div key={`empty-${i}`} />;
            const isToday = today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
            const hasHearing = hearingDates.has(`${year}-${month}-${day}`);
            return (
              <div key={day} style={{
                position: 'relative', textAlign: 'center', padding: '6px 2px',
                borderRadius: 6, fontSize: 13,
                background: isToday ? 'var(--navy)' : 'transparent',
                color: isToday ? 'white' : 'var(--gray-700)',
                fontWeight: isToday ? 700 : 400,
                cursor: hasHearing ? 'pointer' : 'default',
              }}
                title={hasHearing ? 'Hearing scheduled' : ''}
              >
                {day}
                {hasHearing && (
                  <span style={{
                    position: 'absolute', bottom: 2, left: '50%', transform: 'translateX(-50%)',
                    width: 5, height: 5, borderRadius: '50%', background: '#ef4444', display: 'block'
                  }} />
                )}
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 12 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444', display: 'inline-block' }} />
          <span style={{ fontSize: 11, color: 'var(--gray-400)' }}>Hearing scheduled</span>
        </div>
      </div>
    </div>
  );
}

export default function AdminHome() {
  const [docRequests, setDocRequests] = useState([]);
  const [blotterRecords, setBlotterRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAll = async () => {
      const [{ data: docs }, { data: blotters }] = await Promise.all([
        supabase.from('document_request')
          .select(`*, resident_information(*), documents(*)`)
          .order('created_at', { ascending: false }).limit(5),
        supabase.from('blotter')
          .select(`*, blotter_details(*), blotter_reference_number(reference_number)`)
          .not('status', 'in', '("Resolved","Escalated")')
          .order('created_at', { ascending: false })
      ]);
      if (docs) setDocRequests(docs);
      if (blotters) setBlotterRecords(blotters);
      setLoading(false);
    };
    fetchAll();
  }, []);

  const latestBlotters = [...blotterRecords].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 5);

  return (
    <AdminLayout>
      <div className="page-header">
        <h1>Dashboard</h1>
        <p>Welcome back. Here's what's happening at Barangay Tugtug.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: 20, marginBottom: 20 }}>
        <Calendar blotterRecords={blotterRecords} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Latest Document Requests */}
          <div className="card">
            <div className="card-header">
              <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: 16, color: 'var(--navy)' }}>
                Latest Document Requests
              </h3>
              <button className="btn btn-outline btn-sm" onClick={() => navigate('/admin/documents')}>
                View All
              </button>
            </div>
            <div>
              {loading ? (
                <div className="loading-state"><span className="spinner spinner-dark" /></div>
              ) : docRequests.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--gray-400)', fontSize: 13 }}>No document requests yet.</div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Reference No.</th>
                      <th>Name</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {docRequests.map(r => {
                      const refRow = r.document_reference_number?.[0];
                      return (
                        <tr key={r.request_id}>
                          <td style={{ fontFamily: 'monospace', fontSize: 12 }}>
                            {refRow?.reference_number || '—'}
                          </td>
                          <td>{r.resident_information?.first_name} {r.resident_information?.last_name}</td>
                          <td><StatusBadge status={r.status} /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Latest Blotter */}
          <div className="card">
            <div className="card-header">
              <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: 16, color: 'var(--navy)' }}>
                Latest Blotter Records
              </h3>
              <button className="btn btn-outline btn-sm" onClick={() => navigate('/admin/blotter')}>
                View All
              </button>
            </div>
            <div>
              {loading ? (
                <div className="loading-state"><span className="spinner spinner-dark" /></div>
              ) : latestBlotters.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--gray-400)', fontSize: 13 }}>No blotter records yet.</div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Reference No.</th>
                      <th>Name</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {latestBlotters.map(b => (
                      <tr key={b.blotter_id}>
                        <td style={{ fontFamily: 'monospace', fontSize: 12 }}>
                          {b.blotter_reference_number?.[0]?.reference_number || '—'}
                        </td>
                        <td>{b.full_name}</td>
                        <td><StatusBadge status={b.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
