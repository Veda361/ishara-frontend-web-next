'use client';

import { useState } from 'react';
import { Bus, ChevronRight, Clock, MapPin, Repeat } from 'lucide-react';
import type { VoiceSuggestionItem } from '@/features/trips/types';
import styles from './VoiceSuggestionCard.module.css';

export interface VoiceSuggestionCardProps {
  suggestions: readonly VoiceSuggestionItem[];
  onSelect: (suggestion: VoiceSuggestionItem) => void;
  disabled?: boolean;
}

function renderIcon(kind: VoiceSuggestionItem['icon']) {
  if (kind === 'clock') return <Clock size={16} aria-hidden="true" />;
  if (kind === 'repeat') return <Repeat size={16} aria-hidden="true" />;
  if (kind === 'bus') return <Bus size={16} aria-hidden="true" />;
  return <MapPin size={16} aria-hidden="true" />;
}

export function VoiceSuggestionCard({
  suggestions,
  onSelect,
  disabled = false,
}: VoiceSuggestionCardProps) {
  const [expanded, setExpanded] = useState(false);
  const visibleItems = expanded ? suggestions : suggestions.slice(0, 3);

  return (
    <section className={styles.section} aria-label="Suggested voice commands">
      <div className={styles.headerRow}>
        <h2 className={styles.heading}>Try saying</h2>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className={styles.seeMoreBtn}
        >
          <span>{expanded ? 'Show less' : 'See more'}</span>
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>

      <div className={styles.rail}>
        {visibleItems.map((item) => (
          <button
            key={item.id}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(item)}
            className={styles.card}
          >
            <span className={styles.iconCircle} aria-hidden="true">
              {renderIcon(item.icon)}
            </span>
            <span className={styles.command}>&ldquo;{item.command}&rdquo;</span>
          </button>
        ))}
      </div>
    </section>
  );
}

