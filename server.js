require('dotenv').config();
const express = require('express');
const path = require('node:path');
const fs = require('node:fs');
const multer = require('multer');
const { db: defaultDb } = require('./db');

function createApp(database = defaultDb) {
  const app = express();

  // Middleware JSON & Form Data
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Static files
  app.use(express.static(path.join(__dirname, 'public')));
  app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')));

  // Multer config for image upload
  const uploadsDir = path.join(__dirname, 'public', 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, 'menu-' + uniqueSuffix + ext);
    }
  });

  const upload = multer({
    storage,
    limits: { fileSize: 2 * 1024 * 1024 }, // Max 2MB
    fileFilter: (req, file, cb) => {
      const allowed = /jpeg|jpg|png|webp|gif/;
      const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
      const mime = file.mimetype.toLowerCase();
      if (allowed.test(ext) && (mime.startsWith('image/') || mime === 'application/octet-stream')) {
        return cb(null, true);
      }
      cb(new Error('Hanya berkas gambar (JPG, PNG, WebP, GIF) dengan ukuran maks 2 MB yang diperbolehkan!'));
    }
  });

  // Admin PIN Protection Middleware
  const requireAdminPin = (req, res, next) => {
    const adminPin = process.env.ADMIN_PIN;
    if (!adminPin || adminPin.trim() === '') {
      return next(); // Proteksi nonaktif jika ADMIN_PIN kosong
    }

    const clientPin = req.headers['x-admin-pin'] || req.headers['admin-pin'];
    if (!clientPin || clientPin !== adminPin) {
      return res.status(401).json({ error: 'PIN Penjual tidak valid atau tidak disediakan' });
    }
    next();
  };

  // Helper validation
  const validateMenuInput = (body) => {
    const errors = [];
    const nama = (body.nama || '').trim();
    const kategori = (body.kategori || '').trim();
    const harga = Number(body.harga);
    const diskon = body.diskon !== undefined && body.diskon !== '' ? Number(body.diskon) : 0;
    const laris = body.laris === '1' || body.laris === 1 || body.laris === true || body.laris === 'true' ? 1 : 0;
    const habis = body.habis === '1' || body.habis === 1 || body.habis === true || body.habis === 'true' ? 1 : 0;

    if (!nama) {
      errors.push('Nama menu wajib diisi.');
    }
    if (!['Makanan', 'Minuman', 'Camilan'].includes(kategori)) {
      errors.push('Kategori harus salah satu dari: Makanan, Minuman, Camilan.');
    }
    if (isNaN(harga) || !Number.isInteger(harga) || harga <= 0) {
      errors.push('Harga harus berupa bilangan bulat lebih dari 0.');
    }
    if (isNaN(diskon) || diskon < 0 || diskon > 90) {
      errors.push('Diskon harus bernilai antara 0 sampai 90%.');
    }

    return {
      isValid: errors.length === 0,
      errors,
      data: { nama, kategori, harga, diskon, laris, habis }
    };
  };

  // REST API Endpoints

  // GET /api/menu
  app.get('/api/menu', (req, res) => {
    try {
      const stmt = database.prepare('SELECT * FROM menu ORDER BY id ASC');
      const rows = stmt.all();
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET /api/menu/:id
  app.get('/api/menu/:id', (req, res) => {
    try {
      const stmt = database.prepare('SELECT * FROM menu WHERE id = ?');
      const row = stmt.get(req.params.id);
      if (!row) {
        return res.status(404).json({ error: 'Menu tidak ditemukan' });
      }
      res.json(row);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Multer error handling wrapper for POST & PUT
  const handleUpload = (req, res, next) => {
    upload.single('foto')(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ error: 'Ukuran foto maksimal 2 MB!' });
        }
        return res.status(400).json({ error: err.message });
      } else if (err) {
        return res.status(400).json({ error: err.message });
      }
      next();
    });
  };

  // POST /api/menu (multipart / json, foto opsional)
  app.post('/api/menu', requireAdminPin, handleUpload, (req, res) => {
    try {
      const validation = validateMenuInput(req.body);
      if (!validation.isValid) {
        if (req.file) {
          try { fs.unlinkSync(req.file.path); } catch (e) {}
        }
        return res.status(400).json({ error: validation.errors.join(' ') });
      }

      const { nama, kategori, harga, diskon, laris, habis } = validation.data;
      const foto = req.file ? `/uploads/${req.file.filename}` : (req.body.foto || '');

      const stmt = database.prepare(`
        INSERT INTO menu (nama, kategori, harga, diskon, laris, habis, foto)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);
      const info = stmt.run(nama, kategori, harga, diskon, laris, habis, foto);

      const created = database.prepare('SELECT * FROM menu WHERE id = ?').get(info.lastInsertRowid);
      res.status(201).json(created);
    } catch (err) {
      if (req.file) {
        try { fs.unlinkSync(req.file.path); } catch (e) {}
      }
      res.status(500).json({ error: err.message });
    }
  });

  // PUT /api/menu/:id
  app.put('/api/menu/:id', requireAdminPin, handleUpload, (req, res) => {
    try {
      const id = req.params.id;
      const existing = database.prepare('SELECT * FROM menu WHERE id = ?').get(id);
      if (!existing) {
        if (req.file) {
          try { fs.unlinkSync(req.file.path); } catch (e) {}
        }
        return res.status(404).json({ error: 'Menu tidak ditemukan' });
      }

      const validation = validateMenuInput(req.body);
      if (!validation.isValid) {
        if (req.file) {
          try { fs.unlinkSync(req.file.path); } catch (e) {}
        }
        return res.status(400).json({ error: validation.errors.join(' ') });
      }

      const { nama, kategori, harga, diskon, laris, habis } = validation.data;
      let foto = existing.foto;
      if (req.file) {
        foto = `/uploads/${req.file.filename}`;
      } else if (req.body.foto !== undefined) {
        foto = req.body.foto;
      }

      const stmt = database.prepare(`
        UPDATE menu 
        SET nama = ?, kategori = ?, harga = ?, diskon = ?, laris = ?, habis = ?, foto = ?
        WHERE id = ?
      `);
      stmt.run(nama, kategori, harga, diskon, laris, habis, foto, id);

      const updated = database.prepare('SELECT * FROM menu WHERE id = ?').get(id);
      res.json(updated);
    } catch (err) {
      if (req.file) {
        try { fs.unlinkSync(req.file.path); } catch (e) {}
      }
      res.status(500).json({ error: err.message });
    }
  });

  // PATCH /api/menu/:id/habis (Toggle status habis)
  app.patch('/api/menu/:id/habis', requireAdminPin, (req, res) => {
    try {
      const id = req.params.id;
      const existing = database.prepare('SELECT * FROM menu WHERE id = ?').get(id);
      if (!existing) {
        return res.status(404).json({ error: 'Menu tidak ditemukan' });
      }

      let newHabis;
      if (req.body && req.body.habis !== undefined) {
        newHabis = req.body.habis ? 1 : 0;
      } else {
        newHabis = existing.habis === 1 ? 0 : 1;
      }

      database.prepare('UPDATE menu SET habis = ? WHERE id = ?').run(newHabis, id);
      const updated = database.prepare('SELECT * FROM menu WHERE id = ?').get(id);
      res.json(updated);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE /api/menu/:id
  app.delete('/api/menu/:id', requireAdminPin, (req, res) => {
    try {
      const id = req.params.id;
      const existing = database.prepare('SELECT * FROM menu WHERE id = ?').get(id);
      if (!existing) {
        return res.status(404).json({ error: 'Menu tidak ditemukan' });
      }

      database.prepare('DELETE FROM menu WHERE id = ?').run(id);

      // Jika ada file upload lama, hapus berkas jika berada di uploads
      if (existing.foto && existing.foto.startsWith('/uploads/')) {
        const filePath = path.join(__dirname, 'public', existing.foto);
        if (fs.existsSync(filePath)) {
          try { fs.unlinkSync(filePath); } catch (e) {}
        }
      }

      res.json({ message: 'Menu berhasil dihapus', id: Number(id) });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // Routing fallback untuk SPA / penjual
  app.get('/penjual', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'penjual.html'));
  });

  return app;
}

if (require.main === module) {
  const app = createApp();
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`BludFood Server running at http://localhost:${PORT}`);
  });
}

module.exports = { createApp };
