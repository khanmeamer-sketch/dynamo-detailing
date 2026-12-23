import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  getDatabase,
  getPersistedSessionUser,
  loginAdmin as dbLoginAdmin,
  loginCustomer as dbLoginCustomer,
  logoutSession,
  registerCustomer as dbRegisterCustomer,
  updateUserProfile as dbUpdateUserProfile,
} from '../database/db';
import { User } from '../types';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isReady: boolean;
  initError: string | null;
  loginAsCustomer: (identifier: string, password: string) => Promise<User>;
  registerAsCustomer: (params: {
    name: string;
    mobile: string;
    email?: string;
    password: string;
    defaultAddress?: string;
  }) => Promise<User>;
  loginAsAdmin: (identifier: string, password: string) => Promise<User>;
  updateProfile: (updates: { name: string; defaultAddress: string; email?: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  const bootstrap = useCallback(async () => {
    try {
      setIsLoading(true);
      setInitError(null);
      await getDatabase();
      const persisted = await getPersistedSessionUser();
      setUser(persisted);
      setIsReady(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to initialize database.';
      setInitError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const loginAsCustomer = useCallback(async (identifier: string, password: string) => {
    const loggedIn = await dbLoginCustomer(identifier, password);
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const registerAsCustomer = useCallback(
    async (params: {
      name: string;
      mobile: string;
      email?: string;
      password: string;
      defaultAddress?: string;
    }) => {
      const created = await dbRegisterCustomer(params);
      setUser(created);
      return created;
    },
    []
  );

  const loginAsAdmin = useCallback(async (identifier: string, password: string) => {
    const admin = await dbLoginAdmin(identifier, password);
    setUser(admin);
    return admin;
  }, []);

  const updateProfile = useCallback(
    async (updates: { name: string; defaultAddress: string; email?: string }) => {
      if (!user) throw new Error('Not signed in.');
      const updated = await dbUpdateUserProfile(user.id, updates);
      setUser(updated);
      return updated;
    },
    [user]
  );

  const logout = useCallback(async () => {
    await logoutSession();
    setUser(null);
  }, []);

  const refreshSession = useCallback(async () => {
    const persisted = await getPersistedSessionUser();
    setUser(persisted);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isReady,
        initError,
        loginAsCustomer,
        registerAsCustomer,
        loginAsAdmin,
        updateProfile,
        logout,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
