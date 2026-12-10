export const ANIMATION_DURATIONS = {
  buttonPressMs: 130,
  toastMs: 220,
  tabTransitionMs: 210,
  bottomSheetMs: 290,
  smallSuccessIconMs: 420,
  shieldEmergenceMs: 520,
  strokeDrawMs: 420,
  celebrationMs: 700,
  fullSuccessSequenceMs: 1950,
  finalRevealMs: 520,
  failureMs: 520,
  toastAutoHideMs: 3600,
} as const;

export const ANIMATION_TIMINGS = {
  lightEmergeAtMs: 70,
  ringGlowAtMs: 240,
  shieldAppearAtMs: 460,
  strokeDrawAtMs: 760,
  celebrationAtMs: 1080,
  contentRevealAtMs: 1280,
} as const;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function triggerHapticFeedback(
  kind: 'success' | 'error' | 'emergency' | 'tap',
): void {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.vibrate !== 'function' ||
    prefersReducedMotion()
  ) {
    return;
  }

  try {
    if (kind === 'tap') {
      navigator.vibrate(12);
    } else if (kind === 'success') {
      navigator.vibrate([18, 45, 28]);
    } else if (kind === 'error') {
      navigator.vibrate([35, 35, 35]);
    } else {
      navigator.vibrate([60, 40, 80]);
    }
  } catch {
    // Ignore restricted haptic APIs
  }
}

