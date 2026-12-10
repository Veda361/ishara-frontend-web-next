import type { AccountRole, LinkedAccount } from '@/types/auth';

export type AccountListLoadState = 'idle' | 'loading' | 'ready' | 'empty' | 'error';

export interface AccountSelectionState {
  accounts: LinkedAccount[];
  selectedAccountId: string | null;
  loadState: AccountListLoadState;
  errorMessage: string | null;
}

export type AccountSelectionFilterRole = AccountRole | 'ALL';

