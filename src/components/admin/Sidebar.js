import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import {
  Home, FileText, Shield, History, BarChart2, LogOut
} from 'lucide-react';

const navItems = [
  { label: 'Home', icon: Home, path: '/admin' },
  { label: 'Document Requests', icon: FileText, path: '/admin/documents' },
  { label: 'Blotter Dashboard', icon: Shield, path: '/admin/blotter' },
  { label: 'Record History', icon: History, path: '/admin/history' },
  { label: 'Analytics', icon: BarChart2, path: '/admin/analytics' },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();

  return (
    <div className="sidebar">
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">BT</div>
        <div className="sidebar-logo-text">
          <div style={{ fontWeight: 700 }}>Brgy. Tugtug</div>
          <div style={{ fontSize: 10, opacity: 0.7 }}>E-System Admin</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map(item => {
          const active = location.pathname === item.path ||
            (item.path !== '/admin' && location.pathname.startsWith(item.path));
          return (
            <div
              key={item.path}
              className={`sidebar-item ${active ? 'active' : ''}`}
              onClick={() => navigate(item.path)}
            >
              <item.icon />
              <span className="sidebar-item-label">{item.label}</span>
            </div>
          );
        })}
      </nav>

      <div className="sidebar-bottom">
        <div
          className="sidebar-item"
          onClick={() => { logout(); navigate('/admin/login'); }}
        >
          <LogOut />
          <span className="sidebar-item-label">Logout</span>
        </div>
      </div>
    </div>
  );
}
