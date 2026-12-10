'use client';

import { Building2, Check, UserCheck } from 'lucide-react';
import type { DriverType } from '@/features/driver-onboarding/types';
import { cn } from '@/lib/utils';
import styles from './DriverTypeSelector.module.css';

interface DriverTypeCardMeta {
  type: DriverType;
  title: string;
  description: string;
  icon: typeof UserCheck;
  highlights: readonly string[];
  ctaLabel: string;
}

const DRIVER_TYPE_CARDS: readonly DriverTypeCardMeta[] = [
  {
    type: 'INDIVIDUAL',
    title: 'Individual Driver',
    description:
      'I want to operate independently without joining a transport agency.',
    icon: UserCheck,
    highlights: [
      'Independent operations',
      'Personal vehicle information',
      'Independent trip management',
      'Personal earnings',
    ],
    ctaLabel: 'Continue as Individual',
  },
  {
    type: 'AGENCY',
    title: 'Agency Driver',
    description:
      'I work with or want to join a registered transport agency.',
    icon: Building2,
    highlights: [
      'Agency membership',
      'Assigned vehicle',
      'Agency routes',
      'Agency trip assignments',
    ],
    ctaLabel: 'Continue with Agency',
  },
];

export interface DriverTypeSelectorProps {
  value: DriverType | null;
  onSelect: (nextType: DriverType) => void;
  disabled?: boolean;
}

export function DriverTypeSelector({
  value,
  onSelect,
  disabled = false,
}: DriverTypeSelectorProps) {
  return (
    <div
      className={styles.grid}
      role="radiogroup"
      aria-label="Driver operating category"
    >
      {DRIVER_TYPE_CARDS.map((card) => {
        const Icon = card.icon;
        const selected = value === card.type;

        return (
          <button
            key={card.type}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onSelect(card.type)}
            className={cn(styles.card, selected && styles.selected)}
          >
            <div className={styles.cardTop}>
              <span
                className={cn(styles.iconWrap, selected && styles.iconWrapSelected)}
                aria-hidden="true"
              >
                <Icon size={22} />
              </span>

              <span
                className={cn(styles.radioOuter, selected && styles.radioOuterSelected)}
                aria-hidden="true"
              >
                {selected ? <span className={styles.radioDot} /> : null}
              </span>
            </div>

            <div className={styles.headerBlock}>
              <h2 className={styles.title}>{card.title}</h2>
              <p className={styles.description}>{card.description}</p>
            </div>

            <ul className={styles.highlights}>
              {card.highlights.map((item) => (
                <li key={item} className={styles.highlightItem}>
                  <Check size={14} className={styles.checkIcon} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <span className={cn(styles.ctaPill, selected && styles.ctaPillSelected)}>
              {card.ctaLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
}

