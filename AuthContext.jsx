import React, { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('mediqueue_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('mediqueue_token');
      if (storedToken) {
        try {
          const res = await authService.getMe();
          if (res.data.success) {
            setUser(res.data.user);
            setProfile(res.data.profile);
          }
        } catch (err) {
          console.warn('Session expired or token invalid');
          localStorage.removeItem('mediqueue_token');
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const login = async (email, password) => {
    const res = await authService.login({ email, password });
    if (res.data.success) {
      localStorage.setItem('mediqueue_token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      setProfile(res.data.profile);
    }
    return res.data;
  };

  const register = async (userData) => {
    const res = await authService.register(userData);
    if (res.data.success) {
      localStorage.setItem('mediqueue_token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      setProfile(res.data.profile);
    }
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('mediqueue_token');
    setToken(null);
    setUser(null);
    setProfile(null);
  };

  // Demo Switcher: Instantly log in as Patient, Doctor, or Admin
  const switchDemoRole = async (roleName) => {
    try {
      const demoRes = await authService.getDemoAccounts();
      const accounts = demoRes.data.demoAccounts;
      const target = accounts[roleName];

      if (target) {
        await login(target.email, target.password);
        return true;
      }
    } catch (err) {
      console.error('Demo switcher error:', err);
    }
    return false;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        token,
        loading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        switchDemoRole
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
