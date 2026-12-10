import Link from 'next/link';
import { cn } from '@/lib/utils';
import styles from './PrimaryButton.module.css';

export interface PrimaryButtonProps {
  children: React.ReactNode;
  variant?: 'gradient' | 'primary' | 'driver' | 'secondary';
  size?: 'md' | 'lg';
  fullWidth?: boolean;
  href?: string;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  ariaLabel?: string;
}

export function PrimaryButton({
  children,
  variant = 'primary',
  size = 'lg',
  fullWidth = false,
  href,
  type = 'button',
  disabled = false,
  onClick,
  className,
  ariaLabel,
}: PrimaryButtonProps) {
  const classes = cn(
    styles.button,
    styles[variant],
    styles[size],
    fullWidth && styles.fullWidth,
    disabled && styles.disabled,
    className,
  );

  if (href && !disabled) {
    return (
      <Link href={href} className={classes} aria-label={ariaLabel}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
    >
      {children}
    </button>
  );
}

