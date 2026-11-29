const DEFAULT_PROD_API_URL = 'https://voice-recognition-naxr.onrender.com';

/**
 * Resolves the backend API base URL.
 * - Uses VITE_API_URL when explicitly provided at build time.
 * - Uses same-origin relative URLs when running locally or served directly from Render.
 * - Defaults to the Render backend URL for standalone static deployments (e.g. Vercel).
 */
export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }

  if (typeof window !== 'undefined') {
    const { hostname, origin } = window.location;
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      origin === DEFAULT_PROD_API_URL ||
      hostname.endsWith('.onrender.com')
    ) {
      return '';
    }
  }

  return DEFAULT_PROD_API_URL;
}

export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalizedPath}`;
}

export async function parseJsonResponse<T>(response: Response): Promise<T> {
  const text = await response.text();
  let parsed: unknown = null;

  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      if (!response.ok) {
        throw new Error(
          `Backend request failed (${response.status}). If the Render server was sleeping, wait a few seconds and try again.`
        );
      }
      throw new Error('Backend returned an unexpected non-JSON response.');
    }
  }

  if (!response.ok) {
    const errMsg =
      parsed && typeof parsed === 'object' && 'error' in parsed && typeof (parsed as { error?: unknown }).error === 'string'
        ? (parsed as { error: string }).error
        : `Backend request failed (${response.status}).`;
    throw new Error(errMsg);
  }

  return (parsed ?? {}) as T;
}
