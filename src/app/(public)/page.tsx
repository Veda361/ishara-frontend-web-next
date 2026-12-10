import { WelcomeHeader } from '@/components/welcome/WelcomeHeader';
import { WelcomeHero } from '@/components/welcome/WelcomeHero';

export default function WelcomePage() {
  return (
    <>
      <WelcomeHeader />
      <main>
        <WelcomeHero />
      </main>
    </>
  );
}

