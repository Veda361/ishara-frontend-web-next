'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  Bus,
  Camera,
  ChevronRight,
  Clock,
  Crown,
  Feather,
  type LucideIcon,
} from 'lucide-react';
import commonStyles from './PassengerCommon.module.css';

interface ProfileHeaderProps {
  name: string;
  phone: string;
  email?: string;
  avatarUrl: string;
  onEditPhoto: () => void;
}

export function ProfileHeader({
  name,
  phone,
  email,
  avatarUrl,
  onEditPhoto,
}: ProfileHeaderProps) {
  return (
    <section
      className={commonStyles.card}
      style={{
        position: 'relative',
        overflow: 'hidden',
        padding: '20px',
        background:
          'linear-gradient(125deg, #f3f6ff 0%, #eef4ff 62%, #e4eeff 100%)',
      }}
    >
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: '82px', height: '82px', flexShrink: 0 }}>
            <Image
              src={avatarUrl}
              alt={`${name} profile avatar`}
              width={82}
              height={82}
              style={{
                borderRadius: '999px',
                objectFit: 'cover',
                border: '3px solid #ffffff',
                boxShadow: '0 6px 16px rgba(17,21,47,0.12)',
              }}
            />
            <button
              type="button"
              onClick={onEditPhoto}
              aria-label="Change profile photo"
              style={{
                position: 'absolute',
                right: 0,
                bottom: 0,
                width: '28px',
                height: '28px',
                borderRadius: '999px',
                border: '2px solid #ffffff',
                backgroundColor: '#4035f5',
                color: '#ffffff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <Camera size={13} aria-hidden="true" />
            </button>
          </div>

          <div>
            <h2
              style={{
                margin: 0,
                fontSize: '1.375rem',
                fontWeight: 800,
                color: '#11152f',
              }}
            >
              {name}
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: '0.875rem', color: '#5d6480', fontWeight: 600 }}>
              {phone}
            </p>
            {email ? (
              <p style={{ margin: '1px 0 0', fontSize: '0.84375rem', color: '#777b9b' }}>
                {email}
              </p>
            ) : null}
            <span
              style={{
                marginTop: '7px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '4px 11px',
                borderRadius: '999px',
                backgroundColor: '#fef3c7',
                color: '#92400e',
                fontSize: '0.75rem',
                fontWeight: 800,
              }}
            >
              <Crown size={12} color="#d97706" aria-hidden="true" />
              <span>Student</span>
            </span>
          </div>
        </div>

        <div
          style={{
            position: 'relative',
            width: '170px',
            height: '100px',
            borderRadius: '14px',
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.8)',
            flexShrink: 0,
          }}
        >
          <Image
            src="/images/passenger/bus-at-stop.png"
            alt="ISHAARA Campus Shuttle"
            fill
            sizes="180px"
            style={{ objectFit: 'cover' }}
          />
        </div>
      </div>
    </section>
  );
}

interface ProfileStatsProps {
  totalRides: number;
  travelTimeLabel: string;
  distanceKmLabel: string;
}

export function ProfileStats({
  totalRides,
  travelTimeLabel,
  distanceKmLabel,
}: ProfileStatsProps) {
  const items = [
    {
      label: 'Total Rides',
      value: String(totalRides),
      icon: Bus,
      bg: '#eef0ff',
      fg: '#4035f5',
    },
    {
      label: 'Total Travel Time',
      value: travelTimeLabel,
      icon: Clock,
      bg: '#e7f8ef',
      fg: '#16a765',
    },
    {
      label: 'Distance Travelled',
      value: distanceKmLabel,
      icon: Feather,
      bg: '#f3e8ff',
      fg: '#7c3aed',
    },
  ];

  return (
    <section
      className={commonStyles.card}
      aria-label="Student commute statistics"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
        gap: '10px',
        textAlign: 'center',
      }}
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '999px',
                backgroundColor: item.bg,
                color: item.fg,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              aria-hidden="true"
            >
              <Icon size={18} />
            </span>
            <strong style={{ fontSize: '1.125rem', fontWeight: 800, color: '#11152f' }}>
              {item.value}
            </strong>
            <span style={{ fontSize: '0.75rem', color: '#777b9b' }}>
              {item.label}
            </span>
          </div>
        );
      })}
    </section>
  );
}

interface ProfileMenuItemProps {
  href: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  badgeCount?: number;
}

export function ProfileMenuItem({
  href,
  title,
  subtitle,
  icon: Icon,
  badgeCount = 0,
}: ProfileMenuItemProps) {
  return (
    <Link
      href={href}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '14px 16px',
        borderBottom: '1px solid #f0f2fb',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
        <span
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '999px',
            backgroundColor: '#f2f3ff',
            color: '#11152f',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
          aria-hidden="true"
        >
          <Icon size={18} />
        </span>
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontWeight: 800, fontSize: '0.9375rem', color: '#11152f' }}>
            {title}
          </p>
          <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#777b9b' }}>
            {subtitle}
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
        {badgeCount > 0 ? (
          <span
            style={{
              minWidth: '22px',
              height: '22px',
              padding: '0 6px',
              borderRadius: '999px',
              backgroundColor: '#4035f5',
              color: '#ffffff',
              fontSize: '0.75rem',
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {badgeCount}
          </span>
        ) : null}
        <ChevronRight size={17} color="#777b9b" aria-hidden="true" />
      </div>
    </Link>
  );
}

