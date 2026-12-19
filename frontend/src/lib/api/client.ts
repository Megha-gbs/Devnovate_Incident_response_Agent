import { ApiError } from '@/types';

/**
 * Whether the app is running in mock mode.
 *
 * Mock mode is opt-in through the UI or NEXT_PUBLIC_USE_MOCK_API=true.
 * An unset backend URL uses the same-origin Next.js API proxy.
 */
export function isMockMode(): boolean {
  if (typeof window !== 'undefined') {
    const userPreference = window.localStorage.getItem('opsmind_mock_mode');
    if (userPreference === 'true') return true;
    if (userPreference === 'false') return false;
  }

  return process.env.NEXT_PUBLIC_USE_MOCK_API === 'true';
}

/**
 * Programmatically toggle mock mode for rapid testing or offline recovery.
 */
export function setMockMode(enabled: boolean): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('opsmind_mock_mode', enabled ? 'true' : 'false');
    window.dispatchEvent(new Event('opsmind:mode_changed'));
  }
}

export function getApiBaseUrl(): string {
  return '/api/v1';
}

/**
 * Core fetch wrapper. All API calls go through here.
 * Throws ApiError on non-2xx responses — never exposes raw stack traces.
 */
export async function baseRequest<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const baseUrl = getApiBaseUrl();


  let normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (baseUrl.endsWith('/api/v1') && normalizedPath.startsWith('/api/v1/')) {
    normalizedPath = normalizedPath.slice(7);
  } else if (baseUrl.endsWith('/api') && normalizedPath.startsWith('/api/')) {
    normalizedPath = normalizedPath.slice(4);
  }
  const url = `${baseUrl}${normalizedPath}`;

  let res: Response;
  try {
    res = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...(options?.headers ?? {}),
      },
      ...options,
    });
  } catch {
    // Network-level failure (offline, CORS, server down, etc.)
    throw new ApiError(
      0,
      `Unable to reach backend at ${baseUrl}. Ensure the server is active and CORS is permitted.`,
      normalizedPath,
    );
  }

  if (!res.ok) {
    let message = res.statusText || 'An unexpected error occurred.';
    let hasCustomMessage = false;
    try {
      const body = await res.text();
      if (body) {
        try {
          const json = JSON.parse(body) as { detail?: string; message?: string; error?: string };
          const candidate = json.error ?? json.detail ?? json.message;
          if (candidate) {
            message = candidate;
            hasCustomMessage = true;
          } else {
            message = body;
          }
        } catch {
          message = body;
        }
      }
    } catch {
      // ignore body-read errors
    }

    if (res.status === 404 && !hasCustomMessage) {
      message = `Backend endpoint 404: "${normalizedPath}" not found on ${baseUrl}.`;
    }

    throw new ApiError(res.status, message, normalizedPath);
  }

  const json = await res.json();
  if (json && typeof json === 'object' && 'success' in json && 'data' in json) {
    return (json as { data: T }).data;
  }
  return json as T;
}
