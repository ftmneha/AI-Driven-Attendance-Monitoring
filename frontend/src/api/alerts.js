import client from './client';

export async function getAlerts(filters = {}) {
  const params = {};
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params[key] = value;
    }
  }
  const { data } = await client.get('/alerts', { params });
  return data;
}

export async function getAlert(id) {
  const { data } = await client.get(`/alerts/${id}`);
  return data;
}

export async function updateAlert(id, payload) {
  const { data } = await client.patch(`/alerts/${id}`, payload);
  return data;
}
