const API_BASE = '/api';

export async function api(path, options = {}) {
  const config = {
    method: options.method || 'GET',
    credentials: 'include',
    headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.headers || {}) },
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  };

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, config);
  } catch {
    throw new Error('Could not connect to the server. Check that the PHP API is running.');
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `Request failed (${response.status}).`);
  return payload;
}

export const money = (amount) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(Number(amount || 0));

export function imageFor(property) {
  return property.image_url || 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200';
}
