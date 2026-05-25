// controllers/dokumentasiKos.controller.js
const pool = require('../config/database');

// Get dokumentasi by kos
const getDokumentasiByKos = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;
    
    const [rows] = await pool.query(
      `SELECT * FROM dokumentasi_kos 
       WHERE id_pendaftaran = ? 
       ORDER BY urutan ASC, created_at ASC`,
      [id_pendaftaran]
    );

    res.status(200).json(rows);
  } catch (error) {
    console.error('Get dokumentasi by kos error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// Create dokumentasi
const createDokumentasi = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const { id_pendaftaran, foto_dokumentasi, deskripsi, urutan } = req.body;
    
    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    if (!id_pendaftaran || !foto_dokumentasi) {
      return res.status(400).json({ message: 'id_pendaftaran dan foto_dokumentasi wajib diisi' });
    }

    // Get user info
    const [userRows] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userRows.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userRows[0].id_pengguna;

    // Verify user is owner or pengelola of the kos
    const [kosRows] = await pool.query(
      'SELECT id_pemilik, status_verifikasi FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosRows.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    if (kosRows[0].status_verifikasi !== 'approved') {
      return res.status(403).json({ message: 'Kos belum diverifikasi' });
    }

    const isOwner = kosRows[0].id_pemilik === id_pengguna;
    
    const [pengelolaRows] = await pool.query(
      `SELECT id_pengguna FROM tenaga_kos 
       WHERE id_pendaftaran = ? AND id_pengguna = ? AND peran = 'pengelola'`,
      [id_pendaftaran, id_pengguna]
    );
    const isPengelola = pengelolaRows.length > 0;

    if (!isOwner && !isPengelola) {
      return res.status(403).json({ message: 'Akses ditolak. Anda bukan pemilik atau pengelola kos ini.' });
    }

    // Get max urutan
    const [maxUrutanRows] = await pool.query(
      'SELECT COALESCE(MAX(urutan), 0) as max_urutan FROM dokumentasi_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );
    const maxUrutan = maxUrutanRows[0]?.max_urutan || 0;

    let insertResult;
    try {
      [insertResult] = await pool.query(
        `INSERT INTO dokumentasi_kos (id_pendaftaran, foto_dokumentasi, deskripsi, urutan)
         VALUES (?, ?, ?, ?)`,
        [id_pendaftaran, foto_dokumentasi, deskripsi || null, urutan !== undefined ? urutan : maxUrutan + 1]
      );
    } catch (insertError) {
      // Handle data too long error for foto_dokumentasi
      if (insertError.code === 'ER_DATA_TOO_LONG' && foto_dokumentasi !== undefined) {
        console.error('Foto dokumentasi terlalu besar untuk kolom. Mencoba memperbaiki kolom...');
        
        // Try to fix the column to LONGTEXT
        try {
          await pool.query(`
            ALTER TABLE dokumentasi_kos 
            MODIFY COLUMN foto_dokumentasi LONGTEXT
          `);
          console.log('Kolom foto_dokumentasi berhasil diperbaiki menjadi LONGTEXT, retrying insert...');
          
          // Retry the insert
          [insertResult] = await pool.query(
            `INSERT INTO dokumentasi_kos (id_pendaftaran, foto_dokumentasi, deskripsi, urutan)
             VALUES (?, ?, ?, ?)`,
            [id_pendaftaran, foto_dokumentasi, deskripsi || null, urutan !== undefined ? urutan : maxUrutan + 1]
          );
        } catch (fixError) {
          console.error('Error fixing foto_dokumentasi column:', fixError.message);
          return res.status(400).json({ 
            message: 'Foto dokumentasi terlalu besar. Silakan gunakan gambar yang lebih kecil atau hubungi administrator untuk memperbaiki database.',
            error: 'ER_DATA_TOO_LONG'
          });
        }
      } else {
        throw insertError;
      }
    }

    // Get inserted data
    const [insertedRows] = await pool.query(
      'SELECT * FROM dokumentasi_kos WHERE id_dokumentasi = ?',
      [insertResult.insertId]
    );

    res.status(201).json({ message: 'Dokumentasi berhasil ditambahkan', data: insertedRows[0] });
  } catch (error) {
    console.error('Create dokumentasi error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// Update dokumentasi
const updateDokumentasi = async (req, res) => {
  try {
    const { id } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const { foto_dokumentasi, deskripsi, urutan } = req.body;
    
    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    // Get user info
    const [userRows] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userRows.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userRows[0].id_pengguna;

    // Get dokumentasi info
    const [dokumentasiRows] = await pool.query(
      `SELECT dk.*, pk.id_pemilik 
       FROM dokumentasi_kos dk
       JOIN pendaftaran_kos pk ON dk.id_pendaftaran = pk.id_pendaftaran
       WHERE dk.id_dokumentasi = ?`,
      [id]
    );

    if (dokumentasiRows.length === 0) {
      return res.status(404).json({ message: 'Dokumentasi tidak ditemukan' });
    }

    const dokumentasi = dokumentasiRows[0];

    // Check if user is owner or pengelola
    const isOwner = dokumentasi.id_pemilik === id_pengguna;
    
    const [pengelolaRows] = await pool.query(
      `SELECT id_pengguna FROM tenaga_kos 
       WHERE id_pendaftaran = ? AND id_pengguna = ? AND peran = 'pengelola'`,
      [dokumentasi.id_pendaftaran, id_pengguna]
    );
    const isPengelola = pengelolaRows.length > 0;

    if (!isOwner && !isPengelola) {
      return res.status(403).json({ message: 'Akses ditolak. Anda bukan pemilik atau pengelola kos ini.' });
    }

    const updateFields = [];
    const updateValues = [];

    if (foto_dokumentasi !== undefined) {
      updateFields.push(`foto_dokumentasi = ?`);
      updateValues.push(foto_dokumentasi);
    }
    if (deskripsi !== undefined) {
      updateFields.push(`deskripsi = ?`);
      updateValues.push(deskripsi || null);
    }
    if (urutan !== undefined) {
      updateFields.push(`urutan = ?`);
      updateValues.push(urutan);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'Tidak ada field yang diupdate' });
    }

    updateFields.push(`updated_at = CURRENT_TIMESTAMP`);
    updateValues.push(id);

    let updateResult;
    try {
      [updateResult] = await pool.query(
        `UPDATE dokumentasi_kos 
         SET ${updateFields.join(', ')}
         WHERE id_dokumentasi = ?`,
        updateValues
      );
    } catch (updateError) {
      // Handle data too long error for foto_dokumentasi
      if (updateError.code === 'ER_DATA_TOO_LONG' && foto_dokumentasi !== undefined) {
        console.error('Foto dokumentasi terlalu besar untuk kolom. Mencoba memperbaiki kolom...');
        
        // Try to fix the column to LONGTEXT
        try {
          await pool.query(`
            ALTER TABLE dokumentasi_kos 
            MODIFY COLUMN foto_dokumentasi LONGTEXT
          `);
          console.log('Kolom foto_dokumentasi berhasil diperbaiki menjadi LONGTEXT, retrying update...');
          
          // Retry the update
          [updateResult] = await pool.query(
            `UPDATE dokumentasi_kos 
             SET ${updateFields.join(', ')}
             WHERE id_dokumentasi = ?`,
            updateValues
          );
        } catch (fixError) {
          console.error('Error fixing foto_dokumentasi column:', fixError.message);
          return res.status(400).json({ 
            message: 'Foto dokumentasi terlalu besar. Silakan gunakan gambar yang lebih kecil atau hubungi administrator untuk memperbaiki database.',
            error: 'ER_DATA_TOO_LONG'
          });
        }
      } else {
        throw updateError;
      }
    }

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ message: 'Dokumentasi tidak ditemukan' });
    }

    // Get updated data
    const [updatedRows] = await pool.query(
      'SELECT * FROM dokumentasi_kos WHERE id_dokumentasi = ?',
      [id]
    );

    res.status(200).json({ message: 'Dokumentasi berhasil diupdate', data: updatedRows[0] });
  } catch (error) {
    console.error('Update dokumentasi error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// Delete dokumentasi
const deleteDokumentasi = async (req, res) => {
  try {
    const { id } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];
    
    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    // Get user info
    const [userRows] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userRows.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userRows[0].id_pengguna;

    // Get dokumentasi info
    const [dokumentasiRows] = await pool.query(
      `SELECT dk.*, pk.id_pemilik 
       FROM dokumentasi_kos dk
       JOIN pendaftaran_kos pk ON dk.id_pendaftaran = pk.id_pendaftaran
       WHERE dk.id_dokumentasi = ?`,
      [id]
    );

    if (dokumentasiRows.length === 0) {
      return res.status(404).json({ message: 'Dokumentasi tidak ditemukan' });
    }

    const dokumentasi = dokumentasiRows[0];

    // Check if user is owner or pengelola
    const isOwner = dokumentasi.id_pemilik === id_pengguna;
    
    const [pengelolaRows] = await pool.query(
      `SELECT id_pengguna FROM tenaga_kos 
       WHERE id_pendaftaran = ? AND id_pengguna = ? AND peran = 'pengelola'`,
      [dokumentasi.id_pendaftaran, id_pengguna]
    );
    const isPengelola = pengelolaRows.length > 0;

    if (!isOwner && !isPengelola) {
      return res.status(403).json({ message: 'Akses ditolak. Anda bukan pemilik atau pengelola kos ini.' });
    }

    await pool.query('DELETE FROM dokumentasi_kos WHERE id_dokumentasi = ?', [id]);

    res.status(200).json({ message: 'Dokumentasi berhasil dihapus' });
  } catch (error) {
    console.error('Delete dokumentasi error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

module.exports = {
  getDokumentasiByKos,
  createDokumentasi,
  updateDokumentasi,
  deleteDokumentasi
};

