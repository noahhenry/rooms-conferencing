const BASE = import.meta.env.VITE_SERVER_URL || '';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const createRoom = (body) =>
  request('/api/rooms', { method: 'POST', body: JSON.stringify(body) });

export const getRoom = (linkCode) => request(`/api/rooms/${linkCode}`);

export const verifyHostPassword = (linkCode, password) =>
  request(`/api/rooms/${linkCode}/verify-host`, {
    method: 'POST',
    body: JSON.stringify({ password }),
  });

export const getLiveKitToken = (body) =>
  request('/api/livekit/token', { method: 'POST', body: JSON.stringify(body) });

export const kickParticipant = (linkCode, identity) =>
  request(`/api/rooms/${linkCode}/participants/${encodeURIComponent(identity)}`, {
    method: 'DELETE',
  });
