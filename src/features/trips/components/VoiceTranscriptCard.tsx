import { AudioWaveform, Loader2 } from 'lucide-react';
import type { VoiceRecognitionState } from '@/features/trips/types';
import styles from './VoiceTranscriptCard.module.css';

export interface VoiceTranscriptCardProps {
  voiceState: VoiceRecognitionState;
  transcript: string;
  isMockTranscript: boolean;
}

export function VoiceTranscriptCard({
  voiceState,
  transcript,
  isMockTranscript,
}: VoiceTranscriptCardProps) {
  if (!transcript && voiceState !== 'PROCESSING') return null;

  const isProcessing = voiceState === 'PROCESSING';

  return (
    <div className={styles.card} role="status" aria-live="polite">
      <span className={styles.waveCircle} aria-hidden="true">
        <AudioWaveform size={18} />
      </span>

      <div className={styles.copy}>
        <p className={styles.label}>
          {isProcessing
            ? 'Recognizing...'
            : isMockTranscript
              ? 'Recognized Transcript (Sample / Mock)'
              : 'Recognized Transcript'}
        </p>
        <p className={styles.transcript}>&ldquo;{transcript}&rdquo;</p>
      </div>

      {isProcessing ? (
        <Loader2 size={18} className={styles.spinner} aria-hidden="true" />
      ) : null}
    </div>
  );
}

