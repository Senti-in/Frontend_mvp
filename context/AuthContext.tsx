'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import apiClient from '@/lib/apiClient';
import { useRouter } from 'next/navigation';
import { useWalletConnectScanner } from '@web3auth/modal/react';
import { useWalletContext } from './WalletContext';

type User = {
  id: string;
  provider: 'wallet' | 'google' | 'apple';
  solanaPubkey: string;
  email?: string | null;
  name?: string | null;
  profileImage?: string | null;
  // other fields...
};

type AuthContextType = {
  user: User | null;
  token: string | null;
  loading: boolean;
  authWithWallet: (payload: any) => Promise<any>;
  logout: () => void;
  isAuthenticated: () => boolean;

  // NEW: allow updating the user partially from signup page
  updateUser: (patch: Partial<User>) => void;
};

type WalletAuthArgs = { solanaPubkey: string; email?: string };

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_TOKEN_KEY = 'app_token';
const STORAGE_USER_KEY = 'app_user';

function parseJwt(token: string | null) {
  if (!token) return null;
  try {
    const payload = token.split('.')[1];
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decodeURIComponent(escape(json))); // safe parse
  } catch {
    return null;
  }
}

export const AuthProvider: React.FC<React.PropsWithChildren<{}>> = ({ children }) => {
  const router = useRouter();
  const {disconnectWallet} = useWalletContext()
  const [token, setToken] = useState<string | null>(() => typeof window !== 'undefined' ? localStorage.getItem(STORAGE_TOKEN_KEY) : null);
  const [user, setUser] = useState<User | null>(() => {
    if (typeof window === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Validate token on mount
    const validate = () => {
      if (!token) {
        setLoading(false);
        return;
      }
      const payload = parseJwt(token);
      if (!payload || !payload.exp || Date.now() >= payload.exp * 1000) {
        // expired
        setToken(null);
        setUser(null);
        localStorage.removeItem(STORAGE_TOKEN_KEY);
        localStorage.removeItem(STORAGE_USER_KEY);
      }
      setLoading(false);
    };
    validate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const authWithWallet = async ({ solanaPubkey, email }: WalletAuthArgs) => {
    if (!solanaPubkey) throw new Error("Missing solanaPubkey");

    // payload matches the server handler: { solanaPubkey, email? }
    const payload: Record<string, string> = { solanaPubkey };
    if (email) payload.email = email;

    const resp = await apiClient.post("/auth/authWallet", payload);
    const { token: jwtToken, user: returnedUser } = resp.data;

    // persist and update local state
    localStorage.setItem(STORAGE_TOKEN_KEY, jwtToken);
    localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(returnedUser));
    setToken(jwtToken);
    setUser(returnedUser);

    return { token: jwtToken, user: returnedUser };
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_USER_KEY);
    disconnectWallet()

    router.push('/login');
  };

  const isAuthenticated = () => {
    if (!token) return false;
    const payload = parseJwt(token);
    if (!payload || !payload.exp) return false;
    return Date.now() < payload.exp * 1000;
  };

  const updateUser = (patch: Partial<User>) => {
    setUser(prev => {
      const merged = { ...(prev ?? {}), ...(patch ?? {}) } as User;
      try {
        localStorage.setItem('app_user', JSON.stringify(merged));
      } catch (err) {
        console.warn('Failed to write user to localStorage', err);
      }
      return merged;
    });
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, authWithWallet, logout, isAuthenticated, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
