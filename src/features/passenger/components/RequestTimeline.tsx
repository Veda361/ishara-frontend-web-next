'use client';

import { AlertCircle, Check, Clock, Navigation } from 'lucide-react';
import type { PassengerBookingStatus } from '../types';

interface RequestTimelineProps {
  status: PassengerBookingStatus;
  requestedAtLabel: string;
}

export function RequestTimeline({
  status,
  requestedAtLabel,
}: RequestTimelineProps) {
  const isFailed = status === 'REQUEST_FAILED' || status === 'CANCELLED';
  const isDriverAccepted =
    status === 'DRIVER_ACCEPTED' ||
    status === 'DRIVER_ARRIVING' ||
    status === 'IN_PROGRESS' ||
    status === 'COMPLETED';
  const isTrackingActive =
    status === 'DRIVER_ARRIVING' ||
    status === 'IN_PROGRESS' ||
    status === 'COMPLETED';

  const steps = [
    {
      id: 'sent',
      title: 'Request sent',
      subtitle: `${requestedAtLabel} · Your ride request has been prepared and sent.`,
      state: 'DONE' as const,
    },
    {
      id: 'acceptance',
      title: isFailed
        ? 'Failed to confirm request'
        : isDriverAccepted
          ? 'Driver accepted your request'
          : 'Waiting for driver acceptance',
      subtitle: isFailed
        ? 'We could not send or complete confirmation with the driver.'
        : isDriverAccepted
          ? 'Driver confirmed your boarding seat on this shuttle.'
          : "We'll notify you once the driver responds.",
      state: isFailed
        ? ('FAILED' as const)
        : isDriverAccepted
          ? ('DONE' as const)
          : ('ACTIVE' as const),
    },
    {
      id: 'confirmed',
      title: 'Ride confirmed',
      subtitle: isDriverAccepted
        ? 'Proceed to Fare & Payment or monitor arrival updates.'
        : "You'll see confirmation details once driver accepts.",
      state: isDriverAccepted ? ('DONE' as const) : ('PENDING' as const),
    },
    {
      id: 'track',
      title: 'Track your ride',
      subtitle: isTrackingActive
        ? 'Shuttle route status is active in My Rides.'
        : 'Live tracking will be available after confirmation.',
      state: isTrackingActive ? ('ACTIVE' as const) : ('PENDING' as const),
    },
  ];

  return (
    <ol
      style={{
        listStyle: 'none',
        margin: 0,
        padding: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
      }}
    >
      {steps.map((step, idx) => {
        const isLast = idx === steps.length - 1;
        const circleBg =
          step.state === 'DONE'
            ? '#16a765'
            : step.state === 'FAILED'
              ? '#ef3548'
              : step.state === 'ACTIVE'
                ? '#4035f5'
                : '#e2e5f3';
        const textColor =
          step.state === 'PENDING' ? '#777b9b' : '#11152f';

        return (
          <li
            key={step.id}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '14px',
            }}
          >
            {!isLast ? (
              <span
                style={{
                  position: 'absolute',
                  left: '14px',
                  top: '30px',
                  bottom: '-16px',
                  width: '2px',
                  backgroundColor:
                    step.state === 'DONE' ? '#b5ebd0' : '#e2e5f3',
                }}
                aria-hidden="true"
              />
            ) : null}

            <span
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '999px',
                backgroundColor: circleBg,
                color: step.state === 'PENDING' ? '#777b9b' : '#ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                boxShadow:
                  step.state === 'ACTIVE'
                    ? '0 0 0 5px rgba(64, 53, 245, 0.14)'
                    : undefined,
              }}
              aria-hidden="true"
            >
              {step.state === 'DONE' ? (
                <Check size={15} />
              ) : step.state === 'FAILED' ? (
                <AlertCircle size={15} />
              ) : step.id === 'track' ? (
                <Navigation size={14} />
              ) : (
                <Clock size={14} />
              )}
            </span>

            <div>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.9375rem',
                  fontWeight: 800,
                  color: textColor,
                }}
              >
                {step.title}
              </p>
              <p
                style={{
                  margin: '2px 0 0',
                  fontSize: '0.8125rem',
                  color: '#777b9b',
                  lineHeight: 1.4,
                }}
              >
                {step.subtitle}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

