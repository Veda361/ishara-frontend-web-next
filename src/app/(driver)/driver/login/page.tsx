import type { Metadata } from 'next';
import { DriverLoginScreen } from '@/features/driver-onboarding/screens/DriverLoginScreen';

export const metadata: Metadata = {
  title: 'Driver & Conductor Login',
  description:
    'Sign in to ISHAARA as a Driver or Conductor using Google, Mobile Number OTP, or Email.',
};

interface DriverLoginPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function DriverLoginPage({ searchParams }: DriverLoginPageProps) {
  const params = await searchParams;
  return <DriverLoginScreen nextPath={params.next} />;
}

