import { cn } from '@/lib/utils';
import styles from './PageContainer.module.css';

export interface PageContainerProps {
  children: React.ReactNode;
  size?: 'default' | 'narrow';
  className?: string;
}

export function PageContainer({
  children,
  size = 'default',
  className,
}: PageContainerProps) {
  return (
    <div
      className={cn(
        styles.container,
        size === 'narrow' && styles.narrow,
        className,
      )}
    >
      {children}
    </div>
  );
}

