/**
 * API client helper untuk BludFood
 */

export async function fetchMenu() {
  const res = await fetch('/api/menu');
  if (!res.ok) {
    throw new Error('Gagal mengambil daftar menu');
  }
  return res.json();
}

export async function createMenu(formData, adminPin) {
  const headers = {};
  if (adminPin) {
    headers['x-admin-pin'] = adminPin;
  }

  const res = await fetch('/api/menu', {
    method: 'POST',
    headers,
    body: formData
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Gagal menambahkan menu');
  }
  return data;
}

export async function updateMenu(id, formData, adminPin) {
  const headers = {};
  if (adminPin) {
    headers['x-admin-pin'] = adminPin;
  }

  const res = await fetch(`/api/menu/${id}`, {
    method: 'PUT',
    headers,
    body: formData
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Gagal memperbarui menu');
  }
  return data;
}

export async function toggleHabis(id, habis, adminPin) {
  const headers = { 'Content-Type': 'application/json' };
  if (adminPin) {
    headers['x-admin-pin'] = adminPin;
  }

  const res = await fetch(`/api/menu/${id}/habis`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ habis })
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Gagal mengubah status habis');
  }
  return data;
}

export async function deleteMenu(id, adminPin) {
  const headers = {};
  if (adminPin) {
    headers['x-admin-pin'] = adminPin;
  }

  const res = await fetch(`/api/menu/${id}`, {
    method: 'DELETE',
    headers
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Gagal menghapus menu');
  }
  return data;
}
