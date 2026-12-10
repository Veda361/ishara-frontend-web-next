'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type {
  AccountRole,
  AuthMethod,
  AuthSessionState,
  OtpChallenge,
  UserProfileData,
} from '@/types/auth';
import type { AppRoutePath } from '@/config/routes';
import { authService } from '@/features/auth/services/authService';

const STORAGE_KEY = 'ishaara.auth.session.v1';

const INITIAL_AUTH_STATE: AuthSessionState = {
  step: 'UNAUTHENTICATED',
  authMethod: null,
  intendedRole: 'DRIVER_CONDUCTOR',
  otpChallenge: null,
  verifiedPhoneNumber: null,
  profile: null,
  isMockSession: authService.isMockAdapter,
};

interface AuthSessionContextValue {
  state: AuthSessionState;
  hydrated: boolean;
  setIntendedRole: (role: AccountRole) => void;
  beginOtpChallenge: (options: {
    challenge: OtpChallenge;
    authMethod: AuthMethod;
    intendedRole?: AccountRole;
    googleEmail?: string;
    postOtpRoute?: AppRoutePath;
  }) => void;
  completeDirectDriverAuth: (options: {
    authMethod: AuthMethod;
    email?: string;
    phoneNumber?: string;
  }) => void;
  completePassengerGoogleAuth: (options: {
    email: string;
    displayName: string;
    avatarUrl?: string;
    suggestedPhoneDigits?: string;
    existingProfile?: UserProfileData;
  }) => void;
  markOtpVerified: (verifiedPhoneNumber: string) => void;
  updateOtpChallenge: (challenge: OtpChallenge) => void;
  saveCompletedProfile: (profile: UserProfileData) => void;
  resetSession: () => void;
}

const AuthSessionContext = createContext<AuthSessionContextValue | null>(null);

export function AuthSessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, setState] = useState<AuthSessionState>(INITIAL_AUTH_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AuthSessionState>;
        if (parsed && typeof parsed === 'object' && parsed.step) {
          setState({
            ...INITIAL_AUTH_STATE,
            ...parsed,
          });
        }
      }
    } catch {
      // Ignore malformed sessionStorage data and start fresh.
    } finally {
      setHydrated(true);
    }
  }, []);

  const persistState = useCallback((next: AuthSessionState) => {
    setState(next);
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota restrictions.
    }
  }, []);

  const setIntendedRole = useCallback(
    (role: AccountRole) => {
      setState((prev) => {
        const next: AuthSessionState = { ...prev, intendedRole: role };
        try {
          window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota restrictions.
        }
        return next;
      });
    },
    [],
  );

  const beginOtpChallenge = useCallback(
    ({
      challenge,
      authMethod,
      intendedRole,
      googleEmail,
      postOtpRoute,
    }: {
      challenge: OtpChallenge;
      authMethod: AuthMethod;
      intendedRole?: AccountRole;
      googleEmail?: string;
      postOtpRoute?: AppRoutePath;
    }) => {
      setState((prev) => {
        const next: AuthSessionState = {
          ...prev,
          step: 'OTP_PENDING',
          authMethod,
          intendedRole: intendedRole ?? prev.intendedRole,
          googleEmail: googleEmail ?? prev.googleEmail,
          postOtpRoute,
          otpChallenge: challenge,
          verifiedPhoneNumber: null,
        };
        try {
          window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota restrictions.
        }
        return next;
      });
    },
    [],
  );

  const completeDirectDriverAuth = useCallback(
    ({
      authMethod,
      email,
      phoneNumber,
    }: {
      authMethod: AuthMethod;
      email?: string;
      phoneNumber?: string;
    }) => {
      setState((prev) => {
        const next: AuthSessionState = {
          ...prev,
          step: 'OTP_VERIFIED',
          authMethod,
          intendedRole: 'DRIVER_CONDUCTOR',
          googleEmail: authMethod === 'GOOGLE_MOCK' ? email : prev.googleEmail,
          authEmail: email ?? prev.authEmail,
          verifiedPhoneNumber: phoneNumber ?? prev.verifiedPhoneNumber,
        };
        try {
          window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota restrictions.
        }
        return next;
      });
    },
    [],
  );

  const completePassengerGoogleAuth = useCallback(
    ({
      email,
      displayName,
      avatarUrl,
      suggestedPhoneDigits,
      existingProfile,
    }: {
      email: string;
      displayName: string;
      avatarUrl?: string;
      suggestedPhoneDigits?: string;
      existingProfile?: UserProfileData;
    }) => {
      setState((prev) => {
        const isComplete = Boolean(existingProfile && existingProfile.campus);
        const next: AuthSessionState = {
          ...prev,
          step: isComplete ? 'PROFILE_COMPLETED' : 'OTP_VERIFIED',
          authMethod: 'GOOGLE_MOCK',
          intendedRole: 'PASSENGER',
          googleEmail: email,
          googleName: displayName,
          googleAvatarUrl: avatarUrl,
          authEmail: email,
          verifiedPhoneNumber:
            existingProfile?.phoneNumber ??
            (suggestedPhoneDigits ? `+91 ${suggestedPhoneDigits}` : prev.verifiedPhoneNumber),
          profile: existingProfile
            ? { ...existingProfile, role: 'PASSENGER' }
            : prev.profile?.role === 'PASSENGER'
              ? prev.profile
              : null,
        };
        try {
          window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota restrictions.
        }
        return next;
      });
    },
    [],
  );

  const updateOtpChallenge = useCallback((challenge: OtpChallenge) => {
    setState((prev) => {
      const next: AuthSessionState = {
        ...prev,
        otpChallenge: challenge,
      };
      try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota restrictions.
      }
      return next;
    });
  }, []);

  const markOtpVerified = useCallback((verifiedPhoneNumber: string) => {
    setState((prev) => {
      const next: AuthSessionState = {
        ...prev,
        step: 'OTP_VERIFIED',
        verifiedPhoneNumber,
      };
      try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota restrictions.
      }
      return next;
    });
  }, []);

  const saveCompletedProfile = useCallback((profile: UserProfileData) => {
    setState((prev) => {
      const next: AuthSessionState = {
        ...prev,
        step: 'PROFILE_COMPLETED',
        intendedRole: profile.role,
        profile,
      };
      try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota restrictions.
      }
      return next;
    });
  }, []);

  const resetSession = useCallback(() => {
    persistState(INITIAL_AUTH_STATE);
  }, [persistState]);

  const value = useMemo<AuthSessionContextValue>(
    () => ({
      state,
      hydrated,
      setIntendedRole,
      beginOtpChallenge,
      completeDirectDriverAuth,
      completePassengerGoogleAuth,
      markOtpVerified,
      updateOtpChallenge,
      saveCompletedProfile,
      resetSession,
    }),
    [
      state,
      hydrated,
      setIntendedRole,
      beginOtpChallenge,
      completeDirectDriverAuth,
      completePassengerGoogleAuth,
      markOtpVerified,
      updateOtpChallenge,
      saveCompletedProfile,
      resetSession,
    ],
  );

  return (
    <AuthSessionContext.Provider value={value}>
      {children}
    </AuthSessionContext.Provider>
  );
}

export function useAuthSession(): AuthSessionContextValue {
  const ctx = useContext(AuthSessionContext);
  if (!ctx) {
    throw new Error('useAuthSession must be used inside AuthSessionProvider.');
  }
  return ctx;
}

