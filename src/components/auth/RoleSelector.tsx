'use client';

import { BusFront, GraduationCap } from 'lucide-react';
import type { AccountRole } from '@/types/auth';
import { cn } from '@/lib/utils';
import styles from './RoleSelector.module.css';

interface RoleOption {
  role: AccountRole;
  title: string;
  subtitle: string;
  icon: typeof GraduationCap;
}

const ROLE_OPTIONS: readonly RoleOption[] = [
  {
    role: 'PASSENGER',
    title: 'Student / Passenger',
    subtitle: 'Find and book rides',
    icon: GraduationCap,
  },
  {
    role: 'DRIVER_CONDUCTOR',
    title: 'Driver / Conductor',
    subtitle: 'Operate and manage rides',
    icon: BusFront,
  },
];

export interface RoleSelectorProps {
  value: AccountRole;
  onChange: (nextRole: AccountRole) => void;
  disabled?: boolean;
  label?: string;
}

export function RoleSelector({
  value,
  onChange,
  disabled = false,
  label = 'I am a',
}: RoleSelectorProps) {
  return (
    <fieldset className={styles.fieldset} disabled={disabled}>
      <legend className={styles.legend}>{label}</legend>

      <div className={styles.grid} role="radiogroup" aria-label={label}>
        {ROLE_OPTIONS.map((option) => {
          const Icon = option.icon;
          const selected = value === option.role;
          return (
            <button
              key={option.role}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onChange(option.role)}
              className={cn(styles.option, selected && styles.selected)}
            >
              <span
                className={cn(styles.iconWrap, selected && styles.iconWrapSelected)}
                aria-hidden="true"
              >
                <Icon size={18} />
              </span>

              <span className={styles.textGroup}>
                <span className={styles.title}>{option.title}</span>
                <span className={styles.subtitle}>{option.subtitle}</span>
              </span>

              <span
                className={cn(styles.radio, selected && styles.radioSelected)}
                aria-hidden="true"
              >
                {selected ? <span className={styles.radioDot} /> : null}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

