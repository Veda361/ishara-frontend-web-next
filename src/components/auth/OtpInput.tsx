'use client';

import { useRef } from 'react';
import { OTP_LENGTH } from '@/lib/constants';
import { cn } from '@/lib/utils';
import styles from './OtpInput.module.css';

export interface OtpInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  length?: number;
  disabled?: boolean;
  hasError?: boolean;
  ariaLabelledBy?: string;
}

export function OtpInput({
  value,
  onChange,
  length = OTP_LENGTH,
  disabled = false,
  hasError = false,
  ariaLabelledBy,
}: OtpInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const cleanDigits = value.replace(/\D/g, '').slice(0, length);

  const digits = Array.from({ length }, (_, idx) => cleanDigits[idx] ?? '');

  const focusSlot = (index: number) => {
    const clamped = Math.max(0, Math.min(index, length - 1));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const updateDigitAt = (index: number, nextDigit: string) => {
    const nextSlots = [...digits];
    nextSlots[index] = nextDigit;
    onChange(nextSlots.join(''));
  };

  const handleChange = (index: number, raw: string) => {
    if (disabled) return;
    const onlyDigits = raw.replace(/\D/g, '');

    if (!onlyDigits) {
      updateDigitAt(index, '');
      return;
    }

    // Handle multi-character input (e.g. mobile SMS autofill or paste via onChange)
    if (onlyDigits.length > 1) {
      const nextSlots = [...digits];
      let cursor = index;
      for (const ch of onlyDigits) {
        if (cursor >= length) break;
        nextSlots[cursor] = ch;
        cursor += 1;
      }
      onChange(nextSlots.join(''));
      focusSlot(Math.min(cursor, length - 1));
      return;
    }

    updateDigitAt(index, onlyDigits);
    if (index < length - 1) {
      focusSlot(index + 1);
    }
  };

  const handleKeyDown = (
    index: number,
    event: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    if (disabled) return;

    if (event.key === 'Backspace') {
      event.preventDefault();
      if (digits[index]) {
        updateDigitAt(index, '');
      } else if (index > 0) {
        updateDigitAt(index - 1, '');
        focusSlot(index - 1);
      }
      return;
    }

    if (event.key === 'Delete') {
      event.preventDefault();
      updateDigitAt(index, '');
      return;
    }

    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      if (index > 0) focusSlot(index - 1);
      return;
    }

    if (event.key === 'ArrowRight') {
      event.preventDefault();
      if (index < length - 1) focusSlot(index + 1);
    }
  };

  const handlePaste = (
    index: number,
    event: React.ClipboardEvent<HTMLInputElement>,
  ) => {
    if (disabled) return;
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '');
    if (!pasted) return;

    event.preventDefault();
    const startIndex = pasted.length >= length ? 0 : index;
    const nextSlots = [...digits];
    let cursor = startIndex;
    for (const ch of pasted) {
      if (cursor >= length) break;
      nextSlots[cursor] = ch;
      cursor += 1;
    }
    onChange(nextSlots.join(''));
    focusSlot(Math.min(cursor - 1, length - 1));
  };

  return (
    <div
      className={styles.group}
      role="group"
      aria-labelledby={ariaLabelledBy}
      aria-label={ariaLabelledBy ? undefined : `${length}-digit verification code`}
    >
      {digits.map((digit, index) => {
        const isFilled = digit !== '';
        return (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            maxLength={length}
            value={digit}
            disabled={disabled}
            aria-label={`Digit ${index + 1} of ${length}`}
            aria-invalid={hasError}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={(e) => handlePaste(index, e)}
            onFocus={(e) => e.currentTarget.select()}
            className={cn(
              styles.slot,
              isFilled && styles.filled,
              hasError && styles.error,
            )}
          />
        );
      })}
    </div>
  );
}

