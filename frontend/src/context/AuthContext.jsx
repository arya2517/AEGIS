import React, { useState, useEffect, useCallback } from 'react';
import { AuthContext } from './auth-context';
import { authApi } from '../api/client';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Probe current session on boot
  useEffect(() => {
    let isMounted = true;
    const probeSession = async () => {
      try {
        const res = await authApi.getMe();
        if (isMounted) {
          const userData = res?.data?.user || res?.data || null;
          setUser(userData);
        }
      } catch {
        if (isMounted) {
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    probeSession();
    return () => {
      isMounted = false;
    };
  }, []);

  // SEC-10: Listen for global unauthorized event when session expires mid-use
  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('aegis:unauthorized', handleUnauthorized);
      return () => {
        window.removeEventListener('aegis:unauthorized', handleUnauthorized);
      };
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await authApi.getMe();
      const userData = res?.data?.user || res?.data || null;
      setUser(userData);
      return userData;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  const login = async ({ username, password, remember_me }) => {
    setAuthError(null);
    try {
      const res = await authApi.login({ username, password, remember_me });
      const userData = res?.data?.user || res?.data;
      if (userData) {
        setUser(userData);
      }
      return res;
    } catch (err) {
      const message = err.message || 'Authentication failed. Please verify your credentials.';
      setAuthError(message);
      throw err;
    }
  };

  const register = async (userData) => {
    setAuthError(null);
    try {
      const res = await authApi.register(userData);
      const userObj = res?.data?.user || res?.data;
      if (userObj) {
        setUser(userObj);
      }
      return res;
    } catch (err) {
      const message = err.message || 'Registration failed. Please check your details.';
      setAuthError(message);
      throw err;
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch (err) {
      console.warn('Logout network error (clearing local state):', err);
    } finally {
      setUser(null);
      setAuthError(null);
    }
  };

  const updateProfile = async (profileData) => {
    const res = await authApi.updateProfile(profileData);
    if (res && res.data) {
      setUser((prev) => ({ ...prev, ...res.data }));
    }
    return res;
  };

  const changePassword = async (passwordData) => {
    return await authApi.changePassword(passwordData);
  };

  const value = {
    user,
    loading,
    authError,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    refreshUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export default AuthProvider;
