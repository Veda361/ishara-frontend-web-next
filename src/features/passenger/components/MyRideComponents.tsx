'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  Armchair,
  ArrowRight,
  Check,
  Clock,
  MessageSquare,
  Navigation,
  Route,
  ShieldAlert,
  Star,
  Wallet,
} from 'lucide-react';
import { APP_ROUTES } from '@/config/routes';
import type { LiveJourneyLocation } from '../hooks/usePassengerRealtime';
import { formatCurrencyInr } from '../services/passengerService';
import type { PassengerBooking, PassengerBookingStatus } from '../types';
import commonStyles from './PassengerCommon.module.css';

export function RideStatusBadge({ status }: { status: PassengerBookingStatus }) {
  if (status === 'REQUEST_SENT') {
    return <span className={commonStyles.pillAmber}>Pending</span>;
  }
  if (status === 'CANCELLED' || status === 'REQUEST_FAILED') {
    return (
      <span className={commonStyles.pillRed}>
        {status === 'CANCELLED' ? 'Cancelled' : 'Failed'}
      </span>
    );
  }
  const label =
    status === 'DRIVER_ARRIVING'
      ? '● Driver Arriving'
      : status === 'DRIVER_ACCEPTED'
        ? '● Accepted'
        : status === 'IN_PROGRESS'
          ? '● In Progress'
          : '● Completed';

  return <span className={commonStyles.pillGreen}>{label}</span>;
}

const PROGRESS_STAGES = [
  'Request sent',
  'Accepted',
  'Driver arriving',
  'In progress',
];

function getProgressIndex(status: PassengerBookingStatus): number {
  if (status === 'REQUEST_SENT') return 0;
  if (status === 'DRIVER_ACCEPTED') return 1;
  if (status === 'DRIVER_ARRIVING') return 2;
  return 3;
}

