import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/admin/AdminLayout';
import supabase from '../../lib/supabase';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, Cell
} from 'recharts';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTH_FULL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DOC_COLORS = ['#0f1f3d','#1a3260','#c9a227','#3b82f6','#10b981','#ef4444','#8b5cf6','#f59e0b','#06b6d4','#84cc16'];

export default function Analytics() {
  const [docYears, setDocYears] = useState([]);
  const [blotterYears, setBlotterYears] = useState([]);
  const [docYear, setDocYear] = useState(new Date().getFullYear());
  const [docMonth, setDocMonth] = useState(new Date().getMonth() + 1);
  const [blotterYear, setBlotterYear] = useState(new Date().getFullYear());
  const [docData, setDocData] = useState([]);
  const [blotterData, setBlotterData] = useState([]);
  const [docLoading, setDocLoading] = useState(false);
  const [blotterLoading, setBlotterLoading] = useState(false);
  const [docSummary, setDocSummary] = useState({ total: 0, topDoc: '—' });
  const [blotterSummary, setBlotterSummary] = useState({ total: 0, resolved: 0, escalated: 0, pending: 0 });

  useEffect(() => {
    // Fetch available years
    Promise.all([
      supabase.from('document_request').select('date'),
      supabase.from('blotter').select('petsa')
    ]).then(([{ data: docs }, { data: blotters }]) => {
      if (docs) {
        const yrs = [...new Set(docs.filter(r => r.date).map(r => new Date(r.date).getFullYear()))].sort((a, b) => b - a);
        setDocYears(yrs.length ? yrs : [new Date().getFullYear()]);
      }
      if (blotters) {
        const yrs = [...new Set(blotters.filter(r => r.petsa).map(r => new Date(r.petsa).getFullYear()))].sort((a, b) => b - a);
        setBlotterYears(yrs.length ? yrs : [new Date().getFullYear()]);
      }
    });
    loadDocChart(docYear, docMonth);
    loadBlotterChart(blotterYear);
    // eslint-disable-next-line
  }, []);

  const loadDocChart = async (year, month) => {
    setDocLoading(true);
    const from = `${year}-${String(month).padStart(2, '0')}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const to = `${year}-${String(month).padStart(2, '0')}-${lastDay}`;

    const { data } = await supabase
      .from('document_request')
      .select('document_id, documents(document_name)')
      .gte('date', from).lte('date', to);

    if (data && data.length > 0) {
      const counts = {};
      data.forEach(r => {
        const name = r.documents?.document_name || 'Unknown';
        counts[name] = (counts[name] || 0) + 1;
      });
      const chartData = Object.entries(counts)
        .map(([name, count]) => ({ name: name.replace('Certificate ', '').replace('Barangay ', ''), count }))
        .sort((a, b) => b.count - a.count);
      setDocData(chartData);
      const topDoc = chartData[0]?.name || '—';
      setDocSummary({ total: data.length, topDoc });
    } else {
      setDocData([]);
      setDocSummary({ total: 0, topDoc: '—' });
    }
    setDocLoading(false);
  };

  const loadBlotterChart = async (year) => {
    setBlotterLoading(true);
    const { data } = await supabase
      .from('blotter')
      .select('petsa, status')
      .gte('petsa', `${year}-01-01`)
      .lte('petsa', `${year}-12-31`);

    // Build 12-month stacked data
    const monthData = MONTHS.map((m, i) => ({
      month: m, Resolved: 0, Escalated: 0, Pending: 0
    }));

    if (data) {
      data.forEach(r => {
        if (!r.petsa) return;
        const m = new Date(r.petsa).getMonth();
        const s = r.status;
        if (s === 'Resolved') monthData[m].Resolved++;
        else if (s === 'Escalated') monthData[m].Escalated++;
        else monthData[m].Pending++;
      });

      const total = data.length;
      const resolved = data.filter(r => r.status === 'Resolved').length;
      const escalated = data.filter(r => r.status === 'Escalated').length;
      const pending = total - resolved - escalated;
      setBlotterSummary({ total, resolved, escalated, pending });
    }
    setBlotterData(monthData);
    setBlotterLoading(false);
  };

  return (
    <AdminLayout>
      <div className="page-header">
        <h1>Analytics</h1>
        <p>Visual overview of barangay service data.</p>
      </div>

      {/* Document Requests Chart */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: 16, color: 'var(--navy)' }}>
            Document Requests by Type
          </h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select className="form-control" style={{ width: 130 }} value={docMonth}
              onChange={e => setDocMonth(Number(e.target.value))}>
              {MONTH_FULL.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
            <select className="form-control" style={{ width: 90 }} value={docYear}
              onChange={e => setDocYear(Number(e.target.value))}>
              {docYears.map(y => <option key={y}>{y}</option>)}
            </select>
            <button className="btn btn-primary btn-sm" onClick={() => loadDocChart(docYear, docMonth)}
              disabled={docLoading}>
              {docLoading ? <span className="spinner" /> : 'Load'}
            </button>
          </div>
        </div>
        <div className="card-body">
          {docLoading ? (
            <div className="loading-state"><span className="spinner spinner-dark" /></div>
          ) : docData.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--gray-400)' }}>
              No data available for the selected period.
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={docData} margin={{ top: 10, right: 20, left: 0, bottom: 80 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-35} textAnchor="end" interval={0} />
                  <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip formatter={(v) => [v, 'Requests']} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={40}>
                    {docData.map((_, i) => (
                      <Cell key={i} fill={DOC_COLORS[i % DOC_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', gap: 20, marginTop: 12 }}>
                <div style={{ background: 'var(--gray-50)', borderRadius: 8, padding: '10px 16px' }}>
                  <p style={{ fontSize: 11, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Total Requests</p>
                  <p style={{ fontSize: 22, fontWeight: 700, color: 'var(--navy)', fontFamily: 'Playfair Display, serif' }}>{docSummary.total}</p>
                </div>
                <div style={{ background: 'var(--gray-50)', borderRadius: 8, padding: '10px 16px' }}>
                  <p style={{ fontSize: 11, color: 'var(--gray-400)', textTransform: 'uppercase', letterSpacing: 0.5 }}>Most Requested</p>
                  <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--navy)' }}>{docSummary.topDoc}</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Blotter Cases Chart */}
      <div className="card">
        <div className="card-header">
          <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: 16, color: 'var(--navy)' }}>
            Blotter Cases by Month
          </h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select className="form-control" style={{ width: 90 }} value={blotterYear}
              onChange={e => setBlotterYear(Number(e.target.value))}>
              {blotterYears.map(y => <option key={y}>{y}</option>)}
            </select>
            <button className="btn btn-primary btn-sm" onClick={() => loadBlotterChart(blotterYear)}
              disabled={blotterLoading}>
              {blotterLoading ? <span className="spinner" /> : 'Load'}
            </button>
          </div>
        </div>
        <div className="card-body">
          {blotterLoading ? (
            <div className="loading-state"><span className="spinner spinner-dark" /></div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={blotterData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Resolved" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Escalated" stackId="a" fill="#8b5cf6" />
                  <Bar dataKey="Pending" stackId="a" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>

              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 16 }}>
                {[
                  ['Total Filed', blotterSummary.total, '#e0e7ff'],
                  ['Resolved', blotterSummary.resolved, '#d1fae5'],
                  ['Escalated', blotterSummary.escalated, '#ede9fe'],
                  ['Pending/Scheduled', blotterSummary.pending, '#fef3c7'],
                ].map(([l, v, bg]) => (
                  <div key={l} style={{ background: bg, borderRadius: 8, padding: '10px 16px', flex: 1, minWidth: 120 }}>
                    <p style={{ fontSize: 11, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: 0.5 }}>{l}</p>
                    <p style={{ fontSize: 22, fontWeight: 700, color: 'var(--navy)', fontFamily: 'Playfair Display, serif' }}>{v}</p>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
