'use client';

import { Keyboard, Mic, MicOff, Siren } from 'lucide-react';
import type { VoiceRecognitionState } from '@/features/trips/types';
import { cn } from '@/lib/utils';
import styles from './MicrophoneButton.module.css';

export interface MicrophoneButtonProps {
  voiceState: VoiceRecognitionState;
  onMicToggle: () => void;
  onSosClick: () => void;
  onTypeInstead: () => void;
}

export function MicrophoneButton({
  voiceState,
  onMicToggle,
  onSosClick,
  onTypeInstead,
}: MicrophoneButtonProps) {
  const isListening = voiceState === 'LISTENING';
  const isProcessing = voiceState === 'PROCESSING';
  const isError = voiceState === 'ERROR';

  let primaryStatus = 'Tap microphone to speak';
  let secondaryStatus = 'Or pick a suggested command above';

  if (isListening) {
    primaryStatus = 'Listening...';
    secondaryStatus = "Speak now, I'm ready";
  } else if (isProcessing) {
    primaryStatus = 'Recognizing...';
    secondaryStatus = 'Parsing your trip details';
  } else if (voiceState === 'RECOGNIZED') {
    primaryStatus = 'Command recognized';
    secondaryStatus = 'Tap microphone to speak again';
  } else if (isError) {
    primaryStatus = 'Voice input paused';
    secondaryStatus = 'Tap microphone to retry or Type instead';
  }

  return (
    <section className={styles.stage} aria-label="Voice capture controls">
      <div className={styles.controlsRow}>
        {/* Left: Red SOS action */}
        <div className={styles.sideControl}>
          <button
            type="button"
            onClick={onSosClick}
            className={styles.sosRing}
            aria-label="SOS emergency assistance"
          >
            <span className={styles.sosInner}>
              <Siren size={22} aria-hidden="true" />
            </span>
          </button>
          <span className={styles.sosLabel}>SOS</span>
          <span className={styles.sideSub}>Tap for emergency</span>
        </div>

        {/* Center: Prominent Royal-Blue Microphone */}
        <div className={styles.centerControl}>
          <div className={styles.micHaloWrap}>
            {isListening ? (
              <>
                <span className={styles.pulseOuter} aria-hidden="true" />
                <span className={styles.pulseInner} aria-hidden="true" />
              </>
            ) : null}

            <button
              type="button"
              onClick={onMicToggle}
              disabled={isProcessing}
              aria-pressed={isListening}
              aria-label={
                isListening ? 'Stop voice listening' : 'Start voice listening'
              }
              className={cn(
                styles.micButton,
                isListening && styles.micListening,
                isError && styles.micError,
              )}
            >
              {isError ? (
                <MicOff size={34} aria-hidden="true" />
              ) : (
                <Mic size={36} aria-hidden="true" />
              )}
            </button>
          </div>

          {isListening ? (
            <div className={styles.waveform} aria-hidden="true">
              <span className={styles.bar1} />
              <span className={styles.bar2} />
              <span className={styles.bar3} />
              <span className={styles.bar4} />
              <span className={styles.bar5} />
            </div>
          ) : null}

          <p className={styles.statusPrimary}>{primaryStatus}</p>
          <p className={styles.statusSecondary}>{secondaryStatus}</p>
        </div>

        {/* Right: Type instead */}
        <div className={styles.sideControl}>
          <button
            type="button"
            onClick={onTypeInstead}
            className={styles.typeBtn}
            aria-label="Type trip details instead"
          >
            <Keyboard size={20} aria-hidden="true" />
          </button>
          <span className={styles.typeLabel}>Type instead</span>
        </div>
      </div>
    </section>
  );
}

