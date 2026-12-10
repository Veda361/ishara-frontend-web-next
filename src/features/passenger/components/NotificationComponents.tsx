'use client';

import {
  AlertTriangle,
  Bus,
  ChevronRight,
  CreditCard,
  Megaphone,
  Settings,
  Star,
  XCircle,
} from 'lucide-react';
import type {
  PassengerNotification,
  PassengerNotificationCategory,
} from '../types';

const TAB_OPTIONS: readonly {
  id: PassengerNotificationCategory;
  label: string;
}[] = [
  { id: 'ALL', label: 'All' },
  { id: 'RIDE_UPDATES', label: 'Ride Updates' },
  { id: 'ACCOUNT', label: 'Account' },
  { id: 'SYSTEM', label: 'System' },
];

export function NotificationTabs({
  activeTab,
  onSelectTab,
}: {
  activeTab: PassengerNotificationCategory;
  onSelectTab: (tab: PassengerNotificationCategory) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Filter notifications"
      style={{
        display: 'flex',
        gap: '8px',
        overflowX: 'auto',
        paddingBottom: '4px',
      }}
    >
      {TAB_OPTIONS.map((opt) => {
        const active = activeTab === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelectTab(opt.id)}
            style={{
              padding: '9px 16px',
              borderRadius: '12px',
              border: 0,
              backgroundColor: active ? '#4035f5' : '#eef0ff',
              color: active ? '#ffffff' : '#5d6480',
              fontSize: '0.84375rem',
              fontWeight: 700,
              whiteSpace: 'nowrap',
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

const TONE_MAP: Record<PassengerNotification['tone'], { bg: string; fg: string }> = {
  blue: { bg: '#e8f1ff', fg: '#0b46f6' },
  green: { bg: '#e7f8ef', fg: '#16a765' },
  red: { bg: '#fef2f2', fg: '#ef3548' },
  violet: { bg: '#eef0ff', fg: '#4035f5' },
  amber: { bg: '#fff5e5', fg: '#d97706' },
  neutral: { bg: '#f1f3fa', fg: '#11152f' },
};

function renderIcon(key: PassengerNotification['iconKey']) {
  switch (key) {
    case 'bus':
      return <Bus size={18} aria-hidden="true" />;
    case 'alert':
      return <AlertTriangle size={18} aria-hidden="true" />;
    case 'megaphone':
      return <Megaphone size={18} aria-hidden="true" />;
    case 'star':
      return <Star size={18} aria-hidden="true" />;
    case 'settings':
      return <Settings size={18} aria-hidden="true" />;
    case 'card':
      return <CreditCard size={18} aria-hidden="true" />;
    case 'failed':
      return <XCircle size={18} aria-hidden="true" />;
  }
}

export function NotificationCard({
  item,
  onOpen,
}: {
  item: PassengerNotification;
  onOpen: (item: PassengerNotification) => void;
}) {
  const colors = TONE_MAP[item.tone];
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      style={{
        width: '100%',
        textAlign: 'left',
        border: item.read ? '1px solid #e6e8f6' : '1px solid #c7ccf8',
        borderRadius: '18px',
        backgroundColor: item.read ? '#ffffff' : '#f8f9ff',
        padding: '14px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        boxShadow: '0 4px 12px rgba(17, 21, 47, 0.04)',
        cursor: 'pointer',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', minWidth: 0 }}>
        <span
          style={{
            width: '42px',
            height: '42px',
            borderRadius: '999px',
            backgroundColor: colors.bg,
            color: colors.fg,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {renderIcon(item.iconKey)}
        </span>
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontWeight: 800, fontSize: '0.9375rem', color: '#11152f' }}>
            {item.title}
          </p>
          <p style={{ margin: '3px 0 0', fontSize: '0.8125rem', color: '#777b9b', lineHeight: 1.4 }}>
            {item.description}
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '0.75rem', color: '#777b9b', fontWeight: 600 }}>
            {item.timeLabel}
          </span>
          {!item.read ? (
            <span
              aria-label="Unread"
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '999px',
                backgroundColor: '#4035f5',
              }}
            />
          ) : null}
        </div>
        <ChevronRight size={16} color="#777b9b" aria-hidden="true" />
      </div>
    </button>
  );
}

