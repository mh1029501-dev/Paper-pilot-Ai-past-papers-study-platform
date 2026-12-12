export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export function getStoredToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('paperpilot_token');
}

export function setStoredToken(token) {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem('paperpilot_token', token);
  } else {
    localStorage.removeItem('paperpilot_token');
  }
}

export async function apiFetch(path, options = {}) {
  const token = getStoredToken();
  const isFormData =
    typeof FormData !== 'undefined' && options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const errMsg = Array.isArray(data.message)
      ? data.message[0]
      : data.message || data.error || 'Request failed';
    throw new Error(errMsg);
  }

  return data;
}