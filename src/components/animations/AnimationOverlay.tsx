'use client';

import type { AnimationEventPayload, AnimationToastItem } from './animation-types';
import { AnimatedToast } from './AnimationPrimitives';
import styles from './AnimationPrimitives.module.css';
import {
  FailureAnimation,
  PaymentSuccessAnimation,
  ProcessingAnimation,
  RideAcceptedAnimation,
  RideRejectedAnimation,
  ShieldSuccessAnimation,
  SOSActivatedAnimation,
  SOSResolvedAnimation,
  SuccessAnimation,
  TripCompletedAnimation,
  TripStartedAnimation,
} from './EventAnimations';

interface AnimationOverlayProps {
  event: AnimationEventPayload | null;
  toasts: readonly AnimationToastItem[];
  onDismissOverlay: () => void;
  onDismissToast: (id: string) => void;
}

export function AnimationOverlay({
  event,
  toasts,
  onDismissOverlay,
  onDismissToast,
}: AnimationOverlayProps) {
  const isEmergency =
    event?.type === 'SOS_ACTIVATED' ||
    event?.type === 'SOS_ACTIVATING' ||
    event?.type === 'SOS_ACTIVATION_FAILED';

  const renderEventBody = () => {
    if (!event) return null;
    switch (event.type) {
      case 'PAYMENT_PROCESSING':
      case 'SOS_ACTIVATING':
        return (
          <ProcessingAnimation event={event} onClose={onDismissOverlay} />
        );
      case 'RIDE_ACCEPTED':
        return (
          <RideAcceptedAnimation event={event} onClose={onDismissOverlay} />
        );
      case 'RIDE_REJECTED':
        return (
          <RideRejectedAnimation event={event} onClose={onDismissOverlay} />
        );
      case 'RIDE_REQUEST_FAILED':
      case 'PAYMENT_FAILED':
      case 'SOS_ACTIVATION_FAILED':
      case 'RIDE_CANCELLED':
        return <FailureAnimation event={event} onClose={onDismissOverlay} />;
      case 'PAYMENT_SUCCESS':
        return (
          <PaymentSuccessAnimation event={event} onClose={onDismissOverlay} />
        );
      case 'TRIP_STARTED':
      case 'DRIVER_ARRIVING':
        return (
          <TripStartedAnimation event={event} onClose={onDismissOverlay} />
        );
      case 'TRIP_COMPLETED':
        return (
          <TripCompletedAnimation event={event} onClose={onDismissOverlay} />
        );
      case 'SOS_ACTIVATED':
        return (
          <SOSActivatedAnimation event={event} onClose={onDismissOverlay} />
        );
      case 'SOS_CONTACTS_NOTIFIED':
        return (
          <ShieldSuccessAnimation event={event} onClose={onDismissOverlay} />
        );
      case 'SOS_RESOLVED':
        return (
          <SOSResolvedAnimation event={event} onClose={onDismissOverlay} />
        );
      case 'RIDE_REQUEST_SENT':
      case 'PROFILE_UPDATED':
      case 'NOTIFICATION_RECEIVED':
      default:
        return (
          <SuccessAnimation event={event} onClose={onDismissOverlay} />
        );
    }
  };

  return (
    <>
      {toasts.length > 0 ? (
        <div className={styles.toastStack} aria-label="Status toast messages">
          {toasts.map((toast) => (
            <AnimatedToast
              key={toast.id}
              toast={toast}
              onDismiss={onDismissToast}
            />
          ))}
        </div>
      ) : null}

      {event ? (
        <div
          className={`${styles.overlayBackdrop} ${
            isEmergency ? styles.overlayBackdropEmergency : ''
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={event.title}
        >
          {renderEventBody()}
        </div>
      ) : null}
    </>
  );
}
