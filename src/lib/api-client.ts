import { createIshaaraClient } from '@ishaara/api-client';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001';

export const webApiClient = createIshaaraClient({
  baseUrl: API_BASE_URL,
});

