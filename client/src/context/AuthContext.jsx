import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [institution, setInstitution] = useState(null);
  const [profileCompleteness, setProfileCompleteness] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem('cp_token');
    setUser(null);
    setInstitution(null);
    setProfileCompleteness(null);
  }, []);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem('cp_token');
    if (!token) {
      setLoading(false);
      return null;
    }
    try {
      const res = await api.get('/auth/me');
      const data = res.data.data;
      setUser(data.user);
      setInstitution(data.institution || null);
      setProfileCompleteness(data.profileCompleteness || null);
      return data;
    } catch {
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const login = async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    const { token, user: loggedUser, institution: inst, profileSummary } = res.data.data;
    localStorage.setItem('cp_token', token);
    setUser(loggedUser);
    setInstitution(inst || null);
    setProfileCompleteness(profileSummary?.completeness || null);
    return res.data.data;
  };

  const registerStudent = async (payload) => {
    const res = await api.post('/auth/register/student', payload);
    const { token, user: createdUser, institution: inst, profileCompleteness: comp } = res.data.data;
    localStorage.setItem('cp_token', token);
    setUser(createdUser);
    setInstitution(inst || null);
    setProfileCompleteness(comp || null);
    return res.data.data;
  };

  const registerInstitution = async (payload) => {
    const res = await api.post('/auth/register/institution', payload);
    const { token, user: adminUser, institution: inst } = res.data.data;
    localStorage.setItem('cp_token', token);
    setUser(adminUser);
    setInstitution(inst || null);
    setProfileCompleteness(null);
    return res.data.data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Proceed with client sign-out regardless
    } finally {
      clearSession();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        institution,
        profileCompleteness,
        loading,
        isAuthenticated: Boolean(user),
        login,
        registerStudent,
        registerInstitution,
        logout,
        refreshMe,
        setUser,
        setInstitution,
        setProfileCompleteness,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
