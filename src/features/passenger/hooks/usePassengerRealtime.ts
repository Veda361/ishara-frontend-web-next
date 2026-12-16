'use client';

import { useEffect, useRef, useState } from 'react';
import {
  createIshaaraSocketClient,
  type IshaaraSocketClient,
} from '@ishaara/api-client';
import {
  REALTIME_EVENTS,
  ROOM_BUILDERS,
  type RealtimeEventEnvelope,
  type RealtimeEventPayloadMap,
} from '@ishaara/shared-types';
import { APP_CONFIG } from '@/config/app';
import type { RealtimeConnectionStatus } from '../types';

export interface LiveJourneyLocation {
  journeyId: string;
  driverId: string;
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
  heading?: number;
  speedKmh?: number;
  recordedAt: string;
  approximateEta?: {
    remainingDistanceMeters: number;
    estimatedDurationSeconds: number;
    estimatedArrivalAt: string;
    isApproximate: true;
    providerName: string;
  };
}

interface UsePassengerRealtimeOptions {
  enabled: boolean;
  userId?: string | null;
  journeyIds?: readonly string[];
  bookingIds?: readonly string[];
  conversationIds?: readonly string[];
  sosIncidentIds?: readonly string[];
  onBookingEvent?: (event: string, payload: unknown) => void;
  onPaymentSucceeded?: (
    payload: RealtimeEventPayloadMap[typeof REALTIME_EVENTS.PAYMENT_SUCCEEDED],
  ) => void;
  onJourneyLifecycleEvent?: (event: string, payload: unknown) => void;
  onSosEvent?: (event: string, payload: unknown) => void;
  onMessageEvent?: (event: string, payload: unknown) => void;
  onReconnect?: () => void;
}

