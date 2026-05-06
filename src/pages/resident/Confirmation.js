import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import ResidentLayout from '../../components/resident/ResidentLayout';
import { CheckCircle, Copy } from 'lucide-react';

export default function Confirmation() {
  const [refData, setRefData] = useState(null);
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const stored = sessionStorage.getItem('brgy_ref');
    if (!stored) { navigate('/'); return; }
    setRefData(JSON.parse(stored));
  }, [navigate]);

  const copyRef = () => {
    navigator.clipboard.writeText(refData.ref);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!refData) return null;

  const isBlotter = refData.type === 'blotter';

  return (
    <ResidentLayout>
      <div style={{ maxWidth: 580, margin: '0 auto' }}>
        <div style={{
          background: 'white', borderRadius: 16, padding: 40,
          boxShadow: '0 8px 32px rgba(0,0,0,0.14)', textAlign: 'center'
        }}>
          <CheckCircle size={56} color="var(--success)" style={{ marginBottom: 16 }} />
          <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: 26, color: 'var(--navy)', marginBottom: 8 }}>
            Request Submitted!
          </h2>
          <p style={{ color: 'var(--gray-500)', marginBottom: 28 }}>
            Your {isBlotter ? 'blotter report' : 'document request'} has been received.
          </p>

          <div style={{
            background: 'var(--cream)', borderRadius: 10, padding: 20, marginBottom: 24
          }}>
            <p style={{ fontSize: 12, color: 'var(--gray-500)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 600 }}>
              Your Reference Number
            </p>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <span style={{
                fontSize: 28, fontWeight: 700, color: 'var(--navy)',
                fontFamily: 'monospace', letterSpacing: 2
              }}>
                {refData.ref}
              </span>
              <button onClick={copyRef} style={{
                border: 'none', background: 'none', cursor: 'pointer',
                color: copied ? 'var(--success)' : 'var(--gray-400)'
              }}>
                <Copy size={18} />
              </button>
            </div>
            {copied && <p style={{ color: 'var(--success)', fontSize: 12, marginTop: 4 }}>Copied!</p>}
          </div>

          <div style={{
            background: isBlotter ? '#fef2f2' : '#f0fdf4',
            border: `1px solid ${isBlotter ? '#fecaca' : '#bbf7d0'}`,
            borderRadius: 10, padding: 16, marginBottom: 24,
            textAlign: 'left', fontSize: 13, color: isBlotter ? '#991b1b' : '#166534'
          }}>
            {isBlotter ? (
              <>
                <strong>📋 Next Steps:</strong>
                <ol style={{ marginTop: 8, paddingLeft: 18, lineHeight: 2 }}>
                  <li>Save your reference number: <strong>{refData.ref}</strong></li>
                  <li>Visit the Barangay Hall in person</li>
                  <li>Present your reference number and valid ID to the Kagawad on Duty</li>
                  <li>Sign the blotter for official verification</li>
                  <li>Use the <Link to="/track" style={{ color: 'inherit', textDecoration: 'underline' }}>Track Request</Link> page to monitor status</li>
                </ol>
              </>
            ) : (
              <>
                <strong>📄 Next Steps:</strong>
                <ol style={{ marginTop: 8, paddingLeft: 18, lineHeight: 2 }}>
                  <li>Save your reference number: <strong>{refData.ref}</strong></li>
                  <li>Wait 1–3 business days for processing</li>
                  <li>Check status on the <Link to="/track" style={{ color: 'inherit', textDecoration: 'underline' }}>Track Request</Link> page</li>
                  <li>Pick up your document at the Barangay Hall when status shows "Ready"</li>
                  <li>Bring your reference number and valid ID when claiming</li>
                </ol>
              </>
            )}
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <Link to="/track" className="btn btn-primary">
              Track This Request
            </Link>
            <Link to="/" className="btn btn-outline">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    </ResidentLayout>
  );
}
