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
import { ANIMATION_DURATIONS } from './animation-config';
import { AnimationOverlay } from './AnimationOverlay';
import type {
  AnimationEventPayload,
  AnimationToastItem,
} from './animation-types';

const PLAYED_EVENTS_KEY = 'ishaara.playedAnimations.v1';

interface AnimationContextValue {
  emitAnimationEvent: (payload: AnimationEventPayload) => boolean;
  showToast: (toast: Omit<AnimationToastItem, 'id'>) => void;
  dismissOverlay: () => void;
  hasEventPlayed: (eventId: string) => boolean;
}

const AnimationContext = createContext<AnimationContextValue | null>(null);

export function AnimationProvider({ children }: { children: React.ReactNode }) {
  const [activeEvent, setActiveEvent] =
    useState<AnimationEventPayload | null>(null);
  const [toasts, setToasts] = useState<AnimationToastItem[]>([]);
  const playedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(PLAYED_EVENTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          playedIdsRef.current = new Set(
            parsed.filter((v): v is string => typeof v === 'string'),
          );
        }
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const persistPlayed = useCallback((eventId: string) => {
    playedIdsRef.current.add(eventId);
    try {
      window.sessionStorage.setItem(
        PLAYED_EVENTS_KEY,
        JSON.stringify([...playedIdsRef.current].slice(-60)),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const hasEventPlayed = useCallback(
    (eventId: string) => playedIdsRef.current.has(eventId),
    [],
  );

  const dismissOverlay = useCallback(() => {
    setActiveEvent((curr) => {
      if (curr?.onComplete) {
        curr.onComplete();
      }
      return null;
    });
  }, []);

  const emitAnimationEvent = useCallback(
    (payload: AnimationEventPayload): boolean => {
      if (playedIdsRef.current.has(payload.eventId)) {
        return false;
      }
      persistPlayed(payload.eventId);
      setActiveEvent(payload);
      return true;
    },
    [persistPlayed],
  );

  useEffect(() => {
    if (!activeEvent?.autoDismissMs) return;
    const timer = window.setTimeout(() => {
      dismissOverlay();
    }, activeEvent.autoDismissMs);
    return () => window.clearTimeout(timer);
  }, [activeEvent, dismissOverlay]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<AnimationToastItem, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, ANIMATION_DURATIONS.toastAutoHideMs);
    },
    [],
  );

  const value = useMemo<AnimationContextValue>(
    () => ({
      emitAnimationEvent,
      showToast,
      dismissOverlay,
      hasEventPlayed,
    }),
    [emitAnimationEvent, showToast, dismissOverlay, hasEventPlayed],
  );

  return (
    <AnimationContext.Provider value={value}>
      {children}
      <AnimationOverlay
        event={activeEvent}
        toasts={toasts}
        onDismissOverlay={dismissOverlay}
        onDismissToast={dismissToast}
      />
    </AnimationContext.Provider>
  );
}

export function useAnimationController() {
  const ctx = useContext(AnimationContext);
  if (!ctx) {
    throw new Error(
      'useAnimationController must be used inside AnimationProvider.',
    );
  }
  return ctx;
}

