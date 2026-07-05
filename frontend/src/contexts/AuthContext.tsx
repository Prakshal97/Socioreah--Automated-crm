/**
 * Auth Context
 * Provides authentication state and actions to the entire app
 */

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { User, AuthState } from '../types';
import { authApi } from '../services/api';
import axios from 'axios';

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  updateUser: (user: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>(() => {
    const token = localStorage.getItem('socioreact_token');
    const userStr = localStorage.getItem('socioreact_user');
    return {
      token,
      user: userStr ? JSON.parse(userStr) : null,
      isAuthenticated: !!token,
    };
  });

  // Validate token on mount
  useEffect(() => {
    if (state.token) {
      authApi.getMe()
        .then((res) => {
          const user = res.data?.data;
          if (user) {
            setState((prev) => ({ ...prev, user, isAuthenticated: true }));
            localStorage.setItem('socioreact_user', JSON.stringify(user));
          }
        })
        .catch(() => {
          // Token invalid — log out
          logout();
        });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authApi.login(email, password);
    const { token, user } = res.data.data;

    localStorage.setItem('socioreact_token', token);
    localStorage.setItem('socioreact_user', JSON.stringify(user));

    setState({ token, user, isAuthenticated: true });
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('socioreact_token');
    localStorage.removeItem('socioreact_user');
    setState({ token: null, user: null, isAuthenticated: false });
  }, []);

  const updateUser = useCallback((updates: Partial<User>) => {
    setState((prev) => {
      if (!prev.user) return prev;
      const updated = { ...prev.user, ...updates };
      localStorage.setItem('socioreact_user', JSON.stringify(updated));
      return { ...prev, user: updated };
    });
  }, []);

  return (
    <AuthContext.Provider value={{ ...state, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Make axios available for import
export { axios };
