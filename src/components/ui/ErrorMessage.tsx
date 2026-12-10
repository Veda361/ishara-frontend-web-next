import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import styles from './ErrorMessage.module.css';

export interface ErrorMessageProps {
  message?: string | null;
  id?: string;
  className?: string;
}

export function ErrorMessage({ message, id, className }: ErrorMessageProps) {
  if (!message) return null;

  return (
    <div id={id} role="alert" className={cn(styles.root, className)}>
      <AlertCircle size={16} className={styles.icon} aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

