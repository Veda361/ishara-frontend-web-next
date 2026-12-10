import type { AccountRole, LinkedAccount, RoleNavigationTarget } from '@/types/auth';
import { APP_ROUTES } from '@/config/routes';
import { ROLE_NAVIGATION_MAP } from '@/lib/constants';

export function getRoleNavigationTarget(role: AccountRole): RoleNavigationTarget {
  return ROLE_NAVIGATION_MAP[role];
}

export function getLoginDestinationForRole(role: AccountRole): string {
  if (role === 'DRIVER_CONDUCTOR') {
    return APP_ROUTES.driver.login;
  }
  return `${APP_ROUTES.auth.login}?role=${role}`;
}

export function getContinueCtaLabel(selectedAccount: LinkedAccount | null): string {
  if (!selectedAccount) {
    return 'Select an account to continue';
  }
  return ROLE_NAVIGATION_MAP[selectedAccount.role].ctaLabel;
}

export function resolveSelectedAccount(
  accounts: readonly LinkedAccount[],
  selectedAccountId: string | null,
): LinkedAccount | null {
  if (accounts.length === 0) return null;
  if (!selectedAccountId) return null;
  return accounts.find((account) => account.id === selectedAccountId) ?? null;
}