export function usePassengerRealtime(options: UsePassengerRealtimeOptions) {
  const [connectionStatus, setConnectionStatus] =
    useState<RealtimeConnectionStatus>('IDLE');
  const [liveLocationsByJourneyId, setLiveLocationsByJourneyId] = useState<
    Record<string, LiveJourneyLocation>
  >({});

  const clientRef = useRef<IshaaraSocketClient | null>(null);
  const callbacksRef = useRef(options);
  callbacksRef.current = options;

  const journeyKey = (options.journeyIds ?? []).filter(Boolean).sort().join(',');
  const bookingKey = (options.bookingIds ?? []).filter(Boolean).sort().join(',');
  const conversationKey = (options.conversationIds ?? [])
    .filter(Boolean)
    .sort()
    .join(',');
  const sosKey = (options.sosIncidentIds ?? []).filter(Boolean).sort().join(',');

  useEffect(() => {
    if (!options.enabled || !options.userId) {
      if (clientRef.current) {
        clientRef.current.disconnect();
        clientRef.current = null;
      }
      setConnectionStatus('IDLE');
      return;
    }

    setConnectionStatus('CONNECTING');
    const client = createIshaaraSocketClient({
      baseUrl: APP_CONFIG.apiBaseUrl,
      autoConnect: true,
    });
    clientRef.current = client;

    let hadDisconnect = false;

    const handleConnect = () => {
      setConnectionStatus('CONNECTED');
      if (hadDisconnect) {
        hadDisconnect = false;
        callbacksRef.current.onReconnect?.();
      }
    };

    const handleDisconnect = () => {
      hadDisconnect = true;
      setConnectionStatus('DISCONNECTED');
    };

    const handleConnectError = () => {
      setConnectionStatus('ERROR');
    };

    const handleReconnectAttempt = () => {
      hadDisconnect = true;
      setConnectionStatus('RECONNECTING');
    };

    client.socket.on('connect', handleConnect);
    client.socket.on('disconnect', handleDisconnect);
    client.socket.on('connect_error', handleConnectError);
    client.socket.io.on('reconnect_attempt', handleReconnectAttempt);

    const unsubscribers: Array<() => void> = [];

    unsubscribers.push(
      client.onEvent(
        REALTIME_EVENTS.DRIVER_LOCATION_UPDATED,
        (env: RealtimeEventEnvelope<RealtimeEventPayloadMap[typeof REALTIME_EVENTS.DRIVER_LOCATION_UPDATED]>) => {
          const p = env.payload;
          setLiveLocationsByJourneyId((prev) => ({
            ...prev,
            [p.journeyId]: {
              journeyId: p.journeyId,
              driverId: p.driverId,
              latitude: p.latitude,
              longitude: p.longitude,
              accuracyMeters: p.accuracyMeters,
              heading: p.heading,
              speedKmh: p.speedKmh,
              recordedAt: p.recordedAt ?? env.occurredAt,
              approximateEta: p.approximateEta,
            },
          }));
        },
      ),
    );

    const bookingEvents = [
      REALTIME_EVENTS.BOOKING_REQUESTED,
      REALTIME_EVENTS.BOOKING_ACCEPTED,
      REALTIME_EVENTS.BOOKING_CONFIRMED,
      REALTIME_EVENTS.BOOKING_CANCELLED,
    ] as const;

    for (const ev of bookingEvents) {
      unsubscribers.push(
        client.onEvent(
          ev,
          (env: RealtimeEventEnvelope<RealtimeEventPayloadMap[typeof ev]>) => {
            callbacksRef.current.onBookingEvent?.(ev, env.payload);
          },
        ),
      );
    }

    unsubscribers.push(
      client.onEvent(
        REALTIME_EVENTS.PAYMENT_SUCCEEDED,
        (
          env: RealtimeEventEnvelope<
            RealtimeEventPayloadMap[typeof REALTIME_EVENTS.PAYMENT_SUCCEEDED]
          >,
        ) => {
          callbacksRef.current.onPaymentSucceeded?.(env.payload);
        },
      ),
    );

    const journeyEvents = [
      REALTIME_EVENTS.JOURNEY_TRACKING_STARTED,
      REALTIME_EVENTS.JOURNEY_STARTED,
      REALTIME_EVENTS.JOURNEY_ARRIVED,
      REALTIME_EVENTS.JOURNEY_COMPLETED,
      REALTIME_EVENTS.JOURNEY_TRACKING_STOPPED,
      REALTIME_EVENTS.JOURNEY_CANCELLED,
    ] as const;

    for (const ev of journeyEvents) {
      unsubscribers.push(
        client.onEvent(
          ev,
          (env: RealtimeEventEnvelope<RealtimeEventPayloadMap[typeof ev]>) => {
            callbacksRef.current.onJourneyLifecycleEvent?.(ev, env.payload);
          },
        ),
      );
    }

    const sosEvents = [
      REALTIME_EVENTS.SOS_ACTIVATED,
      REALTIME_EVENTS.SOS_STATUS_UPDATED,
    ] as const;

    for (const ev of sosEvents) {
      unsubscribers.push(
        client.onEvent(
          ev,
          (env: RealtimeEventEnvelope<RealtimeEventPayloadMap[typeof ev]>) => {
            callbacksRef.current.onSosEvent?.(ev, env.payload);
          },
        ),
      );
    }

    const messageEvents = [
      REALTIME_EVENTS.MESSAGE_CREATED,
      REALTIME_EVENTS.MESSAGE_DELIVERED,
      REALTIME_EVENTS.MESSAGE_READ,
      REALTIME_EVENTS.CONVERSATION_UPDATED,
    ] as const;

    for (const ev of messageEvents) {
      unsubscribers.push(
        client.onEvent(
          ev,
          (env: RealtimeEventEnvelope<RealtimeEventPayloadMap[typeof ev]>) => {
            callbacksRef.current.onMessageEvent?.(ev, env.payload);
          },
        ),
      );
    }

    return () => {
      unsubscribers.forEach((unsub) => unsub());
      client.socket.off('connect', handleConnect);
      client.socket.off('disconnect', handleDisconnect);
      client.socket.off('connect_error', handleConnectError);
      client.socket.io.off('reconnect_attempt', handleReconnectAttempt);
      client.disconnect();
      clientRef.current = null;
    };
  }, [options.enabled, options.userId]);

  useEffect(() => {
    const client = clientRef.current;
    if (!client || !options.enabled || !options.userId) return;

    const desiredRooms = new Set<string>([
      ROOM_BUILDERS.user(options.userId),
      ...(journeyKey ? journeyKey.split(',').map(ROOM_BUILDERS.journey) : []),
      ...(bookingKey ? bookingKey.split(',').map(ROOM_BUILDERS.booking) : []),
      ...(conversationKey
        ? conversationKey.split(',').map(ROOM_BUILDERS.conversation)
        : []),
      ...(sosKey ? sosKey.split(',').map(ROOM_BUILDERS.sos) : []),
    ]);

    const joinAll = () => {
      desiredRooms.forEach((room) => {
        void client.joinRoom(room).catch(() => {
          // Server rejects unauthorized rooms cleanly; fail closed
        });
      });
    };

    if (client.socket.connected) {
      joinAll();
    }
    client.socket.on('connect', joinAll);

    return () => {
      client.socket.off('connect', joinAll);
      desiredRooms.forEach((room) => {
        if (room !== ROOM_BUILDERS.user(options.userId!)) {
          client.leaveRoom(room);
        }
      });
    };
  }, [
    options.enabled,
    options.userId,
    journeyKey,
    bookingKey,
    conversationKey,
    sosKey,
  ]);

  return {
    connectionStatus,
    liveLocationsByJourneyId,
  };
}
