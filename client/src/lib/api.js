const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
const KEY = 'resolvehub_session';
export const getToken = () => sessionStorage.getItem(KEY);
export const setToken = (value) =>
  value ? sessionStorage.setItem(KEY, value) : sessionStorage.removeItem(KEY);
export class ApiError extends Error {
  constructor(message, status, details = []) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
export async function api(path, { method = 'GET', body, signal, auth = true } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && getToken()) headers.Authorization = 'Bearer ' + getToken();
  let response;
  try {
    response = await fetch(base + path, {
      method,
      headers,
      signal,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Cannot reach the server. Check your connection and retry.', 0);
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && auth) {
      setToken(null);
      window.dispatchEvent(new Event('resolvehub:expired'));
    }
    throw new ApiError(
      data?.message || 'The server returned an unexpected error.',
      response.status,
      data?.details,
    );
  }
  if (!data) throw new ApiError('The server returned an invalid response.', response.status);
  return data;
}
export const errorMessage = (error) =>
  error.details?.length
    ? error.details.map((d) => [d.field, d.message].filter(Boolean).join(': ')).join(' · ')
    : error.message;
