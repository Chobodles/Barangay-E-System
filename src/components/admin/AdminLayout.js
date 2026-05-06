import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useAuth } from '../../hooks/useAuth';

export default function AdminLayout({ children }) {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) navigate('/admin/login');
  }, [isAuthenticated, navigate]);

  if (!isAuthenticated) return null;

  return (
    <div style={{ display: 'flex' }}>
      <Sidebar />
      <div className="admin-content page-enter" style={{ padding: '28px 32px', flex: 1 }}>
        {children}
      </div>
    </div>
  );
}
