'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  Armchair,
  ArrowRight,
  Check,
  Clock,
  Navigation,
  Phone,
  Route,
  ShieldAlert,
  Star,
  Wallet,
} from 'lucide-react';
import { APP_ROUTES } from '@/config/routes';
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
  onRequestCancel: (booking: PassengerBooking) => void;
  onContactDriver: (booking: PassengerBooking) => void;
  onOpenSafety: (booking: PassengerBooking) => void;
  onAdvanceDemoStatus: (
    bookingId: string,
    status: PassengerBookingStatus,
  ) => void;
}

export function MyRideCard({
  booking,
  tab,
  onRequestCancel,
  onContactDriver,
  onOpenSafety,
  onAdvanceDemoStatus,
}: MyRideCardProps) {
  const isPending = booking.status === 'REQUEST_SENT';
  const isCompleted = booking.status === 'COMPLETED';
  const canPay =
    tab !== 'PAST' &&
    booking.paymentStatus !== 'PAID' &&
    booking.status !== 'CANCELLED';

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
              {booking.driverRating.toFixed(1)} ({booking.reviewCount})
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

      {/* Action Buttons by Exact Booking State */}
      <div
        style={{
          marginTop: '14px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
          gap: '10px',
        }}
      >
        {isPending ? (
          <button
            type="button"
            onClick={() => onRequestCancel(booking)}
            className={commonStyles.dangerOutlineCta}
          >
            Cancel Request
          </button>
        ) : null}

        {!isPending && tab !== 'PAST' ? (
          <button
            type="button"
            onClick={() => onContactDriver(booking)}
            className={commonStyles.outlineCta}
          >
            <Phone size={15} aria-hidden="true" />
            <span>Contact Driver</span>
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

        {isPending ? (
          <button
            type="button"
            onClick={() => onAdvanceDemoStatus(booking.id, 'DRIVER_ACCEPTED')}
            className={commonStyles.outlineCta}
          >
            Simulate Accept
          </button>
        ) : null}

        {booking.status === 'DRIVER_ACCEPTED' ? (
          <button
            type="button"
            onClick={() => onAdvanceDemoStatus(booking.id, 'DRIVER_ARRIVING')}
            className={commonStyles.outlineCta}
          >
            Simulate Arriving
          </button>
        ) : null}

        {booking.status === 'DRIVER_ARRIVING' ? (
          <button
            type="button"
            onClick={() => onAdvanceDemoStatus(booking.id, 'IN_PROGRESS')}
            className={commonStyles.outlineCta}
          >
            Start Demo Trip
          </button>
        ) : null}

        {booking.status === 'IN_PROGRESS' ? (
          <button
            type="button"
            onClick={() => onAdvanceDemoStatus(booking.id, 'COMPLETED')}
            className={commonStyles.outlineCta}
          >
            Mark Completed (Demo)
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
            booking.status === 'REQUEST_SENT'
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

