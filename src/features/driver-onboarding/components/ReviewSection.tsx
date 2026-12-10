'use client';

import { Pencil, type LucideIcon } from 'lucide-react';
import styles from './ReviewSection.module.css';

export interface ReviewItem {
  id: string;
  label: string;
  lines: readonly string[];
  icon: LucideIcon;
  onEdit: () => void;
  editLabel?: string;
}

export interface ReviewSectionProps {
  title?: string;
  items: readonly ReviewItem[];
}

export function ReviewSection({ title, items }: ReviewSectionProps) {
  return (
    <section className={styles.section}>
      {title ? <h2 className={styles.sectionTitle}>{title}</h2> : null}
      <div className={styles.list}>
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.id} className={styles.card}>
              <span className={styles.iconBox} aria-hidden="true">
                <Icon size={18} />
              </span>

              <div className={styles.body}>
                <span className={styles.label}>{item.label}</span>
                {item.lines.map((line, i) => (
                  <p key={i} className={i === 0 ? styles.valuePrimary : styles.valueSub}>
                    {line}
                  </p>
                ))}
              </div>

              <button
                type="button"
                onClick={item.onEdit}
                className={styles.editBtn}
                aria-label={item.editLabel ?? `Edit ${item.label}`}
              >
                <Pencil size={14} aria-hidden="true" />
                <span>Edit</span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

