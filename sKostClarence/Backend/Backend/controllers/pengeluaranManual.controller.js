// controllers/pengeluaranManual.controller.js
const pool = require('../config/database');

// Get pengeluaran manual by kos
const getPengeluaranManualByKos = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];
    
    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    // Get user info
    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userResult[0].id_pengguna;

    // Verify user is owner or pengelola of the kos
    const [kosResult] = await pool.query(
      'SELECT id_pemilik, status_verifikasi FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosResult.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    if (kosResult[0].status_verifikasi !== 'approved') {
      return res.status(403).json({ message: 'Kos belum diverifikasi' });
    }

    const isOwner = kosResult[0].id_pemilik === id_pengguna;
    
    const [pengelolaCheck] = await pool.query(
      `SELECT id_pengguna FROM tenaga_kos 
       WHERE id_pendaftaran = ? AND id_pengguna = ? AND peran = 'pengelola'`,
      [id_pendaftaran, id_pengguna]
    );
    const isPengelola = pengelolaCheck.length > 0;

    if (!isOwner && !isPengelola) {
      return res.status(403).json({ message: 'Akses ditolak. Anda bukan pemilik atau pengelola kos ini.' });
    }

    const [result] = await pool.query(
      `SELECT * FROM pengeluaran_manual 
       WHERE id_pendaftaran = ? 
       ORDER BY tanggal DESC, created_at DESC`,
      [id_pendaftaran]
    );

    res.status(200).json(result);
  } catch (error) {
    console.error('Get pengeluaran manual by kos error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// Create pengeluaran manual
const createPengeluaranManual = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const { id_pendaftaran, kategori, deskripsi, jumlah, tanggal } = req.body;
    
    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    if (!id_pendaftaran || !kategori || !jumlah) {
      return res.status(400).json({ message: 'id_pendaftaran, kategori, dan jumlah wajib diisi' });
    }

    // Get user info
    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userResult[0].id_pengguna;

    // Verify user is owner or pengelola of the kos
    const [kosResult] = await pool.query(
      'SELECT id_pemilik, status_verifikasi FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosResult.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    if (kosResult[0].status_verifikasi !== 'approved') {
      return res.status(403).json({ message: 'Kos belum diverifikasi' });
    }

    const isOwner = kosResult[0].id_pemilik === id_pengguna;
    
    const [pengelolaCheck] = await pool.query(
      `SELECT id_pengguna FROM tenaga_kos 
       WHERE id_pendaftaran = ? AND id_pengguna = ? AND peran = 'pengelola'`,
      [id_pendaftaran, id_pengguna]
    );
    const isPengelola = pengelolaCheck.length > 0;

    if (!isOwner && !isPengelola) {
      return res.status(403).json({ message: 'Akses ditolak. Anda bukan pemilik atau pengelola kos ini.' });
    }

    const [insertResult] = await pool.query(
      `INSERT INTO pengeluaran_manual (id_pendaftaran, kategori, deskripsi, jumlah, tanggal)
       VALUES (?, ?, ?, ?, ?)`,
      [id_pendaftaran, kategori, deskripsi || null, parseFloat(jumlah), tanggal || new Date().toISOString().split('T')[0]]
    );

    // MySQL tidak mendukung RETURNING *, jadi kita perlu SELECT terpisah
    const newId = insertResult.insertId;
    const [newPengeluaran] = await pool.query(
      `SELECT * FROM pengeluaran_manual WHERE id_pengeluaran = ?`,
      [newId]
    );

    res.status(201).json({ message: 'Pengeluaran manual berhasil ditambahkan', data: newPengeluaran[0] });
  } catch (error) {
    console.error('Create pengeluaran manual error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// Update pengeluaran manual
const updatePengeluaranManual = async (req, res) => {
  try {
    const { id } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const { kategori, deskripsi, jumlah, tanggal } = req.body;
    
    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    // Get user info
    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userResult[0].id_pengguna;

    // Get pengeluaran info
    const [pengeluaranResult] = await pool.query(
      `SELECT pm.*, pk.id_pemilik 
       FROM pengeluaran_manual pm
       JOIN pendaftaran_kos pk ON pm.id_pendaftaran = pk.id_pendaftaran
       WHERE pm.id_pengeluaran = ?`,
      [id]
    );

    if (pengeluaranResult.length === 0) {
      return res.status(404).json({ message: 'Pengeluaran tidak ditemukan' });
    }

    const pengeluaran = pengeluaranResult[0];

    // Check if user is owner or pengelola
    const isOwner = pengeluaran.id_pemilik === id_pengguna;
    
    const [pengelolaCheck] = await pool.query(
      `SELECT id_pengguna FROM tenaga_kos 
       WHERE id_pendaftaran = ? AND id_pengguna = ? AND peran = 'pengelola'`,
      [pengeluaran.id_pendaftaran, id_pengguna]
    );
    const isPengelola = pengelolaCheck.length > 0;

    if (!isOwner && !isPengelola) {
      return res.status(403).json({ message: 'Akses ditolak. Anda bukan pemilik atau pengelola kos ini.' });
    }

    const updateFields = [];
    const updateValues = [];

    if (kategori !== undefined) {
      updateFields.push(`kategori = ?`);
      updateValues.push(kategori);
    }
    if (deskripsi !== undefined) {
      updateFields.push(`deskripsi = ?`);
      updateValues.push(deskripsi || null);
    }
    if (jumlah !== undefined) {
      updateFields.push(`jumlah = ?`);
      updateValues.push(parseFloat(jumlah));
    }
    if (tanggal !== undefined) {
      updateFields.push(`tanggal = ?`);
      updateValues.push(tanggal);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'Tidak ada field yang diupdate' });
    }

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    updateValues.push(id);

    const [updateResult] = await pool.query(
      `UPDATE pengeluaran_manual 
       SET ${updateFields.join(', ')}
       WHERE id_pengeluaran = ?`,
      updateValues
    );

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ message: 'Pengeluaran tidak ditemukan' });
    }

    // MySQL tidak mendukung RETURNING *, jadi kita perlu SELECT terpisah
    const [updatedPengeluaran] = await pool.query(
      `SELECT * FROM pengeluaran_manual WHERE id_pengeluaran = ?`,
      [id]
    );

    res.status(200).json({ message: 'Pengeluaran manual berhasil diupdate', data: updatedPengeluaran[0] });
  } catch (error) {
    console.error('Update pengeluaran manual error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// Delete pengeluaran manual
const deletePengeluaranManual = async (req, res) => {
  try {
    const { id } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];
    
    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    // Get user info
    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userResult[0].id_pengguna;

    // Get pengeluaran info
    const [pengeluaranResult] = await pool.query(
      `SELECT pm.*, pk.id_pemilik 
       FROM pengeluaran_manual pm
       JOIN pendaftaran_kos pk ON pm.id_pendaftaran = pk.id_pendaftaran
       WHERE pm.id_pengeluaran = ?`,
      [id]
    );

    if (pengeluaranResult.length === 0) {
      return res.status(404).json({ message: 'Pengeluaran tidak ditemukan' });
    }

    const pengeluaran = pengeluaranResult[0];

    // Check if user is owner or pengelola
    const isOwner = pengeluaran.id_pemilik === id_pengguna;
    
    const [pengelolaCheck] = await pool.query(
      `SELECT id_pengguna FROM tenaga_kos 
       WHERE id_pendaftaran = ? AND id_pengguna = ? AND peran = 'pengelola'`,
      [pengeluaran.id_pendaftaran, id_pengguna]
    );
    const isPengelola = pengelolaCheck.length > 0;

    if (!isOwner && !isPengelola) {
      return res.status(403).json({ message: 'Akses ditolak. Anda bukan pemilik atau pengelola kos ini.' });
    }

    const [deleteResult] = await pool.query('DELETE FROM pengeluaran_manual WHERE id_pengeluaran = ?', [id]);

    if (deleteResult.affectedRows === 0) {
      return res.status(404).json({ message: 'Pengeluaran tidak ditemukan' });
    }

    res.status(200).json({ message: 'Pengeluaran manual berhasil dihapus' });
  } catch (error) {
    console.error('Delete pengeluaran manual error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

module.exports = {
  getPengeluaranManualByKos,
  createPengeluaranManual,
  updatePengeluaranManual,
  deletePengeluaranManual
};

