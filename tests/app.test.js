const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const request = require('supertest');
const { createDb } = require('../db');
const { seed } = require('../seed');
const { createApp } = require('../server');

// Helper import format.js (ESM to CJS dynamic import)
async function getFormatUtils() {
  const formatModule = await import('../public/js/format.mjs');
  return formatModule;
}

test('Format & Kalkulasi Helper Tests', async (t) => {
  const { formatRupiah, hitungHargaAkhir, buildWhatsAppMessage } = await getFormatUtils();

  await t.test('formatRupiah memformat angka dengan pemisah ribuan titik', () => {
    assert.equal(formatRupiah(10000), 'Rp. 10.000');
    assert.equal(formatRupiah(12000), 'Rp. 12.000');
    assert.equal(formatRupiah(0), 'Rp. 0');
    assert.equal(formatRupiah(1250500), 'Rp. 1.250.500');
  });

  await t.test('hitungHargaAkhir menghitung diskon dengan benar', () => {
    assert.equal(hitungHargaAkhir(10000, 0), 10000);
    assert.equal(hitungHargaAkhir(10000, 15), 8500); // 15% dari 10.000 = 8.500
    assert.equal(hitungHargaAkhir(12000, 50), 6000);
  });

  await t.test('buildWhatsAppMessage menyusun pesan sesuai format spesifikasi', () => {
    const items = [
      { nama: 'Mie Goreng', jumlah: 2, subtotal: 20000 },
      { nama: 'Es Teh', jumlah: 1, subtotal: 4000 }
    ];
    const message = buildWhatsAppMessage('Abdy, Kelas 8', items, 24000);
    const expected = 
`Halo Kantin, saya mau pesan:
Nama: Abdy, Kelas 8

1. Mie Goreng x2 = Rp. 20.000
2. Es Teh x1 = Rp. 4.000

Total: Rp. 24.000
Terima kasih!`;
    assert.equal(message, expected);
  });
});

test('Database Persistence & Seed Test', async (t) => {
  const testDbPath = path.join(__dirname, 'test_persistence.db');
  if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);

  // Inisialisasi DB pertama & isi seed
  let dbInstance = createDb(testDbPath);
  seed(dbInstance);

  const initialRows = dbInstance.prepare('SELECT COUNT(*) as count FROM menu').get();
  assert.equal(initialRows.count, 8, 'Harus ada 8 menu awal setelah seed');

  // Tutup dan buka ulang database untuk memastikan data persist
  dbInstance.close();

  const reopenedDb = createDb(testDbPath);
  const rowsAfterReopen = reopenedDb.prepare('SELECT COUNT(*) as count FROM menu').get();
  assert.equal(rowsAfterReopen.count, 8, 'Data tetap ada (persisten) setelah database dibuka ulang');

  reopenedDb.close();
  if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
});

test('REST API CRUD & Validation Tests', async (t) => {
  const testDbPath = path.join(__dirname, 'test_api.db');
  if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);

  const testDb = createDb(testDbPath);
  seed(testDb);
  const app = createApp(testDb);

  process.env.ADMIN_PIN = '1234';

  await t.test('GET /api/menu mengembalikan 8 menu awal', async () => {
    const res = await request(app).get('/api/menu');
    assert.equal(res.status, 200);
    assert.equal(Array.isArray(res.body), true);
    assert.equal(res.body.length, 8);
  });

  await t.test('POST /api/menu gagal jika tanpa PIN valid', async () => {
    const res = await request(app)
      .post('/api/menu')
      .send({ nama: 'Kopi Hitam', kategori: 'Minuman', harga: 5000 });
    assert.equal(res.status, 401);
  });

  await t.test('POST /api/menu validasi server (nama kosong, kategori salah, harga <= 0, diskon > 90)', async () => {
    // Nama kosong
    let res = await request(app)
      .post('/api/menu')
      .set('x-admin-pin', '1234')
      .send({ nama: '', kategori: 'Makanan', harga: 5000 });
    assert.equal(res.status, 400);

    // Kategori salah
    res = await request(app)
      .post('/api/menu')
      .set('x-admin-pin', '1234')
      .send({ nama: 'Nasi Liwet', kategori: 'Invalid', harga: 5000 });
    assert.equal(res.status, 400);

    // Harga <= 0
    res = await request(app)
      .post('/api/menu')
      .set('x-admin-pin', '1234')
      .send({ nama: 'Nasi Liwet', kategori: 'Makanan', harga: 0 });
    assert.equal(res.status, 400);

    // Diskon > 90
    res = await request(app)
      .post('/api/menu')
      .set('x-admin-pin', '1234')
      .send({ nama: 'Nasi Liwet', kategori: 'Makanan', harga: 10000, diskon: 95 });
    assert.equal(res.status, 400);
  });

  let createdId = null;
  await t.test('POST /api/menu berhasil membuat menu baru dengan PIN', async () => {
    const res = await request(app)
      .post('/api/menu')
      .set('x-admin-pin', '1234')
      .send({
        nama: 'Kopi Susu Gula Aren',
        kategori: 'Minuman',
        harga: 8000,
        diskon: 10,
        laris: 1
      });
    assert.equal(res.status, 201);
    assert.equal(res.body.nama, 'Kopi Susu Gula Aren');
    assert.equal(res.body.harga, 8000);
    assert.equal(res.body.diskon, 10);
    assert.equal(res.body.laris, 1);
    createdId = res.body.id;
  });

  await t.test('PATCH /api/menu/:id/habis berhasil toggle status habis', async () => {
    const res = await request(app)
      .patch(`/api/menu/${createdId}/habis`)
      .set('x-admin-pin', '1234')
      .send({ habis: 1 });
    assert.equal(res.status, 200);
    assert.equal(res.body.habis, 1);

    // Toggle kembali ke 0
    const resToggle = await request(app)
      .patch(`/api/menu/${createdId}/habis`)
      .set('x-admin-pin', '1234')
      .send(); // tanpa body otomatis toggle
    assert.equal(resToggle.status, 200);
    assert.equal(resToggle.body.habis, 0);
  });

  await t.test('PUT /api/menu/:id berhasil memperbarui menu', async () => {
    const res = await request(app)
      .put(`/api/menu/${createdId}`)
      .set('x-admin-pin', '1234')
      .send({
        nama: 'Kopi Susu Spesial',
        kategori: 'Minuman',
        harga: 9000,
        diskon: 0,
        laris: 0,
        habis: 0
      });
    assert.equal(res.status, 200);
    assert.equal(res.body.nama, 'Kopi Susu Spesial');
    assert.equal(res.body.harga, 9000);
  });

  await t.test('DELETE /api/menu/:id berhasil menghapus menu', async () => {
    const res = await request(app)
      .delete(`/api/menu/${createdId}`)
      .set('x-admin-pin', '1234');
    assert.equal(res.status, 200);

    const check = await request(app).get(`/api/menu/${createdId}`);
    assert.equal(check.status, 404);
  });

  // Cleanup
  testDb.close();
  if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
});
