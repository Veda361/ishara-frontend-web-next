'use client';

import { useState } from 'react';
import { LocateFixed } from 'lucide-react';
import styles from './RouteMapPreview.module.css';

export interface RouteMapPreviewProps {
  pickupLabel: string;
  dropLabel: string;
  regionLabel?: string;
  vehicleProgress?: 'MIDWAY' | 'APPROACHING_PICKUP';
}

/**
 * Isolated mock route map preview component.
 * Structured behind clean props so Google Maps / Mapbox SDKs can replace it later.
 */
export function RouteMapPreview({
  pickupLabel,
  dropLabel,
  regionLabel = 'Jhansi',
  vehicleProgress = 'MIDWAY',
}: RouteMapPreviewProps) {
  const [centeredNotice, setCenteredNotice] = useState(false);

  const handleRecenter = () => {
    setCenteredNotice(true);
    window.setTimeout(() => setCenteredNotice(false), 1600);
  };

  // Simulated vehicle marker position on the illustrative SVG route
  const vehicleTransform =
    vehicleProgress === 'APPROACHING_PICKUP'
      ? 'translate(145 210) rotate(-18)'
      : 'translate(310 132) rotate(-38)';

  return (
    <section className={styles.mapFrame} aria-label="Illustrative route preview">
      <svg
        viewBox="0 0 560 280"
        className={styles.svgMap}
        role="img"
        aria-label={`Illustrative route preview from ${pickupLabel} to ${dropLabel}`}
      >
        {/* Base light map terrain */}
        <rect width="560" height="280" fill="#eef2f6" />

        {/* Subtle city block patches */}
        <rect x="20" y="18" width="110" height="72" rx="8" fill="#e5ebf2" />
        <rect x="152" y="24" width="120" height="82" rx="8" fill="#e7edf4" />
        <rect x="292" y="16" width="115" height="65" rx="8" fill="#e5ebf2" />
        <rect x="35" y="114" width="130" height="90" rx="8" fill="#e6ecf3" />
        <rect x="210" y="160" width="140" height="95" rx="8" fill="#e7edf4" />

        {/* Green campus park accent */}
        <path
          d="M 110 10 C 130 35, 165 55, 155 95 C 145 120, 95 110, 88 70 Z"
          fill="#d9f0dc"
          opacity="0.7"
        />
        <path
          d="M 410 165 C 455 150, 515 170, 535 235 L 430 270 Z"
          fill="#d9f0dc"
          opacity="0.65"
        />

        {/* Pale blue river bend */}
        <path
          d="M 330 -10 C 370 50, 395 95, 445 120 C 495 145, 520 205, 495 290"
          fill="none"
          stroke="#cbe4fb"
          strokeWidth="22"
          strokeLinecap="round"
        />

        {/* Illustrative street grid lines */}
        <g stroke="#ffffff" strokeWidth="6" strokeLinecap="round">
          <line x1="0" y1="75" x2="560" y2="95" />
          <line x1="0" y1="185" x2="560" y2="160" />
          <line x1="90" y1="0" x2="120" y2="280" />
          <line x1="255" y1="0" x2="225" y2="280" />
          <line x1="415" y1="0" x2="395" y2="280" />
        </g>

        {/* Secondary fine streets */}
        <g stroke="#ffffff" strokeWidth="3" opacity="0.85">
          <line x1="25" y1="130" x2="340" y2="122" />
          <line x1="175" y1="15" x2="165" y2="265" />
          <line x1="335" y1="20" x2="315" y2="260" />
        </g>

        {/* City / Region label */}
        <text
          x="212"
          y="108"
          fill="#7c879e"
          fontSize="19"
          fontWeight="600"
          fontFamily="sans-serif"
        >
          {regionLabel}
        </text>

        {/* Route polyline */}
        <path
          d="M 88 228 L 245 228 L 278 182 L 342 112 L 420 116 L 478 52"
          fill="none"
          stroke="#0b46f6"
          strokeWidth="10"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Intermediate route waypoints */}
        <circle cx="278" cy="182" r="7" fill="#ffffff" stroke="#0b46f6" strokeWidth="3.5" />
        <circle cx="412" cy="115" r="7" fill="#ffffff" stroke="#0b46f6" strokeWidth="3.5" />

        {/* Simulated vehicle shuttle marker */}
        <g transform={vehicleTransform}>
          <rect
            x="-18"
            y="-9"
            width="36"
            height="18"
            rx="7"
            fill="#0b122b"
            stroke="#ffffff"
            strokeWidth="2.5"
          />
          <rect x="-10" y="-6" width="16" height="12" rx="3" fill="#38bdf8" />
        </g>

        {/* Pickup point marker (Green) */}
        <circle cx="88" cy="228" r="8" fill="#ffffff" stroke="#0b46f6" strokeWidth="3" />
        <path
          d="M 88 182 C 78 182 71 190 71 199 C 71 212 88 224 88 224 C 88 224 105 212 105 199 C 105 190 98 182 88 182 Z"
          fill="#16a34a"
        />
        <circle cx="88" cy="199" r="5" fill="#ffffff" />

        {/* Drop point marker (Red pin + Blue node) */}
        <circle cx="478" cy="52" r="7" fill="#0b46f6" stroke="#ffffff" strokeWidth="2.5" />
        <path
          d="M 478 10 C 468 10 461 18 461 27 C 461 40 478 51 478 51 C 478 51 495 40 495 27 C 495 18 488 10 478 10 Z"
          fill="#ef4444"
        />
        <circle cx="478" cy="27" r="5" fill="#ffffff" />
      </svg>

      {/* Floating Pickup & Drop Labels */}
      <div className={styles.pickupTag}>{pickupLabel}</div>
      <div className={styles.dropTag}>{dropLabel}</div>

      <span className={styles.previewBadge}>
        Illustrative Route Preview (Demo)
      </span>

      <button
        type="button"
        onClick={handleRecenter}
        className={styles.recenterBtn}
        aria-label="Recenter route preview"
        title="Recenter preview"
      >
        <LocateFixed size={18} aria-hidden="true" />
      </button>

      {centeredNotice ? (
        <span className={styles.recenterToast} role="status">
          Preview centered
        </span>
      ) : null}
    </section>
  );
}

