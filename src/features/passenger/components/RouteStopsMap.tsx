'use client';

import { useState } from 'react';
import { Bus, LocateFixed } from 'lucide-react';
import type { RideStopSchedule } from '../types';

interface RouteStopsMapProps {
  stops: readonly RideStopSchedule[];
  hasLiveTracking: boolean;
  compact?: boolean;
  onSelectStop?: (stopId: string) => void;
}

export function RouteStopsMap({
  stops,
  hasLiveTracking,
  compact = false,
  onSelectStop,
}: RouteStopsMapProps) {
  const [centeredNote, setCenteredNote] = useState<string | null>(null);

  const firstStop = stops[0];
  const lastStop = stops[stops.length - 1];

  const handleRecenter = () => {
    setCenteredNote(
      hasLiveTracking
        ? 'Map centered on current shuttle preview position (Demo map layer).'
        : 'Map centered on campus route corridor (Live GPS unavailable).',
    );
  };

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: '18px',
        overflow: 'hidden',
        border: '1px solid #dce1f5',
        backgroundColor: '#eff3fb',
      }}
      aria-label="Campus route stops map preview"
    >
      <svg
        viewBox={compact ? '0 0 420 140' : '0 0 440 270'}
        width="100%"
        height="100%"
        style={{
          display: 'block',
          minHeight: compact ? '130px' : '250px',
          maxHeight: compact ? '170px' : '340px',
        }}
        role="img"
        aria-label={`Route preview from ${firstStop?.stopName ?? 'Pickup'} to ${lastStop?.stopName ?? 'Drop'}`}
      >
        <rect
          width={compact ? 420 : 440}
          height={compact ? 140 : 270}
          fill="#edf3ef"
        />
        {/* Light roads & park patches */}
        <path
          d={
            compact
              ? 'M0 40 L420 26 M0 105 L420 88 M72 0 L54 140 M210 0 L195 140 M340 0 L355 140'
              : 'M0 55 L440 36 M0 135 L440 112 M0 210 L440 195 M88 0 L62 270 M210 0 L188 270 M335 0 L360 270'
          }
          stroke="#ffffff"
          strokeWidth="6"
        />
        <rect
          x={compact ? 290 : 320}
          y={compact ? 14 : 40}
          width="68"
          height="36"
          rx="8"
          fill="#d6ecd8"
        />

        {compact ? (
          <>
            <path
              d="M68 96 L142 108 L224 72 L292 84 L352 46"
              fill="none"
              stroke="#4035f5"
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="68" cy="96" r="8" fill="#4035f5" stroke="#fff" strokeWidth="3" />
            <circle cx="352" cy="46" r="8" fill="#ef3548" stroke="#fff" strokeWidth="3" />
            {hasLiveTracking ? (
              <circle cx="195" cy="84" r="10" fill="#11152f" stroke="#ffffff" strokeWidth="2.5" />
            ) : null}
          </>
        ) : (
          <>
            <path
              d="M118 46 L168 122 L212 162 L254 220"
              fill="none"
              stroke="url(#routeGrad)"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            <defs>
              <linearGradient id="routeGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#4035f5" />
                <stop offset="65%" stopColor="#3b82f6" />
                <stop offset="100%" stopColor="#ef3548" />
              </linearGradient>
            </defs>

            {stops.map((stop, idx) => {
              const total = Math.max(1, stops.length - 1);
              const t = idx / total;
              const cx = 118 + t * (254 - 118);
              const cy = 46 + t * (220 - 46);
              const isFirst = idx === 0;
              const isLast = idx === stops.length - 1;
              const pinFill = isFirst
                ? '#4035f5'
                : isLast
                  ? '#ef3548'
                  : '#2563eb';
              return (
                <g
                  key={stop.stopId}
                  onClick={() => onSelectStop?.(stop.stopId)}
                  style={{ cursor: onSelectStop ? 'pointer' : 'default' }}
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isFirst || isLast ? 9 : 7}
                    fill={pinFill}
                    stroke="#ffffff"
                    strokeWidth="2.5"
                  />
                  <rect
                    x={cx + 14}
                    y={cy - 18}
                    width="136"
                    height="34"
                    rx="9"
                    fill="#ffffff"
                    stroke="#e2e5f3"
                  />
                  <text
                    x={cx + 22}
                    y={cy - 3}
                    fontSize="10.5"
                    fontWeight="700"
                    fill="#11152f"
                  >
                    {stop.stopName}
                  </text>
                  <text
                    x={cx + 22}
                    y={cy + 10}
                    fontSize="9"
                    fontWeight="600"
                    fill="#777b9b"
                  >
                    {stop.arrivalTimeLabel} · {stop.offsetLabel}
                  </text>
                </g>
              );
            })}

            {hasLiveTracking ? (
              <g transform="translate(148, 86)">
                <circle r="15" fill="rgba(64,53,245,0.18)" />
                <circle r="10" fill="#0b46f6" stroke="#ffffff" strokeWidth="2.5" />
              </g>
            ) : null}
          </>
        )}
      </svg>

      {compact ? (
        <div
          style={{
            position: 'absolute',
            inset: '10px',
            pointerEvents: 'none',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
          }}
        >
          <span
            style={{
              backgroundColor: '#ffffff',
              padding: '4px 10px',
              borderRadius: '10px',
              fontSize: '0.72rem',
              fontWeight: 700,
              color: '#11152f',
              boxShadow: '0 2px 8px rgba(17,21,47,0.1)',
            }}
          >
            {firstStop?.stopName} · {firstStop?.arrivalTimeLabel}
          </span>
          <span
            style={{
              backgroundColor: '#ffffff',
              padding: '4px 10px',
              borderRadius: '10px',
              fontSize: '0.72rem',
              fontWeight: 700,
              color: '#11152f',
              boxShadow: '0 2px 8px rgba(17,21,47,0.1)',
            }}
          >
            {lastStop?.stopName} · {lastStop?.arrivalTimeLabel}
          </span>
        </div>
      ) : null}

      <div
        style={{
          position: 'absolute',
          right: '12px',
          bottom: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        {hasLiveTracking ? (
          <span
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #dce1f5',
              borderRadius: '999px',
              padding: '5px 10px',
              fontSize: '0.75rem',
              fontWeight: 700,
              color: '#4035f5',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              boxShadow: '0 4px 12px rgba(17,21,47,0.1)',
            }}
          >
            <Bus size={13} aria-hidden="true" />
            Live Tracking Preview
          </span>
        ) : null}

        <button
          type="button"
          onClick={handleRecenter}
          aria-label="Center map on campus route"
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '999px',
            border: '1px solid #dce1f5',
            backgroundColor: '#ffffff',
            color: '#11152f',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(17,21,47,0.12)',
            cursor: 'pointer',
          }}
        >
          <LocateFixed size={16} aria-hidden="true" />
        </button>
      </div>

      {centeredNote ? (
        <div
          role="status"
          style={{
            padding: '6px 12px',
            backgroundColor: '#eef0ff',
            color: '#3025d9',
            fontSize: '0.75rem',
            fontWeight: 600,
          }}
        >
          {centeredNote}
        </div>
      ) : null}
    </div>
  );
}

