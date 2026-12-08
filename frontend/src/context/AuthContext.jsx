import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

const STORAGE_KEY = 'swiftparcel_auth';

const getInitialAuth = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : { customer: null, token: null };
  } catch {
    return { customer: null, token: null };
  }
};

export function AuthProvider({ children }) {
  const initial = getInitialAuth();
  const [customer, setCustomer] = useState(initial.customer);
  const [token, setToken] = useState(initial.token);

  const role = customer?.role || null;

  const login = (customerData, authToken) => {
    setCustomer(customerData);
    setToken(authToken);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ customer: customerData, token: authToken })
    );
  };

  const logout = () => {
    setCustomer(null);
    setToken(null);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <AuthContext.Provider value={{ customer, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
