import client from './client';

export async function uploadSnapshot(formData, onProgress) {
  const { data } = await client.post('/snapshots', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: evt => {
      if (onProgress && evt.total) {
        onProgress(Math.round((evt.loaded / evt.total) * 100));
      }
    },
  });
  return data;
}

export async function getSnapshotImage(snapshotId) {
  const { data } = await client.get(`/snapshots/${snapshotId}/image`, {
    responseType: 'blob',
  });
  return data;
}
