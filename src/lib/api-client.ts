import { createIshaaraClient, resolvePublicApiBaseUrl } from '@ishaara/api-client';

const API_BASE_URL = resolvePublicApiBaseUrl(process.env.NEXT_PUBLIC_API_BASE_URL);

export const webApiClient = createIshaaraClient({
  baseUrl: API_BASE_URL,
});

