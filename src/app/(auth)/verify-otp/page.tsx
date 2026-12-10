import type { Metadata } from 'next';
import { VerifyOtpView } from '@/features/auth/components/VerifyOtpView';

export const metadata: Metadata = {
  title: 'Verify Your Number',
  description: 'Enter the 6-digit OTP verification code sent to your mobile number.',
};

export default function VerifyOtpPage() {
  return <VerifyOtpView />;
}

