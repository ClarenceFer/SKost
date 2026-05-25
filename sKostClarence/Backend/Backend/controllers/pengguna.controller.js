// controllers/pengguna.controller.js
const pool = require('../config/database');

// Get all pengguna
const getAllPengguna = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        id_pengguna,
        nama_pengguna,
        role,
        email,
        nomor_telepon,
        foto_profile,
        login_tipe,
        tanggal_daftar
      FROM pengguna
      ORDER BY tanggal_daftar DESC
    `);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching pengguna:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get penyewa terdaftar (hanya yang didaftarkan oleh pemilik)
const getPenyewaTerdaftar = async (req, res) => {
  try {
    // Cek apakah kolom terdaftar_oleh_pemilik ada
    const [checkColumn] = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = DATABASE() 
      AND table_name = 'pengguna' 
      AND column_name = 'terdaftar_oleh_pemilik'
    `);

    let rows;
    if (checkColumn.length > 0) {
      const [result] = await pool.query(
        `SELECT 
          id_pengguna,
          nama_pengguna,
          role,
          email,
          nomor_telepon,
          foto_profile,
          login_tipe,
          tanggal_daftar
        FROM pengguna 
        WHERE role = ? AND terdaftar_oleh_pemilik = true
        ORDER BY tanggal_daftar DESC`,
        ['penyewa']
      );
      rows = result;
    } else {
      rows = [];
    }
    
    res.json(rows || []);
  } catch (error) {
    console.error('Error fetching penyewa terdaftar:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
};

// Get pengguna by role
const getPenggunaByRole = async (req, res) => {
  try {
    const { role } = req.params;
    const [rows] = await pool.query(
      `SELECT 
        id_pengguna,
        nama_pengguna,
        role,
        email,
        nomor_telepon,
        foto_profile,
        login_tipe,
        tanggal_daftar
      FROM pengguna 
      WHERE role = ?
      ORDER BY tanggal_daftar DESC`,
      [role]
    );
    res.json(rows);
  } catch (error) {
    console.error('Error fetching pengguna by role:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get pengguna by ID
const getPenggunaById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(
      `SELECT 
        id_pengguna,
        nama_pengguna,
        role,
        email,
        nomor_telepon,
        foto_profile,
        login_tipe,
        tanggal_daftar
      FROM pengguna 
      WHERE id_pengguna = ?`,
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Pengguna not found' });
    }
    
    res.json(rows[0]);
  } catch (error) {
    console.error('Error fetching pengguna:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Create pengguna
const createPengguna = async (req, res) => {
  try {
    const {
      nama_pengguna,
      role,
      email,
      nomor_telepon,
      foto_profile,
      password,
      login_tipe
    } = req.body;

    // Check if email already exists
    const [checkEmailRows] = await pool.query(
      'SELECT id_pengguna, role FROM pengguna WHERE email = ?',
      [email]
    );

    // Cek apakah kolom terdaftar_oleh_pemilik ada
    const [checkColumn] = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_schema = DATABASE() 
      AND table_name = 'pengguna' 
      AND column_name = 'terdaftar_oleh_pemilik'
    `);

    // Jika email sudah terdaftar dan role adalah penyewa, update terdaftar_oleh_pemilik = true
    if (checkEmailRows.length > 0) {
      const existingUser = checkEmailRows[0];
      
      if (existingUser.role === 'penyewa' && role === 'penyewa') {
        if (checkColumn.length > 0) {
          await pool.query(
            `UPDATE pengguna 
            SET terdaftar_oleh_pemilik = true,
                nama_pengguna = COALESCE(?, nama_pengguna),
                nomor_telepon = COALESCE(?, nomor_telepon)
            WHERE id_pengguna = ?`,
            [nama_pengguna || null, nomor_telepon || null, existingUser.id_pengguna]
          );
          
          // Get updated data
          const [updatedRows] = await pool.query(
            'SELECT id_pengguna, nama_pengguna, role, email, nomor_telepon, foto_profile, login_tipe, tanggal_daftar FROM pengguna WHERE id_pengguna = ?',
            [existingUser.id_pengguna]
          );
          
          return res.status(200).json({ 
            message: 'Penyewa berhasil didaftarkan ke sistem',
            user: updatedRows[0]
          });
        } else {
          await pool.query(
            `UPDATE pengguna 
            SET nama_pengguna = COALESCE(?, nama_pengguna),
                nomor_telepon = COALESCE(?, nomor_telepon)
            WHERE id_pengguna = ?`,
            [nama_pengguna || null, nomor_telepon || null, existingUser.id_pengguna]
          );
          
          // Get updated data
          const [updatedRows] = await pool.query(
            'SELECT id_pengguna, nama_pengguna, role, email, nomor_telepon, foto_profile, login_tipe, tanggal_daftar FROM pengguna WHERE id_pengguna = ?',
            [existingUser.id_pengguna]
          );
          
          return res.status(200).json({ 
            message: 'Penyewa berhasil didaftarkan ke sistem',
            user: updatedRows[0]
          });
        }
      } else {
        return res.status(400).json({ error: 'Email already registered with different role' });
      }
    }

    let insertResult;
    if (checkColumn.length > 0) {
      [insertResult] = await pool.query(
        `INSERT INTO pengguna (
          nama_pengguna, role, email, nomor_telepon,
          foto_profile, password, login_tipe, terdaftar_oleh_pemilik
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [nama_pengguna, role, email, nomor_telepon, foto_profile, password, login_tipe, role === 'penyewa' ? true : false]
      );
    } else {
      [insertResult] = await pool.query(
        `INSERT INTO pengguna (
          nama_pengguna, role, email, nomor_telepon,
          foto_profile, password, login_tipe
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [nama_pengguna, role, email, nomor_telepon, foto_profile, password, login_tipe]
      );
    }

    // Get inserted data
    const [insertedRows] = await pool.query(
      'SELECT id_pengguna, nama_pengguna, role, email, nomor_telepon, foto_profile, login_tipe, tanggal_daftar FROM pengguna WHERE id_pengguna = ?',
      [insertResult.insertId]
    );

    res.status(201).json(insertedRows[0]);
  } catch (error) {
    console.error('Error creating pengguna:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Update pengguna
const updatePengguna = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      nama_pengguna,
      role,
      email,
      nomor_telepon,
      foto_profile,
      login_tipe
    } = req.body;

    const [result] = await pool.query(
      `UPDATE pengguna 
      SET nama_pengguna = ?, role = ?, email = ?, 
          nomor_telepon = ?, foto_profile = ?, login_tipe = ?
      WHERE id_pengguna = ?`,
      [nama_pengguna, role, email, nomor_telepon, foto_profile, login_tipe, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Pengguna not found' });
    }

    // Get updated data
    const [updatedRows] = await pool.query(
      'SELECT id_pengguna, nama_pengguna, role, email, nomor_telepon, foto_profile, login_tipe, tanggal_daftar FROM pengguna WHERE id_pengguna = ?',
      [id]
    );

    res.json(updatedRows[0]);
  } catch (error) {
    console.error('Error updating pengguna:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Update password
const updatePassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { password } = req.body;

    const [result] = await pool.query(
      'UPDATE pengguna SET password = ? WHERE id_pengguna = ?',
      [password, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Pengguna not found' });
    }

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Error updating password:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Delete pengguna
const deletePengguna = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if user exists before deletion
    const [checkRows] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE id_pengguna = ?',
      [id]
    );

    if (checkRows.length === 0) {
      return res.status(404).json({ error: 'Pengguna not found' });
    }

    const [result] = await pool.query(
      'DELETE FROM pengguna WHERE id_pengguna = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Pengguna not found' });
    }

    res.json({ message: 'Pengguna deleted successfully' });
  } catch (error) {
    console.error('Error deleting pengguna:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getAllPengguna,
  getPenyewaTerdaftar,
  getPenggunaByRole,
  getPenggunaById,
  createPengguna,
  updatePengguna,
  updatePassword,
  deletePengguna
};

