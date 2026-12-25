'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type BrowserGeolocationStatus,
  DEFAULT_GEOLOCATION_THRESHOLDS,
  type GeolocationThresholds,
  startBrowserPositionWatch,
  type ValidatedBrowserPosition,
} from './browserGeolocation';

export interface UseBrowserGeolocationOptions {
  enabled?: boolean;
  thresholds?: Partial<GeolocationThresholds>;
  onPosition?: (position: ValidatedBrowserPosition) => void;
}

export interface UseBrowserGeolocationResult {
  status: BrowserGeolocationStatus;
  position: ValidatedBrowserPosition | null;
  errorMessage: string | null;
  lastUpdatedAt: string | null;
  isActive: boolean;
  isAccurate: boolean;
  isLowAccuracy: boolean;
  isDesktopEstimated: boolean;
  restart: () => void;
}

export function useBrowserGeolocation(
  options: UseBrowserGeolocationOptions = {},
): UseBrowserGeolocationResult {
  const { enabled = true, thresholds, onPosition } = options;
  const maxStaleMs =
    thresholds?.maxStaleMs ?? DEFAULT_GEOLOCATION_THRESHOLDS.maxStaleMs;
  const accurateMaxMeters =
    thresholds?.accurateMaxMeters ??
    DEFAULT_GEOLOCATION_THRESHOLDS.accurateMaxMeters;
  const networkEstimateMinMeters =
    thresholds?.networkEstimateMinMeters ??
    DEFAULT_GEOLOCATION_THRESHOLDS.networkEstimateMinMeters;
  const timeoutMs =
    thresholds?.timeoutMs ?? DEFAULT_GEOLOCATION_THRESHOLDS.timeoutMs;
  const maximumAgeMs =
    thresholds?.maximumAgeMs ?? DEFAULT_GEOLOCATION_THRESHOLDS.maximumAgeMs;
  const maxFutureDriftMs =
    thresholds?.maxFutureDriftMs ??
    DEFAULT_GEOLOCATION_THRESHOLDS.maxFutureDriftMs;

  const [status, setStatus] = useState<BrowserGeolocationStatus>(
    enabled ? 'REQUESTING' : 'IDLE',
  );
  const [position, setPosition] = useState<ValidatedBrowserPosition | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [watchNonce, setWatchNonce] = useState(0);

  const onPositionRef = useRef(onPosition);
  onPositionRef.current = onPosition;

  const restart = useCallback(() => {
    setWatchNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      setStatus('IDLE');
      return;
    }

    setStatus('REQUESTING');
    setErrorMessage(null);

    const resolvedThresholds: Partial<GeolocationThresholds> = {
      accurateMaxMeters,
      networkEstimateMinMeters,
      maxStaleMs,
      maxFutureDriftMs,
      timeoutMs,
      maximumAgeMs,
    };

    const watcher = startBrowserPositionWatch({
      thresholds: resolvedThresholds,
      onPosition: (validated) => {
        setPosition(validated);
        setStatus(validated.status);
        setErrorMessage(null);
        onPositionRef.current?.(validated);
      },
      onError: (failure) => {
        setStatus(failure.status);
        setErrorMessage(failure.message);
        // Never keep an old location marked as current if permission was denied or fix is stale.
        if (failure.status === 'PERMISSION_DENIED' || failure.status === 'STALE') {
          setPosition(null);
        }
      },
    });

    return () => {
      watcher.stop();
    };
  }, [
    accurateMaxMeters,
    enabled,
    maxFutureDriftMs,
    maxStaleMs,
    maximumAgeMs,
    networkEstimateMinMeters,
    timeoutMs,
    watchNonce,
  ]);

  // Transition active fixes to STALE if no fresher update arrives within maxStaleMs.
  useEffect(() => {
    if (
      !enabled ||
      !position ||
      (status !== 'ACTIVE_ACCURATE' && status !== 'ACTIVE_LOW_ACCURACY')
    ) {
      return;
    }

    const elapsedMs = Math.max(0, Date.now() - position.timestampMs);
    const remainingMs = Math.max(250, maxStaleMs - elapsedMs);
    const timer = window.setTimeout(() => {
      setStatus('STALE');
      setErrorMessage(
        `No fresh GPS update received in the last ${Math.round(maxStaleMs / 1000)}s.`,
      );
    }, remainingMs);

    return () => {
      window.clearTimeout(timer);
    };
  }, [enabled, maxStaleMs, position, status]);

  return useMemo(
    () => ({
      status,
      position,
      errorMessage,
      lastUpdatedAt: position?.recordedAtIso ?? null,
      isActive: status === 'ACTIVE_ACCURATE' || status === 'ACTIVE_LOW_ACCURACY',
      isAccurate: status === 'ACTIVE_ACCURATE',
      isLowAccuracy: status === 'ACTIVE_LOW_ACCURACY',
      isDesktopEstimated: Boolean(position?.isNetworkEstimated),
      restart,
    }),
    [errorMessage, position, restart, status],
  );
}

