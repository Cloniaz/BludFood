/**
 * Mock API & Data Store untuk BludFood (Serverless / Static Client-Side)
 * Menyimpan data menu secara lokal di browser (localStorage) sehingga:
 * 1. Tidak membutuhkan SQLite/backend database saat di-deploy ke Vercel.
 * 2. Tampilan, fitur CRUD di Halaman Penjual, toggle Habis, Keranjang, dan WhatsApp tetap berfungsi normal.
 */

const STORAGE_KEY = 'bludfood_menu_items';

export const INITIAL_MENU = [
  {
    id: 1,
    nama: 'Mie Goreng',
    kategori: 'Makanan',
    harga: 10000,
    diskon: 15,
    laris: 0,
    habis: 0,
    foto: '/assets/menu/mie-goreng.jpg'
  },
  {
    id: 2,
    nama: 'Nasi Goreng',
    kategori: 'Makanan',
    harga: 12000,
    diskon: 0,
    laris: 1,
    habis: 0,
    foto: '/assets/menu/nasi-goreng.jpg'
  },
  {
    id: 3,
    nama: 'Ayam Geprek',
    kategori: 'Makanan',
    harga: 13000,
    diskon: 0,
    laris: 0,
    habis: 0,
    foto: '/assets/menu/ayam-geprek.jpg'
  },
  {
    id: 4,
    nama: 'Bakso',
    kategori: 'Makanan',
    harga: 10000,
    diskon: 0,
    laris: 0,
    habis: 0,
    foto: '/assets/menu/bakso.jpg'
  },
  {
    id: 5,
    nama: 'Es Teh',
    kategori: 'Minuman',
    harga: 4000,
    diskon: 0,
    laris: 0,
    habis: 0,
    foto: '/assets/menu/es-teh.jpg'
  },
  {
    id: 6,
    nama: 'Jus Jeruk',
    kategori: 'Minuman',
    harga: 7000,
    diskon: 0,
    laris: 0,
    habis: 0,
    foto: '/assets/menu/jus-jeruk.jpg'
  },
  {
    id: 7,
    nama: 'Risol',
    kategori: 'Camilan',
    harga: 3000,
    diskon: 0,
    laris: 0,
    habis: 0,
    foto: ''
  },
  {
    id: 8,
    nama: 'Pisang Goreng',
    kategori: 'Camilan',
    harga: 2000,
    diskon: 0,
    laris: 0,
    habis: 0,
    foto: ''
  }
];

function getStoredMenu() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_MENU));
      return JSON.parse(JSON.stringify(INITIAL_MENU));
    }
    return JSON.parse(raw);
  } catch (e) {
    return JSON.parse(JSON.stringify(INITIAL_MENU));
  }
}

function saveStoredMenu(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.error('Gagal menyimpan menu ke storage:', e);
  }
}

export async function fetchMenu() {
  return Promise.resolve(getStoredMenu());
}

export async function createMenu(formData, adminPin) {
  const items = getStoredMenu();
  const nama = (formData.get ? formData.get('nama') : formData.nama) || '';
  const kategori = (formData.get ? formData.get('kategori') : formData.kategori) || 'Makanan';
  const harga = parseInt((formData.get ? formData.get('harga') : formData.harga) || 0, 10);
  const diskon = parseInt((formData.get ? formData.get('diskon') : formData.diskon) || 0, 10);
  const laris = (formData.get ? formData.get('laris') : formData.laris) ? 1 : 0;
  const foto = (formData.get ? formData.get('fotoPreview') : formData.foto) || '';

  const newId = items.length > 0 ? Math.max(...items.map(m => m.id)) + 1 : 1;
  const newItem = {
    id: newId,
    nama,
    kategori,
    harga,
    diskon,
    laris,
    habis: 0,
    foto
  };

  items.push(newItem);
  saveStoredMenu(items);
  return Promise.resolve(newItem);
}

export async function updateMenu(id, formData, adminPin) {
  const items = getStoredMenu();
  const index = items.findIndex(m => m.id === Number(id));
  if (index === -1) {
    return Promise.reject(new Error('Menu tidak ditemukan'));
  }

  const existing = items[index];
  const nama = (formData.get ? formData.get('nama') : formData.nama) || existing.nama;
  const kategori = (formData.get ? formData.get('kategori') : formData.kategori) || existing.kategori;
  const harga = parseInt((formData.get ? formData.get('harga') : formData.harga) || existing.harga, 10);
  const diskon = parseInt((formData.get ? formData.get('diskon') : formData.diskon) || 0, 10);
  const laris = (formData.get ? formData.get('laris') : formData.laris) ? 1 : 0;
  const foto = (formData.get ? formData.get('fotoPreview') : formData.foto) || existing.foto;

  const updated = {
    ...existing,
    nama,
    kategori,
    harga,
    diskon,
    laris,
    foto
  };

  items[index] = updated;
  saveStoredMenu(items);
  return Promise.resolve(updated);
}

export async function toggleHabis(id, habis, adminPin) {
  const items = getStoredMenu();
  const index = items.findIndex(m => m.id === Number(id));
  if (index === -1) {
    return Promise.reject(new Error('Menu tidak ditemukan'));
  }

  const current = items[index];
  current.habis = habis !== undefined ? (habis ? 1 : 0) : (current.habis ? 0 : 1);
  saveStoredMenu(items);
  return Promise.resolve(current);
}

export async function deleteMenu(id, adminPin) {
  let items = getStoredMenu();
  items = items.filter(m => m.id !== Number(id));
  saveStoredMenu(items);
  return Promise.resolve({ message: 'Menu berhasil dihapus', id: Number(id) });
}
