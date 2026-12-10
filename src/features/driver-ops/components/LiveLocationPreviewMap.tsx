'use client';

interface LiveLocationPreviewMapProps {
  locationLabel: string;
}

export function LiveLocationPreviewMap({
  locationLabel,
}: LiveLocationPreviewMapProps) {
  return (
    <div
      style={{
        position: 'relative',
        borderRadius: '14px',
        overflow: 'hidden',
        border: '1px solid #e2e8f4',
        backgroundColor: '#eef3f8',
        minHeight: '92px',
      }}
      aria-label={`Location preview map for ${locationLabel}`}
    >
      <svg
        viewBox="0 0 220 100"
        width="100%"
        height="100%"
        style={{ display: 'block', minHeight: '92px' }}
        aria-hidden="true"
      >
        <rect width="220" height="100" fill="#ecf2ec" />
        <path
          d="M0 24 L220 40 M0 74 L220 56 M48 0 L70 100 M140 0 L122 100 M188 0 L170 100"
          stroke="#ffffff"
          strokeWidth="6"
        />
        <rect x="16" y="14" width="38" height="26" rx="5" fill="#d9eed8" />
        <rect x="150" y="60" width="44" height="28" rx="5" fill="#dce7f7" />
        {/* Pulsing SOS emergency marker */}
        <circle cx="110" cy="50" r="28" fill="rgba(239, 68, 68, 0.14)" />
        <circle cx="110" cy="50" r="17" fill="rgba(239, 68, 68, 0.25)" />
        <circle cx="110" cy="50" r="9" fill="#ef4444" stroke="#ffffff" strokeWidth="3" />
      </svg>
    </div>
  );
}

