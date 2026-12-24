import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
  ConfirmationResult,
  GoogleAuthProvider,
  RecaptchaVerifier,
  onAuthStateChanged,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { ADMIN_EMAIL, firebaseAuth } from '../config/firebase';
import {
  ensureUserProfile,
  seedDefaultServicesIfNeeded,
  updateUserProfile as dbUpdateUserProfile,
} from '../database/db';
import { normalizeMobile } from '../utils/validation';
import { User } from '../types';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isReady: boolean;
  initError: string | null;
  authNotice: string | null;
  sendPhoneOtp: (mobile10: string, containerId?: string) => Promise<void>;
  verifyPhoneOtp: (otpCode: string, displayName?: string) => Promise<User>;
  clearPhoneOtp: () => void;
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

  const confirmationRef = useRef<ConfirmationResult | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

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

    return () => {
      unsub();
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // Ignore cleanup errors
        }
        recaptchaRef.current = null;
      }
    };
  }, []);

  const clearPhoneOtp = useCallback(() => {
    confirmationRef.current = null;
    if (recaptchaRef.current) {
      try {
        recaptchaRef.current.clear();
      } catch {
        // Ignore
      }
      recaptchaRef.current = null;
    }
  }, []);

  const sendPhoneOtp = useCallback(
    async (mobile10: string, containerId = 'recaptcha-container'): Promise<void> => {
      setAuthNotice(null);
      if (Platform.OS !== 'web' || typeof window === 'undefined') {
        throw new Error(
          'Open the live DYNAMO DETAILING website in your phone browser to sign in with mobile OTP.'
        );
      }

      const cleaned = normalizeMobile(mobile10);
      if (!/^\d{10}$/.test(cleaned)) {
        throw new Error('Please enter a valid 10-digit mobile number.');
      }

      // Ensure container exists in DOM
      let containerEl = document.getElementById(containerId);
      if (!containerEl) {
        containerEl = document.createElement('div');
        containerEl.id = containerId;
        document.body.appendChild(containerEl);
      }

      // Reset previous verifier if re-sending OTP
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // Ignore
        }
        recaptchaRef.current = null;
      }

      try {
        const verifier = new RecaptchaVerifier(firebaseAuth, containerId, {
          size: 'invisible',
        });
        recaptchaRef.current = verifier;
        const fullPhone = `+91${cleaned}`;
        const result = await signInWithPhoneNumber(firebaseAuth, fullPhone, verifier);
        confirmationRef.current = result;
      } catch (err: unknown) {
        if (recaptchaRef.current) {
          try {
            recaptchaRef.current.clear();
          } catch {
            // Ignore
          }
          recaptchaRef.current = null;
        }
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('operation-not-allowed') ||
          msg.includes('CONFIGURATION_NOT_FOUND')
        ) {
          throw new Error(
            'Phone OTP sign-in is not enabled yet in Firebase Console. Please enable Phone under Authentication → Sign-in method, or use Google Sign-In below.'
          );
        }
        if (msg.includes('billing-not-enabled')) {
          throw new Error(
            'Live SMS OTP requires Blaze billing in Firebase Console. You can sign in instantly with Google below.'
          );
        }
        if (msg.includes('too-many-requests')) {
          throw new Error('Too many OTP requests. Please wait a minute and try again.');
        }
        if (msg.includes('invalid-phone-number')) {
          throw new Error('Invalid mobile number format. Enter a 10-digit Indian number.');
        }
        throw new Error(msg);
      }
    },
    []
  );

  const verifyPhoneOtp = useCallback(
    async (otpCode: string, displayName?: string): Promise<User> => {
      if (!confirmationRef.current) {
        throw new Error('OTP session expired. Please request a new OTP.');
      }
      const code = otpCode.replace(/\D/g, '');
      if (code.length !== 6) {
        throw new Error('Please enter the 6-digit OTP sent to your phone.');
      }

      try {
        const cred = await confirmationRef.current.confirm(code);
        let profile = await ensureUserProfile();
        if (!profile) {
          throw new Error('Could not save your profile to the cloud database.');
        }

        const trimmedName = displayName?.trim();
        const phoneDigits = cred.user.phoneNumber
          ? normalizeMobile(cred.user.phoneNumber)
          : profile.mobile;

        if (trimmedName && trimmedName.length >= 2) {
          profile = await dbUpdateUserProfile(profile.id, {
            name: trimmedName,
            mobile: phoneDigits,
            defaultAddress: profile.defaultAddress,
          });
        }

        clearPhoneOtp();
        setUser(profile);
        return profile;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('invalid-verification-code')) {
          throw new Error('Incorrect OTP code. Please check the SMS and try again.');
        }
        if (msg.includes('code-expired')) {
          throw new Error('OTP expired. Please request a new OTP.');
        }
        throw new Error(msg);
      }
    },
    [clearPhoneOtp]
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
    clearPhoneOtp();
    await signOut(firebaseAuth);
    setUser(null);
    setAuthNotice(null);
  }, [clearPhoneOtp]);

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
        sendPhoneOtp,
        verifyPhoneOtp,
        clearPhoneOtp,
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
