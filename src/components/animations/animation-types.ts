export type AnimationEventType =
  | 'RIDE_REQUEST_SENT'
  | 'RIDE_ACCEPTED'
  | 'RIDE_REJECTED'
  | 'RIDE_REQUEST_FAILED'
  | 'DRIVER_ARRIVING'
  | 'TRIP_STARTED'
  | 'TRIP_COMPLETED'
  | 'RIDE_CANCELLED'
  | 'PAYMENT_PROCESSING'
  | 'PAYMENT_SUCCESS'
  | 'PAYMENT_FAILED'
  | 'SOS_ACTIVATING'
  | 'SOS_ACTIVATED'
  | 'SOS_ACTIVATION_FAILED'
  | 'SOS_CONTACTS_NOTIFIED'
  | 'SOS_RESOLVED'
  | 'PROFILE_UPDATED'
  | 'NOTIFICATION_RECEIVED';

export type AnimationSequenceStage =
  | 'CLOSED'
  | 'LIGHT_EMERGE'
  | 'RING_GLOW'
  | 'SHIELD_APPEAR'
  | 'STROKE_DRAW'
  | 'CELEBRATION'
  | 'CONTENT_REVEAL';

export interface AnimationEventDetailRow {
  label: string;
  value: string;
}

export interface AnimationEventPayload {
  /** Unique deterministic event identifier to prevent duplicate playback on re-renders or revisits. */
  eventId: string;
  type: AnimationEventType;
  title: string;
  subtitle: string;
  amountInr?: number;
  statusBadge?: string;
  driverName?: string;
  serviceName?: string;
  driverRating?: number;
  routeLabel?: string;
  details?: readonly AnimationEventDetailRow[];
  timelineSteps?: readonly {
    title: string;
    timestampLabel: string;
    done: boolean;
  }[];
  primaryActionLabel?: string;
  secondaryActionLabel?: string;
  onPrimaryAction?: () => void;
  onSecondaryAction?: () => void;
  onComplete?: () => void;
  /** Auto-closes non-blocking overlay after celebratory sequence finishes if provided (ms). */
  autoDismissMs?: number;
}

export interface AnimationToastItem {
  id: string;
  tone: 'success' | 'warning' | 'error' | 'info';
  title: string;
  message: string;
}

