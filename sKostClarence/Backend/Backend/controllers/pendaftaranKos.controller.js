// controllers/pendaftaranKos.controller.js
const pool = require('../config/database');

// Get all pendaftaran kos
const getAllPendaftaranKos = async (req, res) => {
  try {
    console.log('Fetching pendaftaran kos...');
    const [rows] = await pool.query(`
      SELECT pk.*, p.nama_pengguna, p.email
      FROM pendaftaran_kos pk
      LEFT JOIN pengguna p ON pk.id_pemilik = p.id_pengguna
      ORDER BY pk.created_at DESC
    `);
    
    if (!rows || !Array.isArray(rows)) {
      console.error('Invalid query result format');
      return res.status(200).json([]);
    }
    
    console.log(`Found ${rows.length} pendaftaran kos records`);
    console.log('Sample data:', rows.length > 0 ? rows[0] : 'No data');
    res.json(rows);
  } catch (error) {
    console.error('Error fetching pendaftaran kos:', error.message);
    console.error('Error code:', error.code);
    console.error('Error details:', error);
    // Return empty array instead of error object to prevent frontend crash
    // But log the actual error so we can debug
    res.status(200).json([]);
  }
};

// Get pendaftaran kos by ID
const getPendaftaranKosById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(`
      SELECT pk.*, 
             p.nama_pengguna, 
             p.email, 
             p.nomor_telepon,
             pk.created_at as tanggal_daftar
      FROM pendaftaran_kos pk
      LEFT JOIN pengguna p ON pk.id_pemilik = p.id_pengguna
      WHERE pk.id_pendaftaran = ?
    `, [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Pendaftaran kos not found' });
    }
    res.json(rows[0]);
  } catch (error) {
    console.error('Error fetching pendaftaran kos by ID:', error.message);
    console.error('Error details:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
};

// Update pendaftaran kos verification status
const updateVerifikasi = async (req, res) => {
  try {
    const { id } = req.params;
    console.log('Update verifikasi request:', { id, body: req.body });
    
    // Accept both 'status' (from frontend) and 'status_verifikasi' (direct)
    let status_verifikasi = req.body.status_verifikasi || req.body.status;
    const catatan_penolakan = req.body.catatan || req.body.catatan_penolakan || null;
    
    if (!status_verifikasi) {
      console.error('Missing status in request body:', req.body);
      return res.status(400).json({ error: 'status_verifikasi or status is required' });
    }
    
    // Normalize status values to match ENUM (usually: 'pending', 'approved', 'rejected')
    status_verifikasi = status_verifikasi.toLowerCase().trim();
    console.log('Normalized status:', status_verifikasi);
    
    // Validate status value
    const validStatuses = ['pending', 'approved', 'rejected'];
    if (!validStatuses.includes(status_verifikasi)) {
      console.error('Invalid status value:', status_verifikasi);
      return res.status(400).json({ 
        error: `Invalid status. Must be one of: ${validStatuses.join(', ')}`,
        received: status_verifikasi
      });
    }
    
    // If rejecting, require catatan_penolakan
    if (status_verifikasi === 'rejected' && !catatan_penolakan) {
      return res.status(400).json({ 
        error: 'catatan_penolakan is required when rejecting a registration' 
      });
    }
    
    // Execute update - handle WARN_DATA_TRUNCATED as it's a warning, not a fatal error
    console.log('Executing UPDATE query with:', { status_verifikasi, id, catatan_penolakan });
    
    let result;
    let hadWarning = false;
    
    try {
      // Build update query with catatan_penolakan
      const updateFields = ['status_verifikasi = ?'];
      const updateValues = [status_verifikasi];
      
      if (status_verifikasi === 'rejected' && catatan_penolakan) {
        updateFields.push('catatan_penolakan = ?');
        updateValues.push(catatan_penolakan);
      } else if (status_verifikasi !== 'rejected') {
        // Clear catatan_penolakan if not rejected
        updateFields.push('catatan_penolakan = NULL');
      }
      
      updateValues.push(id);
      
      [result] = await pool.query(
        `UPDATE pendaftaran_kos SET ${updateFields.join(', ')} WHERE id_pendaftaran = ?`,
        updateValues
      );
      console.log('Update result:', { affectedRows: result.affectedRows });
    } catch (updateError) {
      console.error('Update error:', updateError.code, updateError.message);
      
      // WARN_DATA_TRUNCATED is a warning - MySQL might still update the row
      if (updateError.code === 'WARN_DATA_TRUNCATED' || updateError.code === 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD') {
        console.log('Data truncated warning occurred, checking if update actually succeeded...');
        hadWarning = true;
        // Don't throw - we'll check the database to see if update worked
        // MySQL might have still updated the row despite the warning
      } else {
        // For other errors, throw them
        throw updateError;
      }
    }
    
    // Always verify the update by reading from database
    // This handles both successful updates and warnings
    const [checkResult] = await pool.query(
      'SELECT * FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id]
    );
    
    if (checkResult.length === 0) {
      return res.status(404).json({ error: 'Pendaftaran kos not found' });
    }
    
    const currentStatus = checkResult[0].status_verifikasi;
    console.log('Current status in DB after update attempt:', currentStatus);
    console.log('Expected status:', status_verifikasi);
    console.log('Status match:', currentStatus === status_verifikasi);
    
    // Check if update was successful (either no error, or warning but status changed)
    if (currentStatus === status_verifikasi) {
      console.log('Status update successful!');
      if (hadWarning) {
        console.log('Update succeeded despite warning - this is OK');
      }
      return res.json(checkResult[0]);
    }
    
    // If we had a warning and status didn't change, the warning prevented the update
    if (hadWarning) {
      console.log('Warning prevented update - status did not change');
    }
    
    // Update didn't work - status didn't change
    // This could be because:
    // 1. Column doesn't accept this value (ENUM constraint)
    // 2. Column is too short (VARCHAR)
    // 3. Some other constraint
    
    // Get column info to provide better error message and try to fix it
    try {
      const [columnInfo] = await pool.query(
        `SELECT COLUMN_TYPE, CHARACTER_MAXIMUM_LENGTH
         FROM INFORMATION_SCHEMA.COLUMNS 
         WHERE TABLE_SCHEMA = DATABASE() 
         AND TABLE_NAME = 'pendaftaran_kos' 
         AND COLUMN_NAME = 'status_verifikasi'`
      );
      
      if (columnInfo.length > 0) {
        console.log('Column info:', columnInfo[0]);
        const columnType = columnInfo[0].COLUMN_TYPE;
        
        // Try to fix the column if it's not VARCHAR(20) or ENUM with correct values
        if (!columnType.includes('VARCHAR(20)') && !columnType.includes("ENUM('pending','approved','rejected')")) {
          console.log('Attempting to fix column type...');
          try {
            // Try VARCHAR first
            await pool.query(`
              ALTER TABLE pendaftaran_kos 
              MODIFY COLUMN status_verifikasi VARCHAR(20) DEFAULT 'pending'
            `);
            console.log('Column fixed to VARCHAR(20), retrying update...');
            
            // Retry the update
            const [retryResult] = await pool.query(
              'UPDATE pendaftaran_kos SET status_verifikasi = ? WHERE id_pendaftaran = ?',
              [status_verifikasi, id]
            );
            
            if (retryResult.affectedRows > 0) {
              // Check if it worked
              const [retryCheck] = await pool.query(
                'SELECT * FROM pendaftaran_kos WHERE id_pendaftaran = ?',
                [id]
              );
              
              if (retryCheck.length > 0 && retryCheck[0].status_verifikasi === status_verifikasi) {
                console.log('Update successful after fixing column!');
                return res.json(retryCheck[0]);
              }
            }
          } catch (fixError) {
            console.error('Error fixing column:', fixError.message);
            // Continue to return error
          }
        }
        
        return res.status(400).json({ 
          error: `Failed to update status. Column type: ${columnType}, Max length: ${columnInfo[0].CHARACTER_MAXIMUM_LENGTH || 'N/A'}. Current status: '${currentStatus}', Tried to set: '${status_verifikasi}'. Please check database column constraints.`,
          columnType: columnType,
          currentStatus: currentStatus,
          attemptedStatus: status_verifikasi
        });
      }
    } catch (checkError) {
      console.error('Error checking column info:', checkError);
    }
    
    // Fallback error message
    return res.status(400).json({ 
      error: `Failed to update status. Current status: '${currentStatus}', Tried to set: '${status_verifikasi}'. Please check database column constraints.`,
      currentStatus: currentStatus,
      attemptedStatus: status_verifikasi
    });
  } catch (error) {
    console.error('Error updating pendaftaran kos:', error.message);
    console.error('Error code:', error.code);
    console.error('Error errno:', error.errno);
    console.error('Error sqlState:', error.sqlState);
    console.error('Error sqlMessage:', error.sqlMessage);
    console.error('Error details:', error);
    
    // Handle specific MySQL errors
    if (error.code === 'WARN_DATA_TRUNCATED' || error.code === 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD') {
      return res.status(400).json({ 
        error: 'Invalid status value. Please check the allowed values for status_verifikasi column.',
        details: error.sqlMessage || error.message
      });
    }
    
    if (error.code === 'ER_NO_SUCH_TABLE') {
      return res.status(500).json({ 
        error: 'Database table not found',
        details: error.message 
      });
    }
    
    // Return more detailed error for debugging
    res.status(500).json({ 
      error: 'Internal server error', 
      details: error.message,
      code: error.code,
      sqlMessage: error.sqlMessage
    });
  }
};

// Create pendaftaran kos
const createPendaftaranKos = async (req, res) => {
  try {
    const { 
      id_pemilik, 
      nama_pemilik, 
      nama_kos, 
      alamat_lengkap, 
      kota, 
      provinsi, 
      catatan,
      fasilitas_umum
    } = req.body;

    // Validasi required fields
    if (!nama_pemilik || !nama_kos || !alamat_lengkap || !kota || !provinsi) {
      return res.status(400).json({ 
        error: 'Semua field wajib diisi (nama_pemilik, nama_kos, alamat_lengkap, kota, provinsi)' 
      });
    }

    const [result] = await pool.query(
      `INSERT INTO pendaftaran_kos 
        (id_pemilik, nama_pemilik, nama_kos, alamat_lengkap, kota, provinsi, catatan, fasilitas_umum, status_verifikasi)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [id_pemilik, nama_pemilik, nama_kos, alamat_lengkap, kota, provinsi, catatan || null, fasilitas_umum || null]
    );

    // Get inserted data
    const [insertedRows] = await pool.query(
      'SELECT * FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [result.insertId]
    );

    res.status(201).json({
      message: 'Pendaftaran kos berhasil dibuat',
      data: insertedRows[0]
    });
  } catch (error) {
    console.error('Error creating pendaftaran kos:', error.message);
    console.error('Error details:', error);
    res.status(500).json({ 
      error: 'Internal server error', 
      details: error.message 
    });
  }
};

// Get pendaftaran kos milik user yang login (sebagai pemilik asli)
const getMyPendaftaranKos = async (req, res) => {
  try {
    const id_pemilik = req.user.id_pengguna; // dari middleware auth
    
    const [rows] = await pool.query(`
      SELECT pk.*, p.nama_pengguna, p.email
      FROM pendaftaran_kos pk
      LEFT JOIN pengguna p ON pk.id_pemilik = p.id_pengguna
      WHERE pk.id_pemilik = ?
      ORDER BY pk.created_at DESC
    `, [id_pemilik]);
    
    res.json(rows || []);
  } catch (error) {
    console.error('Error fetching my pendaftaran kos:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Create pendaftaran kos dengan Supabase auth (untuk Supabase OTP authentication)
const createPendaftaranKosWithSupabase = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    
    if (!supabase_user_id) {
      return res.status(400).json({ error: 'Supabase User ID tidak ditemukan' });
    }

    // Get id_pengguna dari supabase_user_id
    const [userRows] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userRows.length === 0) {
      return res.status(404).json({ error: 'User tidak ditemukan' });
    }

    const id_pemilik = userRows[0].id_pengguna;
    const { 
      nama_pemilik, 
      nama_kos, 
      alamat_lengkap, 
      kota, 
      provinsi, 
      catatan,
      fasilitas_umum,
      foto_kos
    } = req.body;

    // Validasi required fields
    if (!nama_pemilik || !nama_kos || !alamat_lengkap || !kota || !provinsi) {
      return res.status(400).json({ 
        error: 'Semua field wajib diisi (nama_pemilik, nama_kos, alamat_lengkap, kota, provinsi)' 
      });
    }

    let insertResult;
    try {
      [insertResult] = await pool.query(
        `INSERT INTO pendaftaran_kos 
          (id_pemilik, nama_pemilik, nama_kos, alamat_lengkap, kota, provinsi, catatan, fasilitas_umum, foto_kos, status_verifikasi)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
        [id_pemilik, nama_pemilik, nama_kos, alamat_lengkap, kota, provinsi, catatan || null, fasilitas_umum || null, foto_kos || null]
      );
    } catch (insertError) {
      // Handle data too long error for foto_kos
      if (insertError.code === 'ER_DATA_TOO_LONG' && foto_kos !== undefined) {
        console.error('Foto kos terlalu besar untuk kolom. Mencoba memperbaiki kolom...');
        
        // Try to fix the column to LONGTEXT
        try {
          await pool.query(`
            ALTER TABLE pendaftaran_kos 
            MODIFY COLUMN foto_kos LONGTEXT
          `);
          console.log('Kolom foto_kos berhasil diperbaiki menjadi LONGTEXT, retrying insert...');
          
          // Retry the insert
          [insertResult] = await pool.query(
            `INSERT INTO pendaftaran_kos 
              (id_pemilik, nama_pemilik, nama_kos, alamat_lengkap, kota, provinsi, catatan, fasilitas_umum, foto_kos, status_verifikasi)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
            [id_pemilik, nama_pemilik, nama_kos, alamat_lengkap, kota, provinsi, catatan || null, fasilitas_umum || null, foto_kos || null]
          );
        } catch (fixError) {
          console.error('Error fixing foto_kos column:', fixError.message);
          return res.status(400).json({ 
            error: 'Foto kos terlalu besar. Silakan gunakan gambar yang lebih kecil atau hubungi administrator untuk memperbaiki database.',
            message: 'Foto kos terlalu besar'
          });
        }
      } else {
        throw insertError;
      }
    }

    // Get inserted data
    const [insertedRows] = await pool.query(
      'SELECT * FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [insertResult.insertId]
    );

    res.status(201).json({
      message: 'Pendaftaran kos berhasil dibuat',
      data: insertedRows[0]
    });
  } catch (error) {
    console.error('Error creating pendaftaran kos with Supabase:', error.message);
    console.error('Error details:', error);
    res.status(500).json({ 
      error: 'Internal server error', 
      details: error.message 
    });
  }
};

module.exports = {
  getAllPendaftaranKos,
  getPendaftaranKosById,
  createPendaftaranKos,
  createPendaftaranKosWithSupabase,
  updateVerifikasi,
  getMyPendaftaranKos // Export fungsi baru
};

