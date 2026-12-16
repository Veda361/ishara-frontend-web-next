'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Armchair, ChevronRight, Clock, Route, Star } from 'lucide-react';
import { APP_ROUTES } from '@/config/routes';
import type { AvailableRide } from '../types';
import { formatCurrencyInr } from '../services/passengerService';

interface RideCardProps {
  ride: AvailableRide;
}

export function RideCard({ ride }: RideCardProps) {
  const firstStop = ride.stops[0]?.stopName ?? 'Pickup';
  const lastStop = ride.stops[ride.stops.length - 1]?.stopName ?? 'Destination';
  const progressPct = Math.round(ride.routeProgressRatio * 100);

  return (
    <article
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e6e8f6',
        borderRadius: '20px',
        padding: '16px',
        boxShadow: '0 6px 20px rgba(17, 21, 47, 0.05)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      {/* Top Row: Thumbnail + Service Info + Fare Badge */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
          <div
            style={{
              position: 'relative',
              width: '68px',
              height: '50px',
              borderRadius: '12px',
              overflow: 'hidden',
              backgroundColor: '#f2f3ff',
              border: '1px solid #e6e8f6',
              flexShrink: 0,
            }}
          >
            <Image
              src={ride.vehicleImage}
              alt={ride.serviceName}
              fill
              sizes="68px"
              style={{ objectFit: 'cover' }}
            />
          </div>

          <div style={{ minWidth: 0 }}>
            <h2
              style={{
                margin: 0,
                fontSize: '1.0625rem',
                fontWeight: 800,
                color: '#11152f',
              }}
            >
              {ride.serviceName}
            </h2>
            <div
              style={{
                marginTop: '3px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                flexWrap: 'wrap',
                fontSize: '0.8125rem',
                color: '#777b9b',
              }}
            >
              <span>{ride.driverName}</span>
              <span>•</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#11152f', fontWeight: 700 }}>
                <Star size={13} fill="#f59e0b" color="#f59e0b" aria-hidden="true" />
                {ride.driverRating !== null
                  ? `${ride.driverRating.toFixed(1)} (${ride.reviewCount})`
                  : ride.providerType === 'AGENCY'
                    ? ride.agencyDisplayName ?? 'Agency Ride'
                    : 'Individual'}
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  backgroundColor:
                    ride.status === 'ACTIVE'
                      ? '#e7f8ef'
                      : ride.status === 'STARTING_SOON'
                        ? '#fff5e5'
                        : '#fef2f2',
                  color:
                    ride.status === 'ACTIVE'
                      ? '#16a765'
                      : ride.status === 'STARTING_SOON'
                        ? '#d97706'
                        : '#ef3548',
                  fontSize: '0.72rem',
                  fontWeight: 800,
                }}
              >
                <span
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '999px',
                    backgroundColor: 'currentColor',
                  }}
                />
                {ride.status === 'ACTIVE'
                  ? 'Active'
                  : ride.status === 'STARTING_SOON'
                    ? 'Starting Soon'
                    : 'Full'}
              </span>
            </div>
          </div>
        </div>

        <Link
          href={APP_ROUTES.passenger.rideDetails(ride.id)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '6px 12px',
            borderRadius: '999px',
            backgroundColor: '#f2f3ff',
            color: '#11152f',
            fontWeight: 800,
            fontSize: '1rem',
            flexShrink: 0,
          }}
        >
          <span>{formatCurrencyInr(ride.fareInr)}</span>
          <ChevronRight size={15} color="#777b9b" aria-hidden="true" />
        </Link>
      </div>

      {/* Metrics Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '10px',
          paddingTop: '10px',
          borderTop: '1px solid #eef0fa',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '7px' }}>
          <Clock size={15} color="#777b9b" style={{ marginTop: '2px', flexShrink: 0 }} aria-hidden="true" />
          <div>
            <p style={{ margin: 0, fontSize: '0.72rem', color: '#777b9b' }}>
              {ride.status === 'STARTING_SOON' ? 'Departs in' : 'Arriving in'}
            </p>
            <p style={{ margin: '1px 0 0', fontSize: '0.84375rem', fontWeight: 800, color: '#11152f' }}>
              {ride.arrivalLabel}
            </p>
            <p style={{ margin: 0, fontSize: '0.72rem', color: '#777b9b' }}>
              ({ride.distanceAwayLabel})
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '7px' }}>
          <Route size={15} color="#777b9b" style={{ marginTop: '2px', flexShrink: 0 }} aria-hidden="true" />
          <div>
            <p style={{ margin: 0, fontSize: '0.72rem', color: '#777b9b' }}>Route</p>
            <p style={{ margin: '1px 0 0', fontSize: '0.8125rem', fontWeight: 800, color: '#11152f' }}>
              {firstStop} → {lastStop}
            </p>
            <p style={{ margin: 0, fontSize: '0.72rem', color: '#777b9b' }}>
              Est. drop {ride.estimatedDurationMin} min
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '7px', justifyContent: 'flex-end' }}>
          <Armchair size={15} color="#777b9b" style={{ marginTop: '2px', flexShrink: 0 }} aria-hidden="true" />
          <div>
            <p style={{ margin: 0, fontSize: '0.72rem', color: '#777b9b' }}>
              Available Seats
            </p>
            <p style={{ margin: '1px 0 0', fontSize: '0.84375rem', fontWeight: 800, color: '#11152f' }}>
              {ride.availableSeats} / {ride.totalSeats}
            </p>
          </div>
        </div>
      </div>

      {/* Route Progress + CTA Row */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ flex: '1 1 200px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#11152f', whiteSpace: 'nowrap' }}>
            ● {firstStop}
          </span>
          <div
            style={{
              flex: 1,
              height: '4px',
              borderRadius: '999px',
              backgroundColor: '#e6e8f6',
              position: 'relative',
            }}
            aria-hidden="true"
          >
            <span
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: `${progressPct}%`,
                borderRadius: '999px',
                backgroundColor: '#4035f5',
              }}
            />
            <span
              style={{
                position: 'absolute',
                left: `${progressPct}%`,
                top: '50%',
                transform: 'translate(-50%, -50%)',
                width: '10px',
                height: '10px',
                borderRadius: '999px',
                backgroundColor: '#4035f5',
                border: '2px solid #ffffff',
              }}
            />
          </div>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#777b9b', whiteSpace: 'nowrap' }}>
            {lastStop}
          </span>
        </div>

        <Link
          href={APP_ROUTES.passenger.rideDetails(ride.id)}
          style={{
            padding: '9px 16px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #4035f5 0%, #3025d9 100%)',
            color: '#ffffff',
            fontSize: '0.84375rem',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            flexShrink: 0,
          }}
        >
          <span>View Details</span>
          <ChevronRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

