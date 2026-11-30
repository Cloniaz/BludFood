/**
 * Format angka rupiah: "Rp. 10.000"
 * @param {number} amount
 * @returns {string}
 */
export function formatRupiah(amount) {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return 'Rp. 0';
  }
  const formatted = Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `Rp. ${formatted}`;
}

/**
 * Hitung harga akhir setelah diskon: harga * (1 - diskon/100)
 * @param {number} harga
 * @param {number} diskon
 * @returns {number}
 */
export function hitungHargaAkhir(harga, diskon = 0) {
  if (!diskon || diskon <= 0) return harga;
  const potongan = (harga * diskon) / 100;
  return Math.round(harga - potongan);
}

/**
 * Buat pesan WhatsApp sesuai format standar
 * @param {string} namaKelas
 * @param {Array<{nama: string, jumlah: number, subtotal: number}>} items
 * @param {number} total
 * @returns {string}
 */
export function buildWhatsAppMessage(namaKelas, items, total) {
  let text = `Halo Kantin, saya mau pesan:\nNama: ${namaKelas}\n\n`;
  
  items.forEach((item, index) => {
    text += `${index + 1}. ${item.nama} x${item.jumlah} = ${formatRupiah(item.subtotal)}\n`;
  });
  
  text += `\nTotal: ${formatRupiah(total)}\nTerima kasih!`;
  return text;
}
