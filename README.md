# BludFood - Aplikasi Pemesanan Makanan Kantin Sekolah (Vercel Ready)

Aplikasi web pemesanan makanan kantin sekolah responsif, modern, dan **siap langsung di-deploy ke Vercel tanpa konfigurasi database server!**

---

## 🚀 Cara Deploy ke Vercel

1. **Deploy via GitHub / Git**:
   - Push repository ini ke GitHub / GitLab.
   - Buka dashboard [Vercel](https://vercel.com) -> **Add New Project**.
   - Pilih repository Anda dan klik **Deploy**.
   - Vercel akan otomatis membaca berkas `vercel.json` dan menyajikan website secara instan!

2. **Deploy via Vercel CLI**:
   ```bash
   npx vercel
   ```

---

## 💻 Cara Menjalankan Secara Lokal

```bash
# Jalankan server lokal
npm start
```
Buka browser:
- 🏠 **Halaman Siswa (Pesan Makanan):** [http://localhost:3000](http://localhost:3000)
- 🛠️ **Halaman Penjual (Admin Kantin):** [http://localhost:3000/penjual](http://localhost:3000/penjual)

---

## ✨ Fitur & Arsitektur Tanpa Database Server

Website ini telah disesuaikan agar **tidak bergantung pada SQLite/server backend**, sehingga 100% aman dan kompatibel dengan hosting statis / serverless Vercel:

1. **Data Menu Tetap Lengkap**:
   - Menu awal default (Mie Goreng, Nasi Goreng, Ayam Geprek, Bakso, Es Teh, Jus Jeruk, Risol, Pisang Goreng) sudah tersimpan di `js/api.js`.
   - Foto menu lengkap dengan badge diskon (*15% Off*) dan badge miring (*Paling Laris!*).
2. **Fitur Halaman Penjual Tetap Aktif**:
   - Menambah menu baru, mengedit menu, menghapus menu, dan centang status **Habis** tetap berfungsi penuh menggunakan penyimpanan `localStorage` di browser.
   - Unggah foto di formulir penjual mendukung upload gambar langsung (Base64) tanpa memerlukan folder storage backend.
3. **Pemesanan WhatsApp & Keranjang**:
   - Keranjang belanja real-time, kalkulasi otomatis, dan tombol "Pesan Sekarang" yang langsung membuka WhatsApp dengan format pesan resmi ke `62895321617010`.
