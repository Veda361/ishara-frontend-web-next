'use client';

export type GoogleMapsErrorCode =
  | 'MISSING_API_KEY'
  | 'AUTH_FAILURE'
  | 'LOAD_TIMEOUT'
  | 'NETWORK_ERROR'
  | 'SSR_UNAVAILABLE';

export class GoogleMapsLoadError extends Error {
  public readonly code: GoogleMapsErrorCode;

  constructor(code: GoogleMapsErrorCode, message: string) {
    super(message);
    this.name = 'GoogleMapsLoadError';
    this.code = code;
  }
}

const SCRIPT_ID = 'ishaara-google-maps-sdk';
const DEFAULT_LOAD_TIMEOUT_MS = 12_000;

let cachedPromise: Promise<typeof google.maps> | null = null;
let authFailed = false;

export function getPublicGoogleMapsApiKey(): string | null {
  const raw =
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_MAPS_API_KEY?.trim() ||
    '';
  return raw.length > 0 ? raw : null;
}

export function isGoogleMapsConfigured(): boolean {
  return getPublicGoogleMapsApiKey() !== null;
}

export function resetGoogleMapsLoaderForTests(): void {
  cachedPromise = null;
  authFailed = false;
}

export interface LoadGoogleMapsOptions {
  timeoutMs?: number;
  libraries?: readonly string[];
}

export function loadGoogleMapsApi(
  options: LoadGoogleMapsOptions = {},
): Promise<typeof google.maps> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(
      new GoogleMapsLoadError(
        'SSR_UNAVAILABLE',
        'Google Maps JavaScript API can only load in the browser.',
      ),
    );
  }

  if (authFailed) {
    return Promise.reject(
      new GoogleMapsLoadError(
        'AUTH_FAILURE',
        'Google Maps authorization failed. Check browser API key and HTTP referrer restrictions.',
      ),
    );
  }

  if (window.google?.maps?.Map) {
    return Promise.resolve(window.google.maps);
  }

  const apiKey = getPublicGoogleMapsApiKey();
  if (!apiKey) {
    return Promise.reject(
      new GoogleMapsLoadError(
        'MISSING_API_KEY',
        'Google Maps browser API key is not configured (NEXT_PUBLIC_GOOGLE_MAPS_API_KEY).',
      ),
    );
  }

  if (cachedPromise) {
    return cachedPromise;
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_LOAD_TIMEOUT_MS;
  const libraries = options.libraries ?? ['geometry', 'marker'];

  cachedPromise = new Promise<typeof google.maps>((resolve, reject) => {
    const win = window as Window & { gm_authFailure?: () => void };
    const previousAuthFailure = win.gm_authFailure;

    const fail = (err: GoogleMapsLoadError) => {
      cachedPromise = null;
      reject(err);
    };

    win.gm_authFailure = () => {
      authFailed = true;
      if (typeof previousAuthFailure === 'function') {
        previousAuthFailure();
      }
      fail(
        new GoogleMapsLoadError(
          'AUTH_FAILURE',
          'Google Maps rejected the browser API key or HTTP referrer restriction.',
        ),
      );
    };

    const callbackName = '__ishaaraGoogleMapsInit';
    const callbackWin = window as unknown as Record<string, (() => void) | undefined>;

    const timer = window.setTimeout(() => {
      if (!window.google?.maps?.Map) {
        fail(
          new GoogleMapsLoadError(
            'LOAD_TIMEOUT',
            'Timed out while loading Google Maps JavaScript API.',
          ),
        );
      }
    }, timeoutMs);

    callbackWin[callbackName] = () => {
      window.clearTimeout(timer);
      delete callbackWin[callbackName];
      if (authFailed) {
        return;
      }
      if (window.google?.maps?.Map) {
        resolve(window.google.maps);
      } else {
        fail(
          new GoogleMapsLoadError(
            'NETWORK_ERROR',
            'Google Maps script loaded but maps namespace is unavailable.',
          ),
        );
      }
    };

    const existing = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      if (window.google?.maps?.Map) {
        window.clearTimeout(timer);
        resolve(window.google.maps);
        return;
      }
      existing.addEventListener(
        'error',
        () => {
          window.clearTimeout(timer);
          fail(
            new GoogleMapsLoadError(
              'NETWORK_ERROR',
              'Failed to load Google Maps JavaScript API script.',
            ),
          );
        },
        { once: true },
      );
      return;
    }

    const params = new URLSearchParams({
      key: apiKey,
      v: 'weekly',
      callback: callbackName,
    });
    if (libraries.length > 0) {
      params.set('libraries', libraries.join(','));
    }

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.async = true;
    script.defer = true;
    script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
    script.onerror = () => {
      window.clearTimeout(timer);
      delete callbackWin[callbackName];
      fail(
        new GoogleMapsLoadError(
          'NETWORK_ERROR',
          'Network error loading Google Maps JavaScript API.',
        ),
      );
    };
    document.head.appendChild(script);
  });

  return cachedPromise;
}

