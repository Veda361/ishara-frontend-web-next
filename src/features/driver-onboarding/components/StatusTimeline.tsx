import { AlertCircle, Check, Clock, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';
import styles from './StatusTimeline.module.css';

export type TimelineItemState =
  | 'done'
  | 'active-blue'
  | 'active-amber'
  | 'pending'
  | 'error';

export interface TimelineItem {
  id: string;
  title: string;
  description: string;
  timestamp?: string;
  state: TimelineItemState;
  highlightCard?: boolean;
}

export interface StatusTimelineProps {
  items: readonly TimelineItem[];
  boxed?: boolean;
}

export function StatusTimeline({ items, boxed = false }: StatusTimelineProps) {
  return (
    <ol className={cn(styles.list, boxed && styles.boxed)}>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <li key={item.id} className={styles.row}>
            <div className={styles.rail}>
              <span className={cn(styles.node, styles[item.state])} aria-hidden="true">
                {item.state === 'done' ? <Check size={16} strokeWidth={2.6} /> : null}
                {item.state === 'active-blue' ? <Clock size={16} /> : null}
                {item.state === 'active-amber' ? <Clock size={16} /> : null}
                {item.state === 'error' ? <AlertCircle size={16} /> : null}
                {item.state === 'pending' ? <Circle size={10} /> : null}
              </span>
              {!isLast ? (
                <span
                  className={cn(
                    styles.line,
                    item.state === 'done' && styles.lineDone,
                  )}
                  aria-hidden="true"
                />
              ) : null}
            </div>

            <div
              className={cn(
                styles.content,
                item.highlightCard && styles.contentCard,
                item.highlightCard && item.state === 'done' && styles.contentGreen,
                item.highlightCard && item.state === 'active-blue' && styles.contentBlue,
                item.highlightCard && item.state === 'active-amber' && styles.contentAmber,
                item.highlightCard && item.state === 'error' && styles.contentError,
              )}
            >
              <div className={styles.titleRow}>
                <span className={styles.title}>{item.title}</span>
              </div>
              <p className={styles.desc}>{item.description}</p>
              {item.timestamp ? (
                <p className={styles.timestamp}>{item.timestamp}</p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

