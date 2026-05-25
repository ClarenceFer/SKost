// controllers/admin.controller.js
const pool = require('../config/database');

// Get all unit sewa (admin only)
const getAllUnitSewa = async (req, res) => {
  try {
    const [result] = await pool.query(`
      SELECT us.*, p.nama_pengguna as nama_penyewa, p.email as email_penyewa
      FROM unit_sewa us
      LEFT JOIN pengguna p ON us.id_pengguna = p.id_pengguna
      ORDER BY COALESCE(us.tanggal_mulai_sewa, us.tanggal_dibuat, '1970-01-01'::date) DESC
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching unit sewa:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Create unit sewa (admin only)
const createUnitSewa = async (req, res) => {
  try {
    const { nomor_kamar, nama_unit, lantai, tipe_kamar, luas_kamar, harga_sewa, fasilitas, status_unit, foto_unit, deskripsi } = req.body;
    const [result] = await pool.query(`
      INSERT INTO unit_sewa (nomor_kamar, nama_unit, lantai, tipe_kamar, luas_kamar, harga_sewa, fasilitas, status_unit, foto_unit, deskripsi)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      RETURNING *
    `, [nomor_kamar, nama_unit, lantai, tipe_kamar, luas_kamar, harga_sewa, fasilitas, status_unit, foto_unit, deskripsi]);
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating unit sewa:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Update unit sewa status (admin only)
const updateUnitSewaStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status_unit } = req.body;
    const [result] = await pool.query(`
      UPDATE unit_sewa SET status_unit = ? WHERE id_unit_sewa = ? RETURNING *
    `, [status_unit, id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Unit sewa not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating unit sewa:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getAllUnitSewa,
  createUnitSewa,
  updateUnitSewaStatus
};

