import client from './client';

export async function getCentres() {
  const { data } = await client.get('/centres');
  return data;
}

export async function getCentre(id) {
  const { data } = await client.get(`/centres/${encodeURIComponent(id)}`);
  return data;
}

export async function getAttendance(id, from = '', to = '') {
  const params = {};
  if (from) params.from = from;
  if (to) params.to = to;
  const { data } = await client.get(`/centres/${encodeURIComponent(id)}/attendance`, { params });
  return data;
}

export async function getInventory(id) {
  const { data } = await client.get(`/centres/${encodeURIComponent(id)}/inventory`);
  return data;
}

export async function getDetections(id) {
  const { data } = await client.get(`/centres/${encodeURIComponent(id)}/detections`);
  return data;
}
