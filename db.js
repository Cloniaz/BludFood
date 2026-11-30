const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const fs = require('node:fs');

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DEFAULT_DB_PATH = path.join(DATA_DIR, 'kantin.db');

function createDb(dbPath = DEFAULT_DB_PATH) {
  const db = new DatabaseSync(dbPath);
  
  // Enable WAL mode for better concurrency
  db.exec('PRAGMA journal_mode = WAL;');
  
  db.exec(`
    CREATE TABLE IF NOT EXISTS menu (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nama TEXT NOT NULL,
      kategori TEXT NOT NULL CHECK(kategori IN ('Makanan', 'Minuman', 'Camilan')),
      harga INTEGER NOT NULL CHECK(harga > 0),
      diskon INTEGER NOT NULL DEFAULT 0 CHECK(diskon >= 0 AND diskon <= 90),
      laris INTEGER NOT NULL DEFAULT 0 CHECK(laris IN (0, 1)),
      habis INTEGER NOT NULL DEFAULT 0 CHECK(habis IN (0, 1)),
      foto TEXT DEFAULT '',
      dibuat TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
  `);
  
  return db;
}

const defaultDb = createDb();

module.exports = {
  db: defaultDb,
  createDb,
  DEFAULT_DB_PATH
};
