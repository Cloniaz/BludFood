# BludFood - Aplikasi Pemesanan Makanan Kantin Sekolah

Aplikasi web pemesanan makanan kantin sekolah responsif dan cepat berbasis **Node.js + Express + SQLite** (`node:sqlite`) dan front-end **Vanilla JavaScript (ES Modules)** tanpa framework atau dependensi CDN eksternal.

---

## 🚀 Cara Menjalankan

### 1. Prasyarat
- Node.js versi 22+ (mendukung modul bawaan `node:sqlite`).

### 2. Instalasi Dependensi
```bash
npm install
```

### 3. Inisialisasi Database (Seed Data Awal)
Perintah ini akan mengisi 8 menu awal (Mie Goreng, Nasi Goreng, Ayam Geprek, Bakso, Es Teh, Jus Jeruk, Risol, Pisang Goreng) dengan diskon dan badge laris:
```bash
npm run seed
```

### 4. Menjalankan Server
```bash
npm start
```
Buka browser di:
- **Halaman Utama (Siswa)**: [http://localhost:3000](http://localhost:3000)
- **Halaman Penjual (Admin/Kantin)**: [http://localhost:3000/penjual](http://localhost:3000/penjual)

Untuk mode development (hot-reload):
```bash
npm run dev
```

### 5. Menjalankan Pengujian Otomatis
```bash
npm test
```

---

## ⚙️ Panduan Kustomisasi Pemilik

### 1. Mengganti Nama Brand & Nomor WhatsApp
Buka berkas `public/js/config.js`:
```javascript
export const CONFIG = {
  brandName: 'BludFood',             // Nama kantin
  waNumber: '62895321617010',        // Nomor WhatsApp tujuan format internasional tanpa +
  ...
};
```

### 2. Mengganti Logo Brand
- Letakkan file gambar logo Anda di `public/assets/logo.png`, atau
- Jika ingin mengganti nama/path file, ubah `logoPath: '/assets/logo.png'` di `public/js/config.js`.
- Jika `logoPath: ''` dikosongkan, tampilan otomatis menampilkan teks nama brand.

### 3. Mengganti Pola Latar (Pattern)
- Ganti berkas gambar di `public/assets/pattern.png`.
- Pola latar otomatis diterapkan secara lembut di latar belakang daftar menu halaman utama.

### 4. Mengganti / Mengunggah Foto Menu
- Unggah foto langsung melalui formulir di **Halaman Penjual** (`/penjual`) pada kotak "Upload Image".
- Berkas tersimpan di `public/uploads/` dengan batas ukuran maksimal 2 MB (format JPG, PNG, WebP, GIF).
- Jika menu tidak memiliki foto, sistem menampilkan ikon placeholder bentuk geometris khas BludFood (`/assets/placeholder.svg`).

### 5. Mengatur PIN Penjual (Admin Protection)
Buka berkas `.env`:
```env
ADMIN_PIN=1234
```
- Operasi tulis (Tambah, Ubah, Hapus, dan Centang Habis) pada Halaman Penjual dilindungi oleh PIN ini.
- Saat pertama kali melakukan aksi di halaman penjual, browser akan meminta PIN sekali per sesi.
- Jika `ADMIN_PIN=` dikosongkan di `.env`, proteksi PIN dinonaktifkan secara otomatis.
