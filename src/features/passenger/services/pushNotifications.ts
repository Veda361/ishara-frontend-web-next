import type {
  NotificationPushConfigDto,
  PushDeviceTokenDto,
} from '@ishaara/shared-types';
import {
  resolveSafePassengerRoute,
  passengerService,
} from './passengerService';

export type WebPushSupportStatus =
  | 'READY'
  | 'UNSUPPORTED_BROWSER'
  | 'NOT_CONFIGURED'
  | 'PERMISSION_DENIED'
  | 'PERMISSION_DEFAULT'
  | 'REGISTERED'
  | 'BLOCKED_OR_ERROR';

export interface WebPushRegistrationResult {
  ok: boolean;
  status: WebPushSupportStatus;
  tokenRecord?: PushDeviceTokenDto;
  message: string;
}

export function isWebPushBrowserSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'Notification' in window &&
    'serviceWorker' in navigator &&
    typeof window.PushManager !== 'undefined'
  );
}

export function getBrowserNotificationPermission():
  | NotificationPermission
  | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

function buildSwUrl(config: NotificationPushConfigDto['firebaseConfig']): string {
  const params = new URLSearchParams();
  if (config.apiKey) params.set('apiKey', config.apiKey);
  if (config.authDomain) params.set('authDomain', config.authDomain);
  if (config.projectId) params.set('projectId', config.projectId);
  if (config.storageBucket) params.set('storageBucket', config.storageBucket);
  if (config.messagingSenderId) params.set('messagingSenderId', config.messagingSenderId);
  if (config.appId) params.set('appId', config.appId);
  return `/firebase-messaging-sw.js?${params.toString()}`;
}

export async function enableAndRegisterWebPush(
  deviceLabel = 'ISHAARA Web Browser',
): Promise<WebPushRegistrationResult> {
  if (!isWebPushBrowserSupported()) {
    return {
      ok: false,
      status: 'UNSUPPORTED_BROWSER',
      message: 'This browser does not support Web Push notifications.',
    };
  }

  const pushConfig = await passengerService.getPushConfig();
  if (
    !pushConfig ||
    !pushConfig.configured ||
    pushConfig.pushProvider === 'disabled' ||
    !pushConfig.firebaseConfig.apiKey ||
    !pushConfig.firebaseConfig.projectId ||
    !pushConfig.firebaseConfig.messagingSenderId ||
    !pushConfig.firebaseConfig.appId ||
    !pushConfig.vapidKey
  ) {
    return {
      ok: false,
      status: 'NOT_CONFIGURED',
      message: 'Web push provider configuration is currently unavailable on the server.',
    };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }

  if (permission !== 'granted') {
    return {
      ok: false,
      status: 'PERMISSION_DENIED',
      message: 'Browser notification permission was not granted.',
    };
  }

  try {
    const [{ getApp, getApps, initializeApp }, { getMessaging, getToken }] =
      await Promise.all([import('firebase/app'), import('firebase/messaging')]);

    const appConfig = {
      apiKey: pushConfig.firebaseConfig.apiKey,
      authDomain: pushConfig.firebaseConfig.authDomain ?? undefined,
      projectId: pushConfig.firebaseConfig.projectId,
      storageBucket: pushConfig.firebaseConfig.storageBucket ?? undefined,
      messagingSenderId: pushConfig.firebaseConfig.messagingSenderId,
      appId: pushConfig.firebaseConfig.appId,
    };

    const app = getApps().length > 0 ? getApp() : initializeApp(appConfig);
    const registration = await navigator.serviceWorker.register(
      buildSwUrl(pushConfig.firebaseConfig),
      { scope: '/' },
    );
    const messaging = getMessaging(app);
    const token = await getToken(messaging, {
      vapidKey: pushConfig.vapidKey,
      serviceWorkerRegistration: registration,
    });

    if (!token) {
      return {
        ok: false,
        status: 'BLOCKED_OR_ERROR',
        message: 'Firebase did not issue a browser registration token.',
      };
    }

    const tokenRecord = await passengerService.registerDeviceToken({
      platform: 'WEB',
      providerName: 'fcm',
      deviceToken: token,
      deviceLabel,
    });

    return {
      ok: true,
      status: 'REGISTERED',
      tokenRecord,
      message: 'Web push notifications enabled for this browser.',
    };
  } catch (err) {
    return {
      ok: false,
      status: 'BLOCKED_OR_ERROR',
      message:
        err instanceof Error
          ? err.message
          : 'Unable to register Firebase Cloud Messaging token.',
    };
  }
}

export async function attachForegroundPushListener(
  onForegroundMessage: (payload: {
    title: string;
    body: string;
    href: string;
  }) => void,
): Promise<() => void> {
  if (!isWebPushBrowserSupported() || Notification.permission !== 'granted') {
    return () => {};
  }

  const pushConfig = await passengerService.getPushConfig();
  if (
    !pushConfig?.configured ||
    !pushConfig.firebaseConfig.apiKey ||
    !pushConfig.firebaseConfig.projectId ||
    !pushConfig.firebaseConfig.messagingSenderId ||
    !pushConfig.firebaseConfig.appId
  ) {
    return () => {};
  }

  try {
    const [{ getApp, getApps, initializeApp }, { getMessaging, onMessage }] =
      await Promise.all([import('firebase/app'), import('firebase/messaging')]);

    const app =
      getApps().length > 0
        ? getApp()
        : initializeApp({
            apiKey: pushConfig.firebaseConfig.apiKey,
            authDomain: pushConfig.firebaseConfig.authDomain ?? undefined,
            projectId: pushConfig.firebaseConfig.projectId,
            storageBucket: pushConfig.firebaseConfig.storageBucket ?? undefined,
            messagingSenderId: pushConfig.firebaseConfig.messagingSenderId,
            appId: pushConfig.firebaseConfig.appId,
          });
    const messaging = getMessaging(app);
    const unsubscribe = onMessage(messaging, (payload) => {
      const title = payload.notification?.title ?? 'ISHAARA Update';
      const body = payload.notification?.body ?? '';
      const data = (payload.data ?? {}) as Record<string, unknown>;
      const href = resolveSafePassengerRoute(data);
      onForegroundMessage({ title, body, href });
    });
    return unsubscribe;
  } catch {
    return () => {};
  }
}

