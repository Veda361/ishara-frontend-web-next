'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  DriverProfileDto,
  PassengerProfileDto,
  UserProfileDto,
} from '@ishaara/shared-types';
import type {
  AccountRole,
  AuthMethod,
  AuthSessionState,
  OtpChallenge,
  UserProfileData,
} from '@/types/auth';
import type { AppRoutePath } from '@/config/routes';
import {
  authService,
  type ServerSessionResult,
  type ServerSessionSnapshot,
} from '@/features/auth/services/authService';
import type { AuthSessionStatus } from '@/features/auth/utils/routeDecision';

const LEGACY_SESSION_STORAGE_KEY = 'ishaara.auth.session.v1';

const INITIAL_AUTH_STATE: AuthSessionState = {
  step: 'UNAUTHENTICATED',
  authMethod: null,
  intendedRole: 'DRIVER_CONDUCTOR',
  otpChallenge: null,
  verifiedPhoneNumber: null,
  profile: null,
  isMockSession: false,
};

interface AuthSessionContextValue {
  state: AuthSessionState;
  hydrated: boolean;
  sessionStatus: AuthSessionStatus;
  sessionError: string | null;
  user: UserProfileDto | null;
  passengerProfile: PassengerProfileDto | null;
  driverProfile: DriverProfileDto | null;
  setPassengerProfile: (profile: PassengerProfileDto | null) => void;
  setDriverProfile: (profile: DriverProfileDto | null) => void;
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
  markOtpVerified: (
    verifiedPhoneNumber: string,
    serverSnapshot?: ServerSessionSnapshot | null,
  ) => void;
  updateOtpChallenge: (challenge: OtpChallenge) => void;
  saveCompletedProfile: (
    profile: UserProfileData,
    extras?: { user?: UserProfileDto; passengerProfile?: PassengerProfileDto },
  ) => void;
  refreshServerSession: () => Promise<ServerSessionResult>;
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
  const [sessionStatus, setSessionStatus] = useState<AuthSessionStatus>('loading');
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfileDto | null>(null);
  const [passengerProfile, setPassengerProfileState] =
    useState<PassengerProfileDto | null>(null);
  const [driverProfile, setDriverProfileState] = useState<DriverProfileDto | null>(null);
  const inFlightRefreshRef = useRef<Promise<ServerSessionResult> | null>(null);

  const applyServerSnapshot = useCallback((snapshot: ServerSessionSnapshot | null) => {
    if (!snapshot) {
      setUser(null);
      setPassengerProfileState(null);
      setDriverProfileState(null);
      setState((prev) => ({
        ...INITIAL_AUTH_STATE,
        intendedRole: prev.intendedRole,
      }));
      return;
    }

    setUser(snapshot.user);
    setPassengerProfileState(snapshot.passengerProfile);
    setDriverProfileState(snapshot.driverProfile);
    setState((prev) => ({
      ...prev,
      step: snapshot.profileComplete ? 'PROFILE_COMPLETED' : 'OTP_VERIFIED',
      intendedRole: snapshot.role,
      verifiedPhoneNumber: snapshot.verifiedPhoneNumber ?? prev.verifiedPhoneNumber,
      profile: snapshot.profileData,
      isMockSession: false,
    }));
  }, []);

  const executeSessionFetch = useCallback(
    async (signal?: AbortSignal): Promise<ServerSessionResult> => {
      if (inFlightRefreshRef.current) {
        return inFlightRefreshRef.current;
      }

      const promise = (async () => {
        try {
          const result = await authService.getServerSessionResult(signal);
          if (signal?.aborted) {
            return result;
          }
          if (result.status === 'authenticated' && result.snapshot) {
            setSessionStatus('authenticated');
            setSessionError(null);
            applyServerSnapshot(result.snapshot);
          } else if (result.status === 'unauthenticated') {
            setSessionStatus('unauthenticated');
            setSessionError(null);
            applyServerSnapshot(null);
          } else if (result.status === 'expired') {
            setSessionStatus('expired');
            setSessionError(result.error ?? 'Session expired.');
            applyServerSnapshot(null);
          } else {
            setSessionStatus('error');
            setSessionError(result.error ?? 'Unable to verify session with server.');
          }
          return result;
        } catch (err) {
          const errorResult: ServerSessionResult = {
            status: 'error',
            snapshot: null,
            error:
              err instanceof Error ? err.message : 'Unable to verify session with server.',
          };
          if (!signal?.aborted) {
            setSessionStatus('error');
            setSessionError(errorResult.error ?? null);
          }
          return errorResult;
        } finally {
          inFlightRefreshRef.current = null;
        }
      })();

      inFlightRefreshRef.current = promise;
      return promise;
    },
    [applyServerSnapshot],
  );

  const refreshServerSession = useCallback(async () => {
    setSessionStatus('loading');
    setSessionError(null);
    return executeSessionFetch();
  }, [executeSessionFetch]);

