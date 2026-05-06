import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './hooks/useAuth';
import { ToastProvider } from './components/ui/Toast';

import ResidentHome from './pages/resident/ResidentHome';
import BlotterFiling from './pages/resident/BlotterFiling';
import DocumentRequest from './pages/resident/DocumentRequest';
import TrackRequest from './pages/resident/TrackRequest';
import Confirmation from './pages/resident/Confirmation';

import AdminLogin from './pages/admin/AdminLogin';
import AdminHome from './pages/admin/AdminHome';
import DocumentRequests from './pages/admin/DocumentRequests';
import BlotterDashboard from './pages/admin/BlotterDashboard';
import RecordHistory from './pages/admin/RecordHistory';
import Analytics from './pages/admin/Analytics';

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<ResidentHome />} />
            <Route path="/blotter" element={<BlotterFiling />} />
            <Route path="/document-request" element={<DocumentRequest />} />
            <Route path="/track" element={<TrackRequest />} />
            <Route path="/confirmation" element={<Confirmation />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminHome />} />
            <Route path="/admin/documents" element={<DocumentRequests />} />
            <Route path="/admin/blotter" element={<BlotterDashboard />} />
            <Route path="/admin/history" element={<RecordHistory />} />
            <Route path="/admin/analytics" element={<Analytics />} />
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
