import type { Metadata } from 'next';
import { LoginView } from '@/features/auth/components/LoginView';
import type { AccountRole } from '@/types/auth';

export const metadata: Metadata = {
  title: 'Welcome Back — Sign In',
  description:
    'Sign in to ISHAARA with Google or your mobile number to continue your campus commute.',
};

interface LoginPageProps {
  searchParams: Promise<{ role?: string; next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const initialRole: AccountRole | undefined =
    params.role === 'PASSENGER' || params.role === 'DRIVER_CONDUCTOR'
      ? params.role
      : undefined;

  return <LoginView initialRole={initialRole} nextPath={params.next} />;
}

