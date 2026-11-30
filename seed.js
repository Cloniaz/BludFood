const { db } = require('./db');

function seed(database = db) {
  const countStmt = database.prepare('SELECT COUNT(*) as count FROM menu');
  const countRow = countStmt.get();
  
  if (countRow && countRow.count > 0) {
    console.log(`Database already has ${countRow.count} menu items. Resetting or keeping? Clearing to ensure fresh 8 seeds...`);
    database.exec('DELETE FROM menu;');
  }

  const insert = database.prepare(`
    INSERT INTO menu (nama, kategori, harga, diskon, laris, habis, foto)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  /*
    Seed 8 menu awal:
    - Mie Goreng 10.000 (Makanan) - diskon 15% (sesuai desain hal 1 badge 15% Off)
    - Nasi Goreng 12.000 (Makanan) - Paling Laris (sesuai hal 1 badge Paling Laris!)
    - Ayam Geprek 13.000 (Makanan)
    - Bakso 10.000 (Makanan)
    - Es Teh 4.000 (Minuman)
    - Jus Jeruk 7.000 (Minuman)
    - Risol 3.000 (Camilan)
    - Pisang Goreng 2.000 (Camilan)
  */
  const items = [
    { nama: 'Mie Goreng', kategori: 'Makanan', harga: 10000, diskon: 15, laris: 0, habis: 0, foto: '/assets/menu/mie-goreng.jpg' },
    { nama: 'Nasi Goreng', kategori: 'Makanan', harga: 12000, diskon: 0, laris: 1, habis: 0, foto: '/assets/menu/nasi-goreng.jpg' },
    { nama: 'Ayam Geprek', kategori: 'Makanan', harga: 13000, diskon: 0, laris: 0, habis: 0, foto: '/assets/menu/ayam-geprek.jpg' },
    { nama: 'Bakso', kategori: 'Makanan', harga: 10000, diskon: 0, laris: 0, habis: 0, foto: '/assets/menu/bakso.jpg' },
    { nama: 'Es Teh', kategori: 'Minuman', harga: 4000, diskon: 0, laris: 0, habis: 0, foto: '/assets/menu/es-teh.jpg' },
    { nama: 'Jus Jeruk', kategori: 'Minuman', harga: 7000, diskon: 0, laris: 0, habis: 0, foto: '/assets/menu/jus-jeruk.jpg' },
    { nama: 'Risol', kategori: 'Camilan', harga: 3000, diskon: 0, laris: 0, habis: 0, foto: '' },
    { nama: 'Pisang Goreng', kategori: 'Camilan', harga: 2000, diskon: 0, laris: 0, habis: 0, foto: '' },
  ];

  for (const item of items) {
    insert.run(item.nama, item.kategori, item.harga, item.diskon, item.laris, item.habis, item.foto);
  }

  console.log(`Successfully seeded ${items.length} initial menu items.`);
}

if (require.main === module) {
  seed();
}

module.exports = { seed };
