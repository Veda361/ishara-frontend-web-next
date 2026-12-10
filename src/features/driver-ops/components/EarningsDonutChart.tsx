'use client';

import type { EarningsBreakdownItem } from '../types';
import { formatInr } from '../services/driverOpsService';

interface EarningsDonutChartProps {
  totalInr: number;
  items: readonly EarningsBreakdownItem[];
}

export function EarningsDonutChart({
  totalInr,
  items,
}: EarningsDonutChartProps) {
  const size = 160;
  const strokeWidth = 28;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Compute dash offsets cleanly from percentages
  let cumulativePercent = 0;
  const segments = items.map((item) => {
    const dashLength = (item.percentage / 100) * circumference;
    const dashOffset = -((cumulativePercent / 100) * circumference);
    cumulativePercent += item.percentage;
    return {
      ...item,
      dashLength,
      dashOffset,
    };
  });

  return (
    <section
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid var(--color-border-default)',
        borderRadius: '20px',
        padding: '20px',
        boxShadow: 'var(--shadow-sm)',
      }}
      aria-labelledby="earnings-breakdown-heading"
    >
      <h2
        id="earnings-breakdown-heading"
        style={{
          margin: '0 0 16px',
          fontSize: '1.0625rem',
          fontWeight: 800,
          color: 'var(--color-ink-primary)',
        }}
      >
        Earnings Breakdown
      </h2>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '24px',
        }}
      >
        {/* SVG Donut */}
        <div
          style={{
            position: 'relative',
            width: `${size}px`,
            height: `${size}px`,
            flexShrink: 0,
            marginInline: 'auto',
          }}
        >
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            role="img"
            aria-label={`Earnings breakdown totaling ${formatInr(totalInr)}`}
          >
            <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
              {segments.map((seg) => (
                <circle
                  key={seg.id}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${seg.dashLength} ${circumference}`}
                  strokeDashoffset={seg.dashOffset}
                />
              ))}
            </g>
          </svg>
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              pointerEvents: 'none',
            }}
          >
            <span
              style={{
                fontSize: '1.125rem',
                fontWeight: 800,
                color: 'var(--color-ink-primary)',
              }}
            >
              {formatInr(totalInr)}
            </span>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--color-ink-muted)',
              }}
            >
              Total
            </span>
          </div>
        </div>

        {/* Reconciled Breakdown Legend */}
        <ul
          style={{
            listStyle: 'none',
            margin: 0,
            padding: 0,
            flex: '1 1 260px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          {items.map((item) => (
            <li
              key={item.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  minWidth: 0,
                }}
              >
                <span
                  style={{
                    width: '12px',
                    height: '12px',
                    borderRadius: '999px',
                    backgroundColor: item.color,
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                />
                <span
                  style={{
                    fontSize: '0.875rem',
                    fontWeight: 600,
                    color: 'var(--color-ink-secondary)',
                  }}
                >
                  {item.label}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  flexShrink: 0,
                }}
              >
                <span
                  style={{
                    fontSize: '0.9375rem',
                    fontWeight: 800,
                    color: 'var(--color-ink-primary)',
                  }}
                >
                  {formatInr(item.amountInr)}
                </span>
                <span
                  style={{
                    minWidth: '48px',
                    textAlign: 'center',
                    padding: '3px 9px',
                    borderRadius: '8px',
                    backgroundColor: item.pillBg,
                    color: item.pillColor,
                    fontSize: '0.75rem',
                    fontWeight: 800,
                  }}
                >
                  {item.percentage}%
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

