// routes/pengguna.routes.js
const express = require('express');
const router = express.Router();
const penggunaController = require('../controllers/pengguna.controller');
const pool = require('../config/database');

// Migration routes (harus sebelum route lainnya)
router.get('/migration/check-terdaftar-oleh-pemilik', async (req, res) => {
  try {
    const checkColumn = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'pengguna' AND column_name = 'terdaftar_oleh_pemilik'
    `);

    if (checkColumn.rows.length > 0) {
      const countResult = await pool.query(`
        SELECT COUNT(*) as total 
        FROM pengguna 
        WHERE terdaftar_oleh_pemilik = true
      `);
      res.json({ 
        exists: true, 
        message: 'Kolom terdaftar_oleh_pemilik sudah ada',
        total_terdaftar: countResult.rows[0].total
      });
    } else {
      res.json({ 
        exists: false, 
        message: 'Kolom terdaftar_oleh_pemilik belum ada. Jalankan POST /api/migration/add-terdaftar-oleh-pemilik untuk menambahkan.'
      });
    }
  } catch (error) {
    console.error('Error checking column:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

router.post('/migration/add-terdaftar-oleh-pemilik', async (req, res) => {
  try {
    const checkColumn = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'pengguna' AND column_name = 'terdaftar_oleh_pemilik'
    `);

    if (checkColumn.rows.length > 0) {
      return res.json({ message: 'Kolom terdaftar_oleh_pemilik sudah ada' });
    }

    await pool.query(`
      ALTER TABLE pengguna 
      ADD COLUMN terdaftar_oleh_pemilik BOOLEAN DEFAULT false
    `);

    res.json({ message: 'Kolom terdaftar_oleh_pemilik berhasil ditambahkan' });
  } catch (error) {
    console.error('Error adding column:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// Migration: Change foto_profile from VARCHAR to TEXT
router.get('/migration/check-foto-profile-type', async (req, res) => {
  try {
    const checkColumn = await pool.query(`
      SELECT data_type, character_maximum_length
      FROM information_schema.columns
      WHERE table_name = 'pengguna' AND column_name = 'foto_profile'
    `);

    if (checkColumn.rows.length === 0) {
      return res.json({ 
        exists: false,
        message: 'Kolom foto_profile tidak ditemukan'
      });
    }

    const currentType = checkColumn.rows[0].data_type;
    const maxLength = checkColumn.rows[0].character_maximum_length;

    res.json({ 
      exists: true,
      current_type: currentType,
      max_length: maxLength,
      needs_migration: currentType === 'character varying' && maxLength !== null,
      message: currentType === 'text' 
        ? 'Kolom foto_profile sudah bertipe TEXT' 
        : `Kolom foto_profile bertipe ${currentType}${maxLength ? `(${maxLength})` : ''}. Jalankan POST /api/pengguna/migration/change-foto-profile-to-text untuk mengubah ke TEXT.`
    });
  } catch (error) {
    console.error('Error checking foto_profile type:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

router.post('/migration/change-foto-profile-to-text', async (req, res) => {
  try {
    // Check current data type
    const checkColumn = await pool.query(`
      SELECT data_type, character_maximum_length
      FROM information_schema.columns
      WHERE table_name = 'pengguna' AND column_name = 'foto_profile'
    `);

    if (checkColumn.rows.length === 0) {
      // If column doesn't exist, create it as TEXT
      await pool.query(`
        ALTER TABLE pengguna 
        ADD COLUMN foto_profile TEXT
      `);
      return res.json({ message: 'Kolom foto_profile berhasil ditambahkan sebagai TEXT' });
    }

    const currentType = checkColumn.rows[0].data_type;
    const maxLength = checkColumn.rows[0].character_maximum_length;

    if (currentType === 'text') {
      return res.json({ message: 'Kolom foto_profile sudah bertipe TEXT' });
    }

    // Change from VARCHAR to TEXT
    await pool.query(`
      ALTER TABLE pengguna 
      ALTER COLUMN foto_profile TYPE TEXT
    `);

    res.json({ message: 'Kolom foto_profile berhasil diubah dari VARCHAR ke TEXT' });
  } catch (error) {
    console.error('Error changing foto_profile to TEXT:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
});

// Routes (harus setelah migration routes)
router.get('/penyewa-terdaftar', penggunaController.getPenyewaTerdaftar);
router.get('/role/:role', penggunaController.getPenggunaByRole);
router.get('/:id', penggunaController.getPenggunaById);
router.get('/', penggunaController.getAllPengguna);
router.post('/', penggunaController.createPengguna);
router.put('/:id', penggunaController.updatePengguna);
router.patch('/:id/password', penggunaController.updatePassword);
router.delete('/:id', penggunaController.deletePengguna);

module.exports = router;

