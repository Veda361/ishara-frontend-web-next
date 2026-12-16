import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getPublicGoogleMapsApiKey,
  GoogleMapsLoadError,
  isGoogleMapsConfigured,
  loadGoogleMapsApi,
  resetGoogleMapsLoaderForTests,
} from '../googleMapsLoader';

describe('Google Maps JavaScript API Loader', () => {
  const originalEnv = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const originalFallbackEnv = process.env.NEXT_PUBLIC_MAPS_API_KEY;

  beforeEach(() => {
    resetGoogleMapsLoaderForTests();
    delete process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    delete process.env.NEXT_PUBLIC_MAPS_API_KEY;
  });

  afterEach(() => {
    resetGoogleMapsLoaderForTests();
    if (originalEnv !== undefined) {
      process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY = originalEnv;
    } else {
      delete process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
    }
    if (originalFallbackEnv !== undefined) {
      process.env.NEXT_PUBLIC_MAPS_API_KEY = originalFallbackEnv;
    } else {
      delete process.env.NEXT_PUBLIC_MAPS_API_KEY;
    }
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('detects missing API key safely without throwing during checks', () => {
    expect(getPublicGoogleMapsApiKey()).toBeNull();
    expect(isGoogleMapsConfigured()).toBe(false);

    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY = 'public-browser-key-placeholder';
    expect(getPublicGoogleMapsApiKey()).toBe('public-browser-key-placeholder');
    expect(isGoogleMapsConfigured()).toBe(true);
  });

  it('rejects cleanly when NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is missing', async () => {
    vi.stubGlobal('window', {} as Window);
    vi.stubGlobal('document', { head: { appendChild: vi.fn() }, getElementById: vi.fn() });

    await expect(loadGoogleMapsApi()).rejects.toMatchObject({
      name: 'GoogleMapsLoadError',
      code: 'MISSING_API_KEY',
    });
  });

  it('injects the Maps script only once for concurrent callers and resolves via callback', async () => {
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY = 'public-browser-key-placeholder';

    const appendedScripts: Array<{ id: string; src: string }> = [];
    const winObj: Record<string, unknown> = {
      setTimeout: globalThis.setTimeout,
      clearTimeout: globalThis.clearTimeout,
    };

    vi.stubGlobal('window', winObj);
    vi.stubGlobal('document', {
      getElementById: (id: string) => appendedScripts.find((s) => s.id === id) ?? null,
      createElement: () => ({
        id: '',
        src: '',
        async: false,
        defer: false,
        onerror: null,
        addEventListener: vi.fn(),
      }),
      head: {
        appendChild: (node: { id: string; src: string }) => {
          appendedScripts.push(node);
        },
      },
    });

    const p1 = loadGoogleMapsApi();
    const p2 = loadGoogleMapsApi();

    expect(appendedScripts).toHaveLength(1);
    expect(appendedScripts[0]?.src).toContain('maps.googleapis.com/maps/api/js');
    expect(appendedScripts[0]?.src).toContain('key=public-browser-key-placeholder');

    winObj.google = { maps: { Map: function MockMap() {} } };
    const initCb = winObj.__ishaaraGoogleMapsInit as (() => void) | undefined;
    initCb?.();

    const [m1, m2] = await Promise.all([p1, p2]);
    expect(m1).toBe(m2);
  });

  it('handles gm_authFailure and timeout errors cleanly', async () => {
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY = 'bad-referrer-key';
    const winObj: Record<string, unknown> = {
      setTimeout: globalThis.setTimeout,
      clearTimeout: globalThis.clearTimeout,
    };

    vi.stubGlobal('window', winObj);
    vi.stubGlobal('document', {
      getElementById: () => null,
      createElement: () => ({
        id: '',
        src: '',
        async: false,
        defer: false,
        onerror: null,
        addEventListener: vi.fn(),
      }),
      head: { appendChild: vi.fn() },
    });

    const pAuth = loadGoogleMapsApi();
    const authHandler = winObj.gm_authFailure as (() => void) | undefined;
    authHandler?.();

    await expect(pAuth).rejects.toBeInstanceOf(GoogleMapsLoadError);
    await expect(loadGoogleMapsApi()).rejects.toMatchObject({ code: 'AUTH_FAILURE' });

    resetGoogleMapsLoaderForTests();
    vi.useFakeTimers();
    const pTimeout = loadGoogleMapsApi({ timeoutMs: 250 });
    const assertion = expect(pTimeout).rejects.toMatchObject({ code: 'LOAD_TIMEOUT' });
    await vi.advanceTimersByTimeAsync(300);
    await assertion;
  });
});

