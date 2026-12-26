import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { ADMIN_EMAIL, firebaseAuth } from '../config/firebase';
import {
  ensureUserProfile,
  seedDefaultServicesIfNeeded,
  updateUserProfile as dbUpdateUserProfile,
} from '../database/db';
import { normalizeMobile, validateMobile, validateName } from '../utils/validation';
import { User } from '../types';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isReady: boolean;
  initError: string | null;
  authNotice: string | null;
  signInWithMobileOnly: (name: string, mobile10: string) => Promise<User>;
  signInWithGoogle: () => Promise<User>;
  signInAsAdminWithGoogle: () => Promise<User>;
  updateProfile: (updates: {
    name: string;
    defaultAddress: string;
    mobile?: string;
  }) => Promise<User>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  useEffect(() => {
    // Normalize 127.0.0.1 to localhost on web so Firebase Auth redirect works
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        if (url.hostname === '127.0.0.1') {
          url.hostname = 'localhost';
          window.location.replace(url.toString());
          return;
        }
      } catch {
        // Ignore URL parsing issues
      }
    }

    const unsub = onAuthStateChanged(
      firebaseAuth,
      async (fbUser) => {
        try {
          setInitError(null);
          if (!fbUser) {
            setUser(null);
          } else {
            const profile = await ensureUserProfile();
            setUser(profile);
            if (profile?.role === 'admin') {
              await seedDefaultServicesIfNeeded();
            }
          }
          setIsReady(true);
        } catch (err) {
          setInitError(
            err instanceof Error ? err.message : 'Unable to connect to cloud database.'
          );
        } finally {
          setIsLoading(false);
        }
      },
      (err) => {
        setInitError(err.message);
        setIsLoading(false);
      }
    );

    return () => unsub();
  }, []);

  const signInWithMobileOnly = useCallback(
    async (name: string, mobile10: string): Promise<User> => {
      setAuthNotice(null);
      const nameErr = validateName(name);
      if (nameErr) throw new Error(nameErr);

      const mobileErr = validateMobile(mobile10);
      if (mobileErr) throw new Error(mobileErr);

      const cleanName = name.trim();
      const cleanMobile = normalizeMobile(mobile10);

      try {
        if (!firebaseAuth.currentUser) {
          await signInAnonymously(firebaseAuth);
        }

        let profile = await ensureUserProfile({
          name: cleanName,
          mobile: cleanMobile,
        });
        if (!profile) {
          throw new Error('Could not create your profile in the cloud database.');
        }

        if (profile.name !== cleanName || profile.mobile !== cleanMobile) {
          profile = await dbUpdateUserProfile(profile.id, {
            name: cleanName,
            mobile: cleanMobile,
            defaultAddress: profile.defaultAddress,
          });
        }

        setUser(profile);
        return profile;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('operation-not-allowed') ||
          msg.includes('admin-restricted-operation')
        ) {
          throw new Error(
            'Mobile-only login requires Anonymous sign-in to be turned ON in Firebase Console (Authentication → Sign-in method → Anonymous → Enable). You can also use Continue with Google below.'
          );
        }
        throw new Error(msg);
      }
    },
    []
  );

  const performGoogleSignIn = useCallback(async (requireAdmin: boolean): Promise<User> => {
    setAuthNotice(null);
    if (Platform.OS !== 'web') {
      throw new Error(
        'Open the live DYNAMO DETAILING web link in your phone browser to sign in with Google.'
      );
    }

    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });

    try {
      const cred = await signInWithPopup(firebaseAuth, provider);
      const email = cred.user.email || '';
      const verified = cred.user.emailVerified;

      if (requireAdmin && (email !== ADMIN_EMAIL || !verified)) {
        await signOut(firebaseAuth);
        throw new Error(
          `Access denied. Only the authorized admin account (${ADMIN_EMAIL}) can enter the Admin Portal.`
        );
      }

      const profile = await ensureUserProfile();
      if (!profile) {
        throw new Error('Could not load user profile from Cloud Firestore.');
      }

      if (profile.role === 'admin') {
        await seedDefaultServicesIfNeeded();
      }

      setUser(profile);
      return profile;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      if (
        msg.includes('popup-blocked') ||
        msg.includes('popup-closed-by-user') ||
        msg.includes('cancelled-popup-request') ||
        msg.includes('unauthorized-domain')
      ) {
        setAuthNotice(
          'Sign-in popup was blocked or closed. Open this app directly in Chrome/Safari to sign in.'
        );
      }
      throw new Error(msg);
    }
  }, []);

  const signInWithGoogle = useCallback(
    () => performGoogleSignIn(false),
    [performGoogleSignIn]
  );

  const signInAsAdminWithGoogle = useCallback(
    () => performGoogleSignIn(true),
    [performGoogleSignIn]
  );

  const updateProfile = useCallback(
    async (updates: { name: string; defaultAddress: string; mobile?: string }) => {
      if (!user) throw new Error('Not signed in.');
      const updated = await dbUpdateUserProfile(user.id, updates);
      setUser(updated);
      return updated;
    },
    [user]
  );

  const logout = useCallback(async () => {
    await signOut(firebaseAuth);
    setUser(null);
    setAuthNotice(null);
  }, []);

  const refreshSession = useCallback(async () => {
    const profile = await ensureUserProfile();
    setUser(profile);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isReady,
        initError,
        authNotice,
        signInWithMobileOnly,
        signInWithGoogle,
        signInAsAdminWithGoogle,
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
