import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(() => {
    const stored = sessionStorage.getItem('brgy_admin');
    return stored ? JSON.parse(stored) : null;
  });

  const login = (adminData) => {
    sessionStorage.setItem('brgy_admin', JSON.stringify(adminData));
    setAdmin(adminData);
  };

  const logout = () => {
    sessionStorage.removeItem('brgy_admin');
    setAdmin(null);
  };

  return (
    <AuthContext.Provider value={{ admin, login, logout, isAuthenticated: !!admin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
