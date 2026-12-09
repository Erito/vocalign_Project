const rawBase = (import.meta.env.VITE_API_URL as string | undefined) || ''

/**
 * Base URL backend FastAPI.
 * Kosong saat development lokal (memakai proxy Vite /api),
 * atau diisi URL tunnel/server (mis. https://xxxx.trycloudflare.com) saat deploy di Vercel.
 */
export const API_BASE_URL = rawBase.trim().replace(/\/+$/, '')

/** Bentuk URL lengkap endpoint API. */
export function apiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE_URL}${normalizedPath}`
}

/** Wrapper fetch yang otomatis menambahkan header bypass warning tunnel (Ngrok). */
export function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  if (API_BASE_URL) {
    headers.set('ngrok-skip-browser-warning', 'true')
  }
  return fetch(apiUrl(path), {
    ...init,
    headers,
  })
}
