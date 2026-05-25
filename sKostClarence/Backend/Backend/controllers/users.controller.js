// controllers/users.controller.js
const pool = require('../config/database');

// Get all users
const getAllUsers = async (req, res) => {
  try {
    const query = `
      SELECT id_pengguna, nama_pengguna, role, email, nomor_telepon, 
             foto_profile, login_tipe, tanggal_daftar
      FROM pengguna
      ORDER BY tanggal_daftar DESC
    `;
    const [rows] = await pool.query(query);
    res.status(200).json({
      message: 'Data pengguna berhasil diambil',
      users: rows
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server' });
  }
};

// Get user by ID
const getUserById = async (req, res) => {
  const { id } = req.params;
  try {
    const query = `
      SELECT id_pengguna, nama_pengguna, role, email, nomor_telepon, 
             foto_profile, login_tipe, tanggal_daftar
      FROM pengguna
      WHERE id_pengguna = ?
    `;
    const [rows] = await pool.query(query, [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan' });
    }
    
    res.status(200).json({
      message: 'Data pengguna berhasil diambil',
      user: rows[0]
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan pada server' });
  }
};

// Update user
const updateUser = async (req, res) => {
  const userId = req.params.id;
  const { nama_pengguna, email, nomor_telepon, password, role } = req.body;

  if (!nama_pengguna || !email) {
    return res.status(400).json({ message: 'Nama dan email wajib diisi!' });
  }

  // Validate role if provided
  const allowedRoles = ['admin', 'pemilik', 'penyewa', 'pengelola'];
  if (role && !allowedRoles.includes(role)) {
    return res.status(400).json({ message: 'Role tidak valid. Role yang diperbolehkan: admin, pemilik, penyewa, pengelola' });
  }

  try {
    let queryText;
    let queryValues;

    // Build dynamic query based on provided fields
    const updateFields = [];
    const updateValues = [];

    updateFields.push('nama_pengguna = ?');
    updateValues.push(nama_pengguna);

    updateFields.push('email = ?');
    updateValues.push(email);

    if (nomor_telepon !== undefined) {
      updateFields.push('nomor_telepon = ?');
      updateValues.push(nomor_telepon || null);
    }

    if (role !== undefined) {
      updateFields.push('role = ?');
      updateValues.push(role);
    }

    if (password && password.trim() !== '') {
      updateFields.push('password = ?');
      updateValues.push(password);
    }

    updateValues.push(userId);

    queryText = `UPDATE pengguna SET ${updateFields.join(', ')} WHERE id_pengguna = ?`;

    const [result] = await pool.query(queryText, updateValues);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan' });
    }

    // Get updated user data
    const [updatedRows] = await pool.query(
      'SELECT id_pengguna, nama_pengguna, role, email, nomor_telepon, foto_profile, login_tipe, tanggal_daftar FROM pengguna WHERE id_pengguna = ?',
      [userId]
    );

    res.status(200).json({
      message: 'Data pengguna berhasil diupdate',
      user: updatedRows[0]
    });
  } catch (error) {
    console.error('Update user error:', error);
    
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Email sudah digunakan oleh pengguna lain' });
    }

    res.status(500).json({ message: 'Terjadi kesalahan pada server', error: error.message });
  }
};

// Delete user
const deleteUser = async (req, res) => {
  const { id } = req.params;
  try {
    // Get user data before deletion
    const [userRows] = await pool.query(
      'SELECT id_pengguna, nama_pengguna, email FROM pengguna WHERE id_pengguna = ?',
      [id]
    );

    if (userRows.length === 0) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan' });
    }

    const userData = userRows[0];

    // Delete user
    const [result] = await pool.query('DELETE FROM pengguna WHERE id_pengguna = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Pengguna tidak ditemukan' });
    }

    res.status(200).json({
      message: 'Pengguna berhasil dihapus',
      user: userData
    });
  } catch (error) {
    console.error('Delete user error:', error);
    
    if (error.code === 'ER_ROW_IS_REFERENCED_2' || error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ message: 'Tidak dapat menghapus pengguna karena masih memiliki data terkait' });
    }

    res.status(500).json({ message: 'Terjadi kesalahan pada server' });
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser
};

