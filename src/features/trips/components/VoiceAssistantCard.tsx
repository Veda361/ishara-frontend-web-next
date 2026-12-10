import Image from 'next/image';
import { AudioWaveform } from 'lucide-react';
import styles from './VoiceAssistantCard.module.css';

export function VoiceAssistantCard() {
  return (
    <section className={styles.banner} aria-label="Voice assistant introduction">
      <div className={styles.promptBox}>
        <span className={styles.waveIcon} aria-hidden="true">
          <AudioWaveform size={20} />
        </span>
        <div>
          <p className={styles.headline}>
            Tell me your trip details and I&apos;ll create it for you.
          </p>
          <p className={styles.subtext}>
            You can say pickup, drop, time, route and other details.
          </p>
        </div>
      </div>

      <div className={styles.artWrap}>
        <Image
          src="/images/driver/voice-driver-bus.png"
          alt="ISHAARA driver with campus shuttle bus"
          width={420}
          height={290}
          priority
          className={styles.artImg}
        />
      </div>
    </section>
  );
}