export function RideProgressTimeline({
  status,
  ongoingOnly = false,
}: {
  status: PassengerBookingStatus;
  ongoingOnly?: boolean;
}) {
  const activeIdx = getProgressIndex(status);
  const stages = ongoingOnly ? PROGRESS_STAGES.slice(1) : PROGRESS_STAGES;
  const offset = ongoingOnly ? 1 : 0;

  return (
    <div
      style={{
        marginTop: '14px',
        display: 'grid',
        gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))`,
        gap: '6px',
        textAlign: 'center',
      }}
    >
      {stages.map((label, i) => {
        const realIdx = i + offset;
        const done = realIdx < activeIdx;
        const current = realIdx === activeIdx;
        return (
          <div key={label}>
            <span
              style={{
                width: '26px',
                height: '26px',
                margin: '0 auto 5px',
                borderRadius: '999px',
                backgroundColor: done || current ? '#4035f5' : '#e6e8f6',
                color: done || current ? '#ffffff' : '#777b9b',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.72rem',
                fontWeight: 800,
              }}
            >
              {done ? <Check size={13} aria-hidden="true" /> : current ? '●' : ''}
            </span>
            <p
              style={{
                margin: 0,
                fontSize: '0.72rem',
                fontWeight: current ? 800 : 600,
                color: done || current ? '#11152f' : '#777b9b',
              }}
            >
              {label}
            </p>
          </div>
        );
      })}
    </div>
  );
}

interface MyRideCardProps {
  booking: PassengerBooking;
  tab: 'UPCOMING' | 'ONGOING' | 'PAST';
  liveLocation?: LiveJourneyLocation | null;
  chatActive?: boolean;
  onRequestCancel: (booking: PassengerBooking) => void;
  onToggleChat: (booking: PassengerBooking) => void;
  onOpenSafety: (booking: PassengerBooking) => void;
}

export function MyRideCard({
  booking,
  tab,
  liveLocation,
  chatActive = false,
  onRequestCancel,
  onToggleChat,
  onOpenSafety,
}: MyRideCardProps) {
  const isPending = booking.backendStatus === 'PENDING';
  const isCompleted = booking.backendStatus === 'COMPLETED';
  const canPay =
    tab !== 'PAST' &&
    booking.backendStatus === 'ACCEPTED' &&
    booking.paymentStatus !== 'PAID';
  const canChat =
    tab !== 'PAST' &&
    (booking.backendStatus === 'ACCEPTED' ||
      booking.backendStatus === 'CONFIRMED');

  return (
    <article className={commonStyles.card}>
      {/* Top Info */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link href={APP_ROUTES.passenger.rideDetails(booking.rideId)}>
            <Image
              src={booking.vehicleImage}
              alt={booking.serviceName}
              width={66}
              height={46}
              style={{ borderRadius: '10px', objectFit: 'cover', flexShrink: 0 }}
            />
          </Link>
          <div>
            <Link href={APP_ROUTES.passenger.rideDetails(booking.rideId)}>
              <h2 style={{ margin: 0, fontSize: '1.0625rem', fontWeight: 800, color: '#11152f' }}>
                {booking.serviceName}
              </h2>
            </Link>
            <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: '#777b9b' }}>
              {booking.driverName} •{' '}
              <Star
                size={12}
                fill="#f59e0b"
                color="#f59e0b"
                style={{ verticalAlign: 'middle' }}
              />{' '}
              {booking.driverRating !== null
                ? `${booking.driverRating.toFixed(1)} (${booking.reviewCount})`
                : booking.providerType === 'AGENCY'
                  ? 'Agency Ride'
                  : 'Individual Ride'}
            </p>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <RideStatusBadge status={booking.status} />
          <p style={{ margin: '6px 0 0', fontWeight: 800, fontSize: '1rem', color: '#11152f' }}>
            {formatCurrencyInr(booking.fareBreakdown.baseFareInr)}
          </p>
        </div>
      </div>

      {/* Route & Time */}
      <div
        style={{
          marginTop: '12px',
          paddingTop: '10px',
          borderTop: '1px solid #eef0fa',
        }}
      >
        <p style={{ margin: 0, fontWeight: 800, color: '#11152f' }}>
          {booking.pickupName} → {booking.destinationName}
        </p>
        <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: '#777b9b' }}>
          {booking.dateLabel} • {booking.departureTimeRangeLabel}
        </p>
      </div>

      {tab === 'PAST' ? (
        <div
          style={{
            marginTop: '12px',
            padding: '10px 12px',
            borderRadius: '12px',
            backgroundColor: '#f7f8ff',
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: '8px',
            fontSize: '0.8125rem',
          }}
        >
          <div>
            <span style={{ color: '#777b9b', display: 'block', fontSize: '0.72rem' }}>
              <Clock size={12} style={{ verticalAlign: 'middle', marginRight: '3px' }} />
              Duration
            </span>
            <strong>{booking.durationMin} min</strong>
          </div>
          <div>
            <span style={{ color: '#777b9b', display: 'block', fontSize: '0.72rem' }}>
              <Route size={12} style={{ verticalAlign: 'middle', marginRight: '3px' }} />
              Distance
            </span>
            <strong>{booking.distanceKm} km</strong>
          </div>
          <div>
            <span style={{ color: '#777b9b', display: 'block', fontSize: '0.72rem' }}>
              <Armchair size={12} style={{ verticalAlign: 'middle', marginRight: '3px' }} />
              Seats
            </span>
            <strong>{booking.seatsBooked}</strong>
          </div>
        </div>
      ) : (
        <RideProgressTimeline
          status={booking.status}
          ongoingOnly={tab === 'ONGOING'}
        />
      )}

      {liveLocation && tab !== 'PAST' ? (
        <div
          style={{
            marginTop: '12px',
            padding: '10px 12px',
            borderRadius: '12px',
            backgroundColor: '#eef8f2',
            border: '1px solid #b5ebd0',
            fontSize: '0.8125rem',
            color: '#0d7a43',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <strong>Live Driver Telemetry</strong>
            <span style={{ display: 'block', color: '#166534' }}>
              Lat {liveLocation.latitude.toFixed(4)}, Lng{' '}
              {liveLocation.longitude.toFixed(4)}
              {typeof liveLocation.speedKmh === 'number'
                ? ` · ${Math.round(liveLocation.speedKmh)} km/h`
                : ''}
            </span>
          </div>
          {liveLocation.approximateEta ? (
            <span style={{ fontWeight: 800 }}>
              Approx ETA:{' '}
              {Math.max(
                1,
                Math.round(
                  liveLocation.approximateEta.estimatedDurationSeconds / 60,
                ),
              )}{' '}
              min (est.)
            </span>
          ) : null}
        </div>
      ) : null}

      {/* Action Buttons by Exact Booking State */}
      <div
        style={{
          marginTop: '14px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
          gap: '10px',
        }}
      >
        {tab !== 'PAST' &&
        (booking.backendStatus === 'PENDING' ||
          booking.backendStatus === 'ACCEPTED' ||
          booking.backendStatus === 'CONFIRMED') ? (
          <button
            type="button"
            onClick={() => onRequestCancel(booking)}
            className={commonStyles.dangerOutlineCta}
          >
            Cancel Booking
          </button>
        ) : null}

        {canChat ? (
          <button
            type="button"
            onClick={() => onToggleChat(booking)}
            className={commonStyles.outlineCta}
          >
            <MessageSquare size={15} aria-hidden="true" />
            <span>{chatActive ? 'Close Chat' : 'Chat Driver'}</span>
          </button>
        ) : null}

        {canPay ? (
          <Link
            href={APP_ROUTES.passenger.fare(booking.id)}
            className={commonStyles.primaryCta}
          >
            <Wallet size={15} aria-hidden="true" />
            <span>Pay Fare</span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        ) : null}

        {tab === 'ONGOING' ? (
          <Link
            href={APP_ROUTES.passenger.rideRoute(booking.rideId)}
            className={commonStyles.outlineCta}
          >
            <Navigation size={15} aria-hidden="true" />
            <span>Live Tracking</span>
          </Link>
        ) : null}

        {tab !== 'PAST' && !isPending ? (
          <button
            type="button"
            onClick={() => onOpenSafety(booking)}
            className={commonStyles.dangerOutlineCta}
          >
            <ShieldAlert size={15} aria-hidden="true" />
            <span>Travel Safety</span>
          </button>
        ) : null}

        {isCompleted && !booking.reviewSubmitted ? (
          <Link
            href={APP_ROUTES.passenger.review(booking.id)}
            className={commonStyles.outlineCta}
          >
            <Star size={15} aria-hidden="true" />
            <span>Rate Ride</span>
          </Link>
        ) : null}

        <Link
          href={
            booking.backendStatus === 'PENDING' || booking.backendStatus === 'ACCEPTED'
              ? APP_ROUTES.passenger.requestStatus(booking.requestId)
              : booking.paymentStatus === 'PAID'
                ? APP_ROUTES.passenger.paymentSuccess(booking.id)
                : APP_ROUTES.passenger.rideDetails(booking.rideId)
          }
          className={commonStyles.outlineCta}
        >
          <span>View Details</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