  useEffect(() => {
    // Purge legacy client-only sessionStorage state so client storage can never escalate auth
    try {
      window.sessionStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }

    const controller = new AbortController();
    void executeSessionFetch(controller.signal).finally(() => {
      if (!controller.signal.aborted) {
        setHydrated(true);
      }
    });

    return () => controller.abort();
  }, [executeSessionFetch]);

  const setIntendedRole = useCallback((role: AccountRole) => {
    setState((prev) => ({ ...prev, intendedRole: role }));
  }, []);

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
      setState((prev) => ({
        ...prev,
        step: 'OTP_PENDING',
        authMethod,
        intendedRole: intendedRole ?? prev.intendedRole,
        googleEmail: googleEmail ?? prev.googleEmail,
        postOtpRoute,
        otpChallenge: challenge,
        verifiedPhoneNumber: null,
      }));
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
      setState((prev) => ({
        ...prev,
        step: 'OTP_VERIFIED',
        authMethod,
        intendedRole: 'DRIVER_CONDUCTOR',
        googleEmail: authMethod === 'GOOGLE' || authMethod === 'GOOGLE_MOCK' ? email : prev.googleEmail,
        authEmail: email ?? prev.authEmail,
        verifiedPhoneNumber: phoneNumber ?? prev.verifiedPhoneNumber,
      }));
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
        return {
          ...prev,
          step: isComplete ? 'PROFILE_COMPLETED' : 'OTP_VERIFIED',
          authMethod: 'GOOGLE',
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
      });
    },
    [],
  );

  const updateOtpChallenge = useCallback((challenge: OtpChallenge) => {
    setState((prev) => ({
      ...prev,
      otpChallenge: challenge,
    }));
  }, []);

  const markOtpVerified = useCallback(
    (verifiedPhoneNumber: string, serverSnapshot?: ServerSessionSnapshot | null) => {
      if (serverSnapshot) {
        setSessionStatus('authenticated');
        setSessionError(null);
        setUser(serverSnapshot.user);
        setPassengerProfileState(serverSnapshot.passengerProfile);
        setDriverProfileState(serverSnapshot.driverProfile);
      }
      setState((prev) => {
        if (serverSnapshot) {
          return {
            ...prev,
            step: serverSnapshot.profileComplete ? 'PROFILE_COMPLETED' : 'OTP_VERIFIED',
            intendedRole: serverSnapshot.role,
            verifiedPhoneNumber,
            profile: serverSnapshot.profileData,
            isMockSession: false,
          };
        }
        return {
          ...prev,
          step: 'OTP_VERIFIED',
          verifiedPhoneNumber,
        };
      });
    },
    [],
  );

  const setPassengerProfile = useCallback((profile: PassengerProfileDto | null) => {
    setPassengerProfileState(profile);
  }, []);

  const setDriverProfile = useCallback((profile: DriverProfileDto | null) => {
    setDriverProfileState(profile);
  }, []);

  const saveCompletedProfile = useCallback(
    (
      profile: UserProfileData,
      extras?: { user?: UserProfileDto; passengerProfile?: PassengerProfileDto },
    ) => {
      if (extras?.user) setUser(extras.user);
      if (extras?.passengerProfile) setPassengerProfileState(extras.passengerProfile);
      setSessionStatus('authenticated');
      setSessionError(null);
      setState((prev) => ({
        ...prev,
        step: 'PROFILE_COMPLETED',
        intendedRole: profile.role,
        profile,
      }));
    },
    [],
  );

  const resetSession = useCallback(() => {
    setUser(null);
    setPassengerProfileState(null);
    setDriverProfileState(null);
    setSessionStatus('unauthenticated');
    setSessionError(null);
    setState(INITIAL_AUTH_STATE);
    try {
      window.sessionStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
    void authService.signOut();
  }, []);

  const value = useMemo<AuthSessionContextValue>(
    () => ({
      state,
      hydrated,
      sessionStatus,
      sessionError,
      user,
      passengerProfile,
      driverProfile,
      setPassengerProfile,
      setDriverProfile,
      setIntendedRole,
      beginOtpChallenge,
      completeDirectDriverAuth,
      completePassengerGoogleAuth,
      markOtpVerified,
      updateOtpChallenge,
      saveCompletedProfile,
      refreshServerSession,
      resetSession,
    }),
    [
      state,
      hydrated,
      sessionStatus,
      sessionError,
      user,
      passengerProfile,
      driverProfile,
      setPassengerProfile,
      setDriverProfile,
      setIntendedRole,
      beginOtpChallenge,
      completeDirectDriverAuth,
      completePassengerGoogleAuth,
      markOtpVerified,
      updateOtpChallenge,
      saveCompletedProfile,
      refreshServerSession,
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
