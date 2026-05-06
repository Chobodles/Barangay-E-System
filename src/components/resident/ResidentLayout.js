import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const navLinks = [
  { label: 'Home', path: '/' },
  { label: 'File a Blotter', path: '/blotter' },
  { label: 'Request Document', path: '/document-request' },
  { label: 'Track Request', path: '/track' },
];

export default function ResidentLayout({ children }) {
  const location = useLocation();
  return (
    <div className="resident-layout">
      <header className="resident-header no-print">
        <div className="resident-header-logo">
          <div style={{
            width: 44, height: 44, background: 'var(--gold)',
            borderRadius: 10, display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontFamily: 'Playfair Display, serif',
            fontSize: 16, color: 'white', fontWeight: 700, flexShrink: 0
          }}>BT</div>
          <div>
            <h1>Barangay Tugtug</h1>
            <p>E-System Portal</p>
          </div>
        </div>
        <nav className="resident-nav">
          {navLinks.map(link => (
            <Link
              key={link.path}
              to={link.path}
              className={location.pathname === link.path ? 'active' : ''}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="resident-main page-enter">
        {children}
      </main>
    </div>
  );
}
