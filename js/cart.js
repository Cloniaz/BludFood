import { formatRupiah, hitungHargaAkhir } from './format.js';

const STORAGE_KEY = 'bludfood_cart';

export class Cart {
  constructor(onChange) {
    this.onChange = onChange || (() => {});
    this.items = this.load();
  }

  load() {
    try {
      const data = sessionStorage.getItem(STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  }

  save() {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(this.items));
    } catch (e) {}
    this.onChange(this);
  }

  addItem(menuItem) {
    if (menuItem.habis) return;

    const finalPrice = hitungHargaAkhir(menuItem.harga, menuItem.diskon);
    const existing = this.items.find(item => item.id === menuItem.id);

    if (existing) {
      existing.jumlah += 1;
      existing.subtotal = existing.jumlah * existing.hargaFinal;
    } else {
      this.items.push({
        id: menuItem.id,
        nama: menuItem.nama,
        hargaOriginal: menuItem.harga,
        diskon: menuItem.diskon || 0,
        hargaFinal: finalPrice,
        jumlah: 1,
        subtotal: finalPrice
      });
    }

    this.save();
  }

  updateQty(id, delta) {
    const itemIndex = this.items.findIndex(item => item.id === id);
    if (itemIndex === -1) return;

    const item = this.items[itemIndex];
    item.jumlah += delta;

    if (item.jumlah <= 0) {
      this.items.splice(itemIndex, 1);
    } else {
      item.subtotal = item.jumlah * item.hargaFinal;
    }

    this.save();
  }

  getTotal() {
    return this.items.reduce((sum, item) => sum + item.subtotal, 0);
  }

  getTotalCount() {
    return this.items.reduce((sum, item) => sum + item.jumlah, 0);
  }

  clear() {
    this.items = [];
    this.save();
  }

  /**
   * Sinkronkan keranjang dengan data menu terbaru dari database:
   * Keluarkan item yang sudah dihapus atau berstatus habis
   */
  syncWithMenu(currentMenuList) {
    const menuMap = new Map(currentMenuList.map(m => [m.id, m]));
    let changed = false;

    this.items = this.items.filter(item => {
      const live = menuMap.get(item.id);
      if (!live || live.habis) {
        changed = true;
        return false;
      }
      // Update data harga terbaru jika ada perubahan harga/diskon
      const currentFinalPrice = hitungHargaAkhir(live.harga, live.diskon);
      if (item.hargaFinal !== currentFinalPrice || item.nama !== live.nama) {
        item.nama = live.nama;
        item.hargaFinal = currentFinalPrice;
        item.subtotal = item.jumlah * currentFinalPrice;
        changed = true;
      }
      return true;
    });

    if (changed) {
      this.save();
    }
  }
}
