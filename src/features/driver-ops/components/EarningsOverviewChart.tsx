'use client';

import { useState } from 'react';
import type {
  EarningsBarPoint,
  EarningsChartGranularity,
} from '../types';
import { formatInr } from '../services/driverOpsService';

interface EarningsOverviewChartProps {
  granularity: EarningsChartGranularity;
  onGranularityChange: (g: EarningsChartGranularity) => void;
  points: readonly EarningsBarPoint[];
}

export function EarningsOverviewChart({
  granularity,
  onGranularityChange,
  points,
}: EarningsOverviewChartProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const maxAmount = Math.max(
    1,
    ...points.map((point) => point.amountInr),
  );
  // Nice rounded ceiling (nearest 200 or 500 step)
  const stepUnit = maxAmount > 1000 ? 500 : 200;
  const ceiling = Math.ceil(maxAmount / stepUnit) * stepUnit;
  const ticks = [ceiling, Math.round(ceiling * 0.66), Math.round(ceiling * 0.33), 0];

  const activePoint =
    points.find((p) => p.id === selectedId) ?? points[Math.floor(points.length / 2)] ?? points[0];

  return (
    <section
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid var(--color-border-default)',
        borderRadius: '20px',
        padding: '20px',
        boxShadow: 'var(--shadow-sm)',
      }}
      aria-labelledby="earnings-overview-heading"
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          marginBottom: '16px',
        }}
      >
        <div>
          <h2
            id="earnings-overview-heading"
            style={{
              margin: 0,
              fontSize: '1.0625rem',
              fontWeight: 800,
              color: 'var(--color-ink-primary)',
            }}
          >
            Earnings Overview
          </h2>
          {activePoint ? (
            <p
              style={{
                margin: '4px 0 0',
                fontSize: '0.8125rem',
                color: 'var(--color-ink-muted)',
              }}
            >
              Selected: <strong>{activePoint.label} ({activePoint.subLabel})</strong> —{' '}
              <strong>{formatInr(activePoint.amountInr)}</strong> across{' '}
              {activePoint.ridesCount} rides (Demo)
            </p>
          ) : null}
        </div>

        <div
          role="tablist"
          aria-label="Chart granularity"
          style={{
            display: 'inline-flex',
            backgroundColor: '#f1f5fb',
            padding: '4px',
            borderRadius: '12px',
            gap: '4px',
          }}
        >
          {(['DAY', 'WEEK', 'MONTH'] as const).map((mode) => {
            const active = granularity === mode;
            const label =
              mode === 'DAY' ? 'Day' : mode === 'WEEK' ? 'Week' : 'Month';
            return (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  onGranularityChange(mode);
                  setSelectedId(null);
                }}
                style={{
                  border: 0,
                  borderRadius: '9px',
                  padding: '6px 14px',
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  backgroundColor: active ? '#1b6ef3' : 'transparent',
                  color: active ? '#ffffff' : 'var(--color-ink-secondary)',
                  transition: 'background-color 140ms ease, color 140ms ease',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Responsive Interactive Bar Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '48px minmax(0, 1fr)',
          gap: '10px',
          alignItems: 'stretch',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            height: '188px',
            paddingBottom: '26px',
            fontSize: '0.75rem',
            fontWeight: 600,
            color: 'var(--color-ink-muted)',
            textAlign: 'right',
          }}
          aria-hidden="true"
        >
          {ticks.map((tick) => (
            <span key={tick}>{formatInr(tick)}</span>
          ))}
        </div>

        <div
          style={{
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))`,
            gap: '8px',
            alignItems: 'end',
            height: '188px',
            paddingBottom: '4px',
            backgroundImage:
              'linear-gradient(to bottom, #edf2fb 1px, transparent 1px)',
            backgroundSize: '100% 42px',
          }}
        >
          {points.map((point) => {
            const heightPct = Math.max(
              14,
              Math.round((point.amountInr / ceiling) * 100),
            );
            const isSelected = activePoint?.id === point.id;
            return (
              <button
                key={point.id}
                type="button"
                onClick={() => setSelectedId(point.id)}
                onMouseEnter={() => setSelectedId(point.id)}
                aria-label={`${point.label} ${point.subLabel}: ${formatInr(point.amountInr)}, ${point.ridesCount} rides`}
                style={{
                  border: 0,
                  background: 'transparent',
                  padding: 0,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  height: '100%',
                  gap: '6px',
                }}
              >
                <span
                  style={{
                    fontSize: '0.72rem',
                    fontWeight: 800,
                    color: isSelected
                      ? '#0b46f6'
                      : 'var(--color-ink-primary)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formatInr(point.amountInr)}
                </span>
                <div
                  style={{
                    width: '100%',
                    maxWidth: '40px',
                    height: '112px',
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                  }}
                >
                  <span
                    style={{
                      display: 'block',
                      width: '100%',
                      height: `${heightPct}%`,
                      borderRadius: '8px 8px 4px 4px',
                      background: isSelected
                        ? 'linear-gradient(180deg, #0b46f6 0%, #3b82f6 100%)'
                        : 'linear-gradient(180deg, #2575fc 0%, #60a5fa 100%)',
                      boxShadow: isSelected
                        ? '0 6px 14px rgba(11, 70, 246, 0.28)'
                        : 'none',
                      transition: 'height 220ms ease, box-shadow 150ms ease',
                    }}
                  />
                </div>
                <span
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    lineHeight: 1.15,
                    fontSize: '0.72rem',
                    color: isSelected
                      ? '#0b46f6'
                      : 'var(--color-ink-muted)',
                    fontWeight: isSelected ? 800 : 600,
                  }}
                >
                  <span>{point.label}</span>
                  <span style={{ fontSize: '0.68rem', fontWeight: 500 }}>
                    {point.subLabel}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

