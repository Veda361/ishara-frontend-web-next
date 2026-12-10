'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { formatCurrencyInr } from '../services/passengerService';
import type { RideHistoryEntry, RideHistoryFilterTab } from '../types';
import commonStyles from './PassengerCommon.module.css';

const HISTORY_TABS: readonly { id: RideHistoryFilterTab; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'COMPLETED', label: 'Completed' },
  { id: 'PENDING', label: 'Pending' },
  { id: 'CANCELLED', label: 'Cancelled' },
];

export function RideHistoryFilters({
  activeTab,
  onSelectTab,
}: {
  activeTab: RideHistoryFilterTab;
  onSelectTab: (tab: RideHistoryFilterTab) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Filter ride history by status"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
        gap: '8px',
      }}
    >
      {HISTORY_TABS.map((opt) => {
        const active = activeTab === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelectTab(opt.id)}
            style={{
              padding: '9px 6px',
              borderRadius: '12px',
              border: 0,
              backgroundColor: active ? '#4035f5' : '#eef0ff',
              color: active ? '#ffffff' : '#5d6480',
              fontSize: '0.84375rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function RideHistoryCard({ entry }: { entry: RideHistoryEntry }) {
  const statusPillClass =
    entry.status === 'COMPLETED'
      ? commonStyles.pillGreen
      : entry.status === 'CANCELLED'
        ? commonStyles.pillRed
        : commonStyles.pillAmber;

  const statusLabel =
    entry.status === 'COMPLETED'
      ? 'Completed'
      : entry.status === 'CANCELLED'
        ? 'Cancelled'
        : 'Pending';

  return (
    <Link
      href={entry.destinationHref}
      className={commonStyles.card}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
        {/* Date Pill */}
        <div
          style={{
            width: '54px',
            minHeight: '64px',
            borderRadius: '12px',
            backgroundColor: '#f2f3ff',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <strong style={{ fontSize: '1.125rem', fontWeight: 800, color: '#11152f', lineHeight: 1.1 }}>
            {entry.dayNumber}
          </strong>
          <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#777b9b' }}>
            {entry.monthLabel}
          </span>
        </div>

        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontWeight: 800, fontSize: '0.95rem', color: '#11152f' }}>
            {entry.sourceName} → {entry.destinationName}
          </p>
          <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#777b9b' }}>
            {entry.departureTimeLabel} – {entry.arrivalTimeLabel} • {entry.durationMin} min
          </p>
          <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Image
              src={entry.vehicleImage}
              alt={entry.vehicleRegistration}
              width={48}
              height={28}
              style={{ borderRadius: '6px', objectFit: 'cover' }}
            />
            <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#5d6480' }}>
              {entry.vehicleRegistration}
            </span>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px', flexShrink: 0 }}>
        <ChevronRight size={16} color="#777b9b" aria-hidden="true" />
        <strong style={{ fontSize: '1.05rem', fontWeight: 800, color: '#11152f' }}>
          {formatCurrencyInr(entry.fareInr)}
        </strong>
        <span className={statusPillClass}>{statusLabel}</span>
      </div>
    </Link>
  );
}

