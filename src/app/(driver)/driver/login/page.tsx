import type { Metadata } from 'next';
import { DriverLoginScreen } from '@/features/driver-onboarding/screens/DriverLoginScreen';

export const metadata: Metadata = {
  title: 'Driver & Conductor Login',
  description:
    'Sign in to ISHAARA as a Driver or Conductor using Google, Mobile Number OTP, or Email.',
};

export default function DriverLoginPage() {
  return <DriverLoginScreen />;
}

