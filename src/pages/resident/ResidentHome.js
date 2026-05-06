import React from 'react';
import { Link } from 'react-router-dom';
import ResidentLayout from '../../components/resident/ResidentLayout';
import { FileText, Shield, Search, ChevronRight } from 'lucide-react';

export default function ResidentHome() {
  return (
    <ResidentLayout>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 48, color: 'white' }}>
          <h1 style={{ fontSize: 38, fontFamily: 'Playfair Display, serif', marginBottom: 12 }}>
            Welcome to Barangay Tugtug
          </h1>
          <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: 16 }}>
            Your online portal for barangay services. File complaints, request documents, and track your requests — all from home.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 20 }}>
          {[
            {
              icon: Shield,
              title: 'File a Blotter',
              description: 'Report an incident or file a complaint against a neighbor or business.',
              path: '/blotter',
              color: '#ef4444'
            },
            {
              icon: FileText,
              title: 'Request a Document',
              description: 'Request barangay clearances, certifications, and other official documents.',
              path: '/document-request',
              color: 'var(--gold)'
            },
            {
              icon: Search,
              title: 'Track Your Request',
              description: 'Check the status of your blotter or document request using your reference number.',
              path: '/track',
              color: 'var(--success)'
            }
          ].map(item => (
            <Link key={item.path} to={item.path} style={{ textDecoration: 'none' }}>
              <div style={{
                background: 'white', borderRadius: 16, padding: 28,
                boxShadow: '0 8px 32px rgba(0,0,0,0.14)',
                transition: 'transform 0.2s, box-shadow 0.2s',
                cursor: 'pointer',
                height: '100%',
              }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.boxShadow = '0 16px 48px rgba(0,0,0,0.2)';
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = '';
                  e.currentTarget.style.boxShadow = '0 8px 32px rgba(0,0,0,0.14)';
                }}
              >
                <div style={{
                  width: 52, height: 52, borderRadius: 12,
                  background: item.color, display: 'flex',
                  alignItems: 'center', justifyContent: 'center',
                  marginBottom: 16
                }}>
                  <item.icon size={24} color="white" />
                </div>
                <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: 18, color: 'var(--navy)', marginBottom: 8 }}>
                  {item.title}
                </h3>
                <p style={{ color: 'var(--gray-500)', fontSize: 13, lineHeight: 1.6, marginBottom: 16 }}>
                  {item.description}
                </p>
                <div style={{ display: 'flex', alignItems: 'center', color: item.color, fontSize: 13, fontWeight: 600 }}>
                  Get started <ChevronRight size={16} />
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div style={{
          background: 'rgba(255,255,255,0.1)', borderRadius: 12,
          padding: 20, marginTop: 28, color: 'rgba(255,255,255,0.8)',
          fontSize: 13, textAlign: 'center'
        }}>
          💡 <strong style={{ color: 'white' }}>Note:</strong> After submitting any request online, you must visit the Barangay Hall to complete verification. Keep your reference number safe.
        </div>
      </div>
    </ResidentLayout>
  );
}
