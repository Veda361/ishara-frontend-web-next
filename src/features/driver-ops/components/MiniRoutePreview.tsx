'use client';

interface MiniRoutePreviewProps {
  distanceKm: number;
  pickupLabel: string;
  dropLabel: string;
}

export function MiniRoutePreview({
  distanceKm,
  pickupLabel,
  dropLabel,
}: MiniRoutePreviewProps) {
  return (
    <div
      style={{
        position: 'relative',
        borderRadius: '14px',
        overflow: 'hidden',
        border: '1px solid #dce6f5',
        background: '#eff4fb',
        minHeight: '104px',
      }}
      aria-label={`Demo route preview from ${pickupLabel} to ${dropLabel}, ${distanceKm} km`}
    >
      <svg
        viewBox="0 0 220 112"
        width="100%"
        height="100%"
        style={{ display: 'block', minHeight: '104px' }}
        aria-hidden="true"
      >
        <rect width="220" height="112" fill="#eef3f8" />
        {/* Light roads grid */}
        <path
          d="M0 30 L220 18 M0 68 L220 58 M0 96 L220 88 M45 0 L32 112 M115 0 L102 112 M176 0 L190 112"
          stroke="#ffffff"
          strokeWidth="5"
        />
        <path
          d="M180 0 Q196 48 164 112"
          fill="none"
          stroke="#d2ebfa"
          strokeWidth="12"
          strokeLinecap="round"
        />
        {/* Route polyline */}
        <path
          d="M36 68 L74 82 L112 58 L142 74 L178 44"
          fill="none"
          stroke="#0b66f5"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Intermediate points */}
        <circle cx="74" cy="82" r="4" fill="#ffffff" stroke="#0b66f5" strokeWidth="2.5" />
        <circle cx="142" cy="74" r="4" fill="#ffffff" stroke="#0b66f5" strokeWidth="2.5" />
        {/* Green pickup pin */}
        <circle cx="36" cy="54" r="9" fill="#0d9b54" />
        <circle cx="36" cy="54" r="3.5" fill="#ffffff" />
        {/* Red drop pin */}
        <circle cx="178" cy="34" r="9" fill="#ef4444" />
        <circle cx="178" cy="34" r="3.5" fill="#ffffff" />
      </svg>
      <span
        style={{
          position: 'absolute',
          top: '8px',
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: '#ffffff',
          color: 'var(--color-ink-primary)',
          border: '1px solid #dbe4f3',
          borderRadius: '999px',
          padding: '2px 10px',
          fontSize: '0.75rem',
          fontWeight: 700,
          boxShadow: '0 2px 6px rgba(15, 29, 74, 0.08)',
          whiteSpace: 'nowrap',
        }}
      >
        {distanceKm} km
      </span>
    </div>
  );
}

