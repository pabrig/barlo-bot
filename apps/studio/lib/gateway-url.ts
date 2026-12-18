const STORAGE_KEY = 'barlo-studio.gatewayBaseUrl';

export function normalizeGatewayBaseUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
    return url.origin;
  } catch {
    return null;
  }
}

export function inferGatewayBaseUrl(): string {
  if (typeof window === 'undefined') {
    return 'http://127.0.0.1:8787';
  }
  const { origin, pathname } = window.location;
  if (pathname === '/studio' || pathname.startsWith('/studio/')) {
    return origin;
  }
  return 'http://127.0.0.1:8787';
}

export function readStoredGatewayBaseUrl(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }
  return normalizeGatewayBaseUrl(raw);
}

export function writeStoredGatewayBaseUrl(value: string): void {
  if (typeof window === 'undefined') {
    return;
  }
  const normalized = normalizeGatewayBaseUrl(value);
  if (!normalized) {
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, normalized);
}

export function oauthStartUrl(baseUrl: string, userId = 'default', label = 'Personal'): string {
  const base = normalizeGatewayBaseUrl(baseUrl) ?? baseUrl.replace(/\/$/, '');
  const params = new URLSearchParams({ user: userId, label });
  return `${base}/oauth/google/start?${params.toString()}`;
}

export function calendarAccountsUrl(baseUrl: string, userId = 'default'): string {
  const base = normalizeGatewayBaseUrl(baseUrl) ?? baseUrl.replace(/\/$/, '');
  const params = new URLSearchParams({ user: userId });
  return `${base}/api/calendar/accounts?${params.toString()}`;
}