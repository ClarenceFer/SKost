// controllers/otp.controller.js
const pool = require('../config/database');

// 1. CEK EMAIL
const checkEmail = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email harus diisi' });
    }

    const [rows] = await pool.query(
      `SELECT id_pengguna, nama_pengguna, email, nomor_telepon, supabase_user_id, role, foto_profile
       FROM pengguna WHERE email = ?`,
      [email]
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ message: 'Email tidak terdaftar di sistem' });
    }

    res.status(200).json({
      message: 'Email ditemukan',
      user: rows[0]
    });
  } catch (error) {
    console.error('Check email error:', error);
    res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message
    });
  }
};


// 2. SIGNUP
const signup = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { supabase_user_id, nama_pengguna, email, nomor_telepon } = req.body;

    if (!supabase_user_id || !nama_pengguna || !email) {
      return res.status(400).json({
        message: 'Data tidak lengkap (supabase_user_id, nama_pengguna, email wajib)'
      });
    }

    await connection.beginTransaction();

    // Cek email
    const [existingEmail] = await connection.execute(
      "SELECT email FROM pengguna WHERE email = ?",
      [email]
    );

    if (existingEmail.length > 0) {
      await connection.rollback();
      return res.status(400).json({ message: 'Email sudah terdaftar' });
    }

    // Cek supabase ID
    const [existingUser] = await connection.execute(
      "SELECT supabase_user_id FROM pengguna WHERE supabase_user_id = ?",
      [supabase_user_id]
    );

    if (existingUser.length > 0) {
      await connection.rollback();
      return res.status(400).json({ message: 'User sudah terdaftar' });
    }

    // Insert user
    const [result] = await connection.execute(
      `INSERT INTO pengguna 
        (supabase_user_id, nama_pengguna, email, nomor_telepon, role, login_tipe)
       VALUES (?, ?, ?, ?, 'penyewa', 'otp_email')`,
      [supabase_user_id, nama_pengguna, email, nomor_telepon || ""]
    );

    const id_pengguna = result.insertId;

    await connection.commit();

    res.status(201).json({
      message: "Pendaftaran berhasil",
      user: {
        id_pengguna,
        supabase_user_id,
        nama_pengguna,
        email,
        nomor_telepon: nomor_telepon || "",
        role: "penyewa"
      }
    });

  } catch (error) {
    await connection.rollback();
    console.error("Signup error:", error);
    res.status(500).json({ message: "Gagal mendaftar", error: error.message });
  } finally {
    connection.release();
  }
};


// 3. GET USER BY SUPABASE ID
const getMe = async (req, res) => {
  try {
    const supabase_user_id =
      req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [rows] = await pool.query(
      `SELECT 
        id_pengguna, supabase_user_id, nama_pengguna, email, 
        nomor_telepon, role, foto_profile, tanggal_daftar
       FROM pengguna WHERE supabase_user_id = ?`,
      [supabase_user_id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};


// 4. GET TENAGA KOS STATUS
const getTenagaKosStatus = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    console.log('getTenagaKosStatus called with supabase_user_id:', supabase_user_id);

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      console.log('User not found for supabase_user_id:', supabase_user_id);
      return res.status(404).json([]);
    }

    const id_pengguna = userResult[0].id_pengguna;
    console.log('Found id_pengguna:', id_pengguna, 'for supabase_user_id:', supabase_user_id);

    // Check if user exists in tenaga_kos
    const [checkQuery] = await pool.query(
      `SELECT * FROM tenaga_kos WHERE id_pengguna = ?`,
      [id_pengguna]
    );
    console.log(`Found ${checkQuery.length} records in tenaga_kos for user ${id_pengguna}`);

    const [result] = await pool.query(
      `SELECT 
        tk.id_tenaga, tk.id_pendaftaran, tk.peran,
        pk.nama_kos, pk.alamat_lengkap, pk.kota, pk.provinsi, pk.status_verifikasi, pk.foto_kos
       FROM tenaga_kos tk
       JOIN pendaftaran_kos pk ON tk.id_pendaftaran = pk.id_pendaftaran
       WHERE tk.id_pengguna = ?
         AND pk.status_verifikasi = 'approved'
       ORDER BY tk.id_tenaga DESC`,
      [id_pengguna]
    );

    console.log(`Found ${result.length} approved kos for user ${id_pengguna}`);
    res.status(200).json(result);
  } catch (error) {
    console.error('Get tenaga status error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

const checkUser = async (req, res) => {
  try {
    const { supabase_user_id, email } = req.body;

    if (!supabase_user_id || !email) {
      return res.status(400).json({
        message: 'supabase_user_id dan email wajib diisi'
      });
    }

    // Query menggunakan placeholder '?' MySQL
    const [rows] = await pool.query(
      `SELECT 
        id_pengguna, supabase_user_id, nama_pengguna, email, 
        nomor_telepon, role, foto_profile
       FROM pengguna 
       WHERE supabase_user_id = ? AND email = ?`,
      [supabase_user_id, email]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        message: 'User tidak ditemukan di database backend'
      });
    }

    res.status(200).json({
      message: 'User valid',
      user: rows[0]   // ambil data user pertama
    });
  } catch (error) {
    console.error('Check user error:', error);
    res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message
    });
  }
};


// 6. GET OWNER STATUS
const getOwnerStatus = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json([]);
    }

    const id_pengguna = userResult[0].id_pengguna;

    const [result] = await pool.query(
      `SELECT 
        id_pendaftaran, nama_kos, alamat_lengkap, kota, provinsi, 
        status_verifikasi, created_at
       FROM pendaftaran_kos
       WHERE id_pemilik = ? AND status_verifikasi = 'approved'`,
      [id_pengguna]
    );

    res.status(200).json(result);
  } catch (error) {
    console.error('Get owner status error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// Get all pendaftaran status (including rejected) for owner
const getOwnerAllStatus = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json([]);
    }

    const id_pengguna = userResult[0].id_pengguna;

    const [result] = await pool.query(
      `SELECT 
        id_pendaftaran, nama_pemilik, nama_kos, alamat_lengkap, kota, provinsi, 
        status_verifikasi, catatan_penolakan, catatan, fasilitas_umum, foto_kos,
        created_at, updated_at
       FROM pendaftaran_kos
       WHERE id_pemilik = ?
       ORDER BY created_at DESC`,
      [id_pengguna]
    );

    res.status(200).json(result);
  } catch (error) {
    console.error('Get owner all status error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 7. GET MY ROOMS
const getMyRooms = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json([]);
    }

    const id_pengguna = userResult[0].id_pengguna;

    const [result] = await pool.query(
      `SELECT 
        us.*, 
        u.nama_unit,
        u.kapasitas_orang,
        u.nomor_kamar,
        u.lantai,
        u.fasilitas_khusus,
        p.nama_properti,
        p.alamat,
        pg.nama_pengguna AS nama_penyewa,
        pg.email AS email_penyewa,
        pk.fasilitas_umum,
        pk.alamat_lengkap,
        pk.kota,
        pk.provinsi,
        pk.nama_kos
      FROM unit_sewa us
      LEFT JOIN unit_properti u ON us.id_unit = u.id_unit
      LEFT JOIN properti p ON u.id_properti = p.id_properti
      LEFT JOIN pengguna pg ON us.id_pengguna = pg.id_pengguna
      LEFT JOIN pendaftaran_kos pk ON us.id_pendaftaran = pk.id_pendaftaran
      WHERE us.id_pengguna = ?
      ORDER BY COALESCE(us.tanggal_mulai_sewa, us.created_at, '1970-01-01') DESC`,
      [id_pengguna]
    );

    res.status(200).json(result || []);
  } catch (error) {
    console.error('Get my rooms error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 8. GET PELANGGARAN BY USER
const getPelanggaran = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json([]);
    }

    const id_pengguna = userResult[0].id_pengguna;

    const [result] = await pool.query(`
      SELECT
        pel.*,
        us.id_unit_sewa,
        us.id_pendaftaran,
        pk.nama_kos,
        pk.id_pemilik,
        penyewa.nama_pengguna AS nama_penyewa,
        penyewa.email AS email_penyewa
      FROM pelanggaran pel
      LEFT JOIN unit_sewa us ON pel.id_unit_sewa = us.id_unit_sewa
      LEFT JOIN pendaftaran_kos pk ON us.id_pendaftaran = pk.id_pendaftaran
      LEFT JOIN pengguna penyewa ON us.id_pengguna = penyewa.id_pengguna
      WHERE us.id_pengguna = ?
      ORDER BY pel.tanggal_pelanggaran DESC
    `, [id_pengguna]);

    res.status(200).json(result || []);
  } catch (error) {
    console.error('Get pelanggaran error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 9. CREATE PELANGGARAN
const createPelanggaran = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const { id_unit_sewa, jenis_pelanggaran, deskripsi, tanggal_pelanggaran, status_penanganan, bukti_pelanggaran } = req.body;

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna, role FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const { id_pengguna, role } = userResult[0];

    // Validasi: Hanya pengelola yang bisa menambahkan pelanggaran
    if (role !== 'pengelola') {
      return res.status(403).json({ 
        message: 'Akses ditolak. Hanya pengelola yang dapat menambahkan pelanggaran.' 
      });
    }

    try {
      const [insertResult] = await pool.query(
        `INSERT INTO pelanggaran
     (id_unit_sewa, jenis_pelanggaran, deskripsi, tanggal_pelanggaran, status_penanganan, bukti_pelanggaran)
     VALUES (?, ?, ?, ?, ?, ?)`,
        [id_unit_sewa, jenis_pelanggaran, deskripsi, tanggal_pelanggaran, status_penanganan || 'Belum Ditangani', bukti_pelanggaran || null]
      );
      const newId = insertResult.insertId;

      const [newPelanggaran] = await pool.query(
        `SELECT * FROM pelanggaran WHERE id_pelanggaran = ?`,
        [newId]
      );

      res.status(201).json(newPelanggaran[0]);
    } catch (insertError) {
      // Handle data truncated error for status_penanganan
      const isDataTruncatedError = (
        (insertError.code === '01000' || insertError.code === '22001' || insertError.sqlState === '01000' || insertError.sqlState === '22001') &&
        insertError.sqlMessage && 
        insertError.sqlMessage.includes('status_penanganan')
      );
      
      if (isDataTruncatedError) {
        console.log('Status penanganan terlalu panjang, mencoba memperbesar kolom menjadi VARCHAR(50)...');
        console.log('Error details:', {
          code: insertError.code,
          sqlState: insertError.sqlState,
          sqlMessage: insertError.sqlMessage?.substring(0, 200)
        });
        try {
          await pool.query(`ALTER TABLE pelanggaran MODIFY COLUMN status_penanganan VARCHAR(50) DEFAULT 'Belum Ditangani'`);
          console.log('Kolom status_penanganan berhasil diperbesar menjadi VARCHAR(50), mencoba insert lagi...');
          
          // Retry insert
          const [insertResult] = await pool.query(
            `INSERT INTO pelanggaran
         (id_unit_sewa, jenis_pelanggaran, deskripsi, tanggal_pelanggaran, status_penanganan, bukti_pelanggaran)
         VALUES (?, ?, ?, ?, ?, ?)`,
            [id_unit_sewa, jenis_pelanggaran, deskripsi, tanggal_pelanggaran, status_penanganan || 'Belum Ditangani', bukti_pelanggaran || null]
          );
          const newId = insertResult.insertId;

          const [newPelanggaran] = await pool.query(
            `SELECT * FROM pelanggaran WHERE id_pelanggaran = ?`,
            [newId]
          );

          res.status(201).json(newPelanggaran[0]);
        } catch (retryError) {
          console.error('Error retrying insert after column modification:', retryError);
          res.status(500).json({ message: 'Gagal menambahkan pelanggaran setelah modifikasi kolom', error: retryError.message });
        }
      } else {
        throw insertError;
      }
    }
  } catch (error) {
    console.error('Create pelanggaran error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 10. UPDATE PELANGGARAN (REVISI & AMAN)
const updatePelanggaran = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const { id } = req.params; // id_pelanggaran
    const { id_unit_sewa, jenis_pelanggaran, deskripsi, tanggal_pelanggaran, status_penanganan, bukti_pelanggaran } = req.body;

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    // 1. VERIFIKASI USER DAN AMBIL ID INTERNAL
    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );
    if (userResult.length === 0) {
      // Menggunakan 403 karena user ada di Supabase tapi tidak ada di backend/tidak berhak
      return res.status(403).json({ message: 'Akses ditolak: User tidak terdaftar atau tidak memiliki izin' });
    }
    const id_pengguna_pemilik = userResult[0].id_pengguna;

    // 2. UPDATE PELANGGARAN dengan Otorisasi Kepemilikan (Ganti RETURNING *)
    try {
      const [updateResult] = await pool.query(
        `UPDATE pelanggaran pel
               JOIN unit_sewa us ON pel.id_unit_sewa = us.id_unit_sewa
               JOIN pendaftaran_kos pk ON us.id_pendaftaran = pk.id_pendaftaran
               SET
                 pel.id_unit_sewa = ?,
                 pel.jenis_pelanggaran = ?,
                 pel.deskripsi = ?,
                 pel.tanggal_pelanggaran = ?,
                 pel.status_penanganan = ?,
                 pel.bukti_pelanggaran = ?
               WHERE pel.id_pelanggaran = ? AND pk.id_pemilik = ?`,
        [id_unit_sewa, jenis_pelanggaran, deskripsi, tanggal_pelanggaran, status_penanganan, bukti_pelanggaran || null, id, id_pengguna_pemilik]
      );

      if (updateResult.affectedRows === 0) {
        return res.status(404).json({ error: 'Pelanggaran tidak ditemukan, atau Anda bukan pemilik yang berhak mengubahnya' });
      }
    } catch (updateError) {
      // Handle data truncated error for status_penanganan
      const isDataTruncatedError = (
        (updateError.code === '01000' || updateError.code === '22001' || updateError.sqlState === '01000' || updateError.sqlState === '22001') &&
        updateError.sqlMessage && 
        updateError.sqlMessage.includes('status_penanganan')
      );
      
      if (isDataTruncatedError) {
        console.log('Status penanganan terlalu panjang, mencoba memperbesar kolom menjadi VARCHAR(50)...');
        console.log('Error details:', {
          code: updateError.code,
          sqlState: updateError.sqlState,
          sqlMessage: updateError.sqlMessage?.substring(0, 200)
        });
        try {
          await pool.query(`ALTER TABLE pelanggaran MODIFY COLUMN status_penanganan VARCHAR(50) DEFAULT 'Belum Ditangani'`);
          console.log('Kolom status_penanganan berhasil diperbesar menjadi VARCHAR(50), mencoba update lagi...');
          
          // Retry update
          const [updateResult] = await pool.query(
            `UPDATE pelanggaran pel
                 JOIN unit_sewa us ON pel.id_unit_sewa = us.id_unit_sewa
                 JOIN pendaftaran_kos pk ON us.id_pendaftaran = pk.id_pendaftaran
                 SET
                   pel.id_unit_sewa = ?,
                   pel.jenis_pelanggaran = ?,
                   pel.deskripsi = ?,
                   pel.tanggal_pelanggaran = ?,
                   pel.status_penanganan = ?,
                   pel.bukti_pelanggaran = ?
                 WHERE pel.id_pelanggaran = ? AND pk.id_pemilik = ?`,
            [id_unit_sewa, jenis_pelanggaran, deskripsi, tanggal_pelanggaran, status_penanganan, bukti_pelanggaran || null, id, id_pengguna_pemilik]
          );

          if (updateResult.affectedRows === 0) {
            return res.status(404).json({ error: 'Pelanggaran tidak ditemukan, atau Anda bukan pemilik yang berhak mengubahnya' });
          }
        } catch (retryError) {
          console.error('Error retrying update after column modification:', retryError);
          res.status(500).json({ message: 'Gagal mengupdate pelanggaran setelah modifikasi kolom', error: retryError.message });
          return;
        }
      } else {
        throw updateError;
      }
    }

    // 3. AMBIL DATA TERBARU
    const [updatedPelanggaran] = await pool.query(
      `SELECT * FROM pelanggaran WHERE id_pelanggaran = ?`,
      [id]
    );

    res.status(200).json(updatedPelanggaran[0]);
  } catch (error) {
    console.error('Update pelanggaran error:', error);
    res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message
    });
  }
};

// 11. UPDATE STATUS PELANGGARAN
const updateStatusPelanggaran = async (req, res) => {
  try {
    const { id } = req.params;
    const { status_penanganan } = req.body;

    if (!status_penanganan || !id) {
      return res.status(400).json({ message: 'ID Pelanggaran dan Status Penanganan wajib diisi.' });
    }

    try {
      const [updateResult] = await pool.query(
        `UPDATE pelanggaran SET status_penanganan = ? WHERE id_pelanggaran = ?`,
        [status_penanganan, id]
      );

      if (updateResult.affectedRows === 0) {
        return res.status(404).json({ error: 'Pelanggaran tidak ditemukan' });
      }
    } catch (updateError) {
      // Handle data truncated error for status_penanganan
      const isDataTruncatedError = (
        (updateError.code === '01000' || updateError.code === '22001' || updateError.sqlState === '01000' || updateError.sqlState === '22001') &&
        updateError.sqlMessage && 
        updateError.sqlMessage.includes('status_penanganan')
      );
      
      if (isDataTruncatedError) {
        console.log('Status penanganan terlalu panjang, mencoba memperbesar kolom menjadi VARCHAR(50)...');
        console.log('Error details:', {
          code: updateError.code,
          sqlState: updateError.sqlState,
          sqlMessage: updateError.sqlMessage?.substring(0, 200)
        });
        try {
          await pool.query(`ALTER TABLE pelanggaran MODIFY COLUMN status_penanganan VARCHAR(50) DEFAULT 'Belum Ditangani'`);
          console.log('Kolom status_penanganan berhasil diperbesar menjadi VARCHAR(50), mencoba update lagi...');
          
          // Retry update
          const [updateResult] = await pool.query(
            `UPDATE pelanggaran SET status_penanganan = ? WHERE id_pelanggaran = ?`,
            [status_penanganan, id]
          );

          if (updateResult.affectedRows === 0) {
            return res.status(404).json({ error: 'Pelanggaran tidak ditemukan' });
          }
        } catch (retryError) {
          console.error('Error retrying update after column modification:', retryError);
          res.status(500).json({ message: 'Gagal mengupdate status pelanggaran setelah modifikasi kolom', error: retryError.message });
          return;
        }
      } else {
        throw updateError;
      }
    }

    const [updatedPelanggaran] = await pool.query(
      `SELECT * FROM pelanggaran WHERE id_pelanggaran = ?`,
      [id]
    );

    res.status(200).json(updatedPelanggaran[0]);
  } catch (error) {
    console.error('Update status pelanggaran error:', error);
    res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message
    });
  }
};

// 12. DELETE PELANGGARAN
const deletePelanggaran = async (req, res) => {
  try {
    // Asumsi: Otorisasi dilakukan via header
    const supabase_user_id = req.headers['x-supabase-user-id'];
    const { id } = req.params;

    if (!supabase_user_id) {
      return res.status(403).json({ message: 'Akses ditolak: User ID wajib ada.' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );
    if (userResult.length === 0) {
      return res.status(403).json({ message: 'Akses ditolak: User tidak terdaftar atau tidak memiliki izin' });
    }
    const id_pengguna_pemilik = userResult[0].id_pengguna;

    const [deleteResult] = await pool.query(
      `DELETE pel FROM pelanggaran pel
             JOIN unit_sewa us ON pel.id_unit_sewa = us.id_unit_sewa
             JOIN pendaftaran_kos pk ON us.id_pendaftaran = pk.id_pendaftaran
             WHERE pel.id_pelanggaran = ? AND pk.id_pemilik = ?`,
      [id, id_pengguna_pemilik]
    );

    if (deleteResult.affectedRows === 0) {
      return res.status(404).json({ error: 'Pelanggaran tidak ditemukan, atau Anda tidak memiliki izin untuk menghapusnya' });
    }

    res.status(200).json({ message: 'Pelanggaran berhasil dihapus', id_pelanggaran: id });
  } catch (error) {
    console.error('Delete pelanggaran error:', error);
    res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message
    });
  }
};

// 13. GET PENGAJUAN BY USER
const getPengaduan = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json([]);
    }

    const id_pengguna = userResult[0].id_pengguna;

    const [result] = await pool.query(
      `SELECT p.*, up.nama_unit, up.lantai 
       FROM pengaduan p
       LEFT JOIN unit_sewa us ON p.id_unit_sewa = us.id_unit_sewa
       LEFT JOIN unit_properti up ON us.id_unit = up.id_unit
       WHERE p.id_pengguna = ?
       ORDER BY p.tanggal_pengaduan DESC`,
      [id_pengguna]
    );

    res.status(200).json(result || []);
  } catch (error) {
    console.error('Get pengaduan error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 14. GET UNIT SEWA BY USER
const getUnitSewaForPengaduan = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json([]);
    }

    const id_pengguna = userResult[0].id_pengguna;

    const [result] = await pool.query(
      `SELECT 
        us.id_unit_sewa,
        us.status_sewa,
        up.nama_unit,
        up.lantai,
        p.nama_properti,
        p.alamat
       FROM unit_sewa us
       JOIN unit_properti up ON us.id_unit = up.id_unit
       JOIN properti p ON up.id_properti = p.id_properti
       WHERE us.id_pengguna = ? 
       AND us.status_sewa = 'aktif'
       ORDER BY up.nama_unit`,
      [id_pengguna]
    );

    res.status(200).json(result || []);
  } catch (error) {
    console.error('Get unit sewa error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 15. CREATE PENGAJUAN (REVISI)
const createPengaduan = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const { id_unit_sewa, deskripsi, judul_pengaduan } = req.body;

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }
    if (!deskripsi) {
      return res.status(400).json({ error: 'Deskripsi tidak boleh kosong' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }
    const id_pengguna = userResult[0].id_pengguna;

    let judul = judul_pengaduan;
    if (!judul || judul.trim() === '') {
      const deskripsiTrimmed = deskripsi.trim();
      if (deskripsiTrimmed.length > 50) {
        const truncated = deskripsiTrimmed.substring(0, 50);
        const lastSpace = truncated.lastIndexOf(' ');
        judul = lastSpace > 0 ? truncated.substring(0, lastSpace) + '...' : truncated + '...';
      } else {
        judul = deskripsiTrimmed;
      }
    }
    const [insertResult] = await pool.query(
      `INSERT INTO pengaduan (id_unit_sewa, id_pengguna, judul_pengaduan, deskripsi)
             VALUES (?, ?, ?, ?)`,
      [id_unit_sewa || null, id_pengguna, judul, deskripsi]
    );
    const newId = insertResult.insertId;

    const [newPengaduan] = await pool.query(
      `SELECT * FROM pengaduan WHERE id_pengaduan = ?`,
      [newId]
    );

    res.status(201).json(newPengaduan[0]);
  } catch (error) {
    console.error('Create pengaduan error:', error);
    res.status(500).json({
      message: 'Terjadi kesalahan server',
      error: error.message
    });
  }
};

// 16. GET PROPERTI BY PEMILIK
const getPropertiMilik = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json([]);
    }

    const id_pengguna = userResult[0].id_pengguna;

    const [result] = await pool.query(
      `
      SELECT
        id_properti,
        nama_properti,
        alamat,
        lokasi_properti,
        deskripsi,
        tanggal_dibuat,
        tanggal_update
      FROM properti
      WHERE id_pemilik = ?
      ORDER BY tanggal_dibuat DESC
      `,
      [id_pengguna]
    );

    res.status(200).json(result || []);
  } catch (error) {
    console.error('Get properti error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 17. GET UNIT PROPERTI BY PEMILIK
const getUnitPropertiMilik = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json([]);
    }

    const id_pengguna = userResult[0].id_pengguna;

    const [result] = await pool.query(
      `
      SELECT
        up.*,
        p.nama_properti,
        p.alamat,
        COALESCE(us.status_sewa, 'belum_disewa') AS status_sewa,
        us.id_unit_sewa,
        us.tanggal_mulai_sewa,
        us.tanggal_selesai_sewa,
        COALESCE(us.harga_sewa, up.harga_sewa) AS harga_sewa,
        up.harga_sewa_harian,
        up.harga_sewa_mingguan,
        up.harga_sewa_bulanan,
        up.harga_sewa_tahunan,
        us.durasi,
        penyewa.nama_pengguna AS nama_penyewa,
        penyewa.email AS email_penyewa
      FROM unit_properti up
      JOIN properti p ON up.id_properti = p.id_properti
      LEFT JOIN unit_sewa us
        ON us.id_unit = up.id_unit
      LEFT JOIN pengguna penyewa
        ON us.id_pengguna = penyewa.id_pengguna
      WHERE p.id_pemilik = ?
      ORDER BY up.id_unit DESC
      `,
      [id_pengguna]
    );

    res.status(200).json(result || []);
  } catch (error) {
    console.error('Get unit properti error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 18. CREATE UNIT PROPERTI
const createUnitProperti = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const {
      id_properti,
      id_jenis,
      nama_unit,
      id_tipe_unit,
      lantai,
      kapasitas_orang,
      status_isi = false,
      status_buka = true
    } = req.body;

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    if (!id_properti || !nama_unit || !id_tipe_unit || !kapasitas_orang) {
      return res.status(400).json({ error: 'id_properti, nama_unit, id_tipe_unit, dan kapasitas_orang wajib diisi' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }
    const id_pengguna = userResult[0].id_pengguna;

    const [propertiResult] = await pool.query(
      `SELECT id_properti FROM properti WHERE id_properti = ? AND id_pemilik = ?`,
      [id_properti, id_pengguna]
    );

    if (propertiResult.length === 0) {
      return res.status(403).json({ error: 'Akses ditolak: Anda tidak memiliki properti tersebut' });
    }

    const [insertResult] = await pool.query(
      `
            INSERT INTO unit_properti (
                id_properti, id_jenis, nama_unit, id_tipe_unit, lantai, status_isi, status_buka, kapasitas_orang
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `,
      [
        id_properti,
        id_jenis || 1,
        nama_unit,
        id_tipe_unit,
        lantai || 0,
        status_isi,
        status_buka,
        kapasitas_orang
      ]
    );
    const newId = insertResult.insertId;


    const [newUnit] = await pool.query(
      `SELECT * FROM unit_properti WHERE id_unit = ?`,
      [newId]
    );

    res.status(201).json({
      message: 'Unit berhasil ditambahkan',
      data: newUnit[0]
    });
  } catch (error) {
    console.error('Create unit properti error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 19. GET PENGAJUAN BY KOS
const getPengaduanByKos = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userResult[0].id_pengguna;

    const [kosResult] = await pool.query(
      'SELECT id_pemilik, status_verifikasi FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosResult.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    // Check if kos is approved
    if (kosResult[0].status_verifikasi !== 'approved') {
      return res.status(403).json({ message: 'Kos belum diverifikasi. Hanya kos yang sudah approved yang dapat diakses.' });
    }

    const isPemilik = kosResult[0].id_pemilik === id_pengguna;

    // Check if user is tenaga_kos (pengelola/pekerja) for this kos
    const [tenagaResult] = await pool.query(
      'SELECT id_tenaga, peran FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
      [id_pendaftaran, id_pengguna]
    );

    const isTenaga = tenagaResult.length > 0;

    if (!isPemilik && !isTenaga) {
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak memiliki akses ke kos ini.' });
    }

    const [result] = await pool.query(
      `SELECT 
        p.*, pg.nama_pengguna, pg.email, pg.nomor_telepon, pg.foto_profile, up.nama_unit, up.lantai
    FROM pengaduan p
    JOIN pengguna pg ON p.id_pengguna = pg.id_pengguna
    JOIN unit_sewa us ON p.id_unit_sewa = us.id_unit_sewa
    LEFT JOIN unit_properti up ON us.id_unit = up.id_unit
    WHERE us.id_pendaftaran = ?
    ORDER BY p.tanggal_pengaduan DESC`,
      [id_pendaftaran]
    );

    res.status(200).json(result || []);
  } catch (error) {
    console.error('Get pengaduan by kos error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 19.1. UPDATE RESpon Pengaduan
const updateResponPengaduan = async (req, res) => {
  try {
    const { id_pengaduan } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const { respon_admin, status_keluhan } = req.body;

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }
    const id_pengguna = userResult[0].id_pengguna;

    const [pengaduanResult] = await pool.query(
      `SELECT p.*, us.id_pendaftaran 
             FROM pengaduan p
             LEFT JOIN unit_sewa us ON p.id_unit_sewa = us.id_unit_sewa
             WHERE p.id_pengaduan = ?`,
      [id_pengaduan]
    );

    if (pengaduanResult.length === 0) {
      return res.status(404).json({ message: 'Pengaduan tidak ditemukan' });
    }
    const id_pendaftaran = pengaduanResult[0].id_pendaftaran;

    if (!id_pendaftaran) {
      return res.status(400).json({ message: 'Pengaduan tidak terkait dengan kos (Tidak dapat diotorisasi)' });
    }

    const [kosResult] = await pool.query(
      'SELECT id_pemilik, status_verifikasi FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosResult.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    const isPemilik = kosResult[0].id_pemilik === id_pengguna;

    const [tenagaResult] = await pool.query(
      'SELECT id_tenaga, peran FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
      [id_pendaftaran, id_pengguna]
    );

    const isTenaga = tenagaResult.length > 0;

    if (!isPemilik && !isTenaga) {
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak memiliki izin untuk mengupdate pengaduan ini.' });
    }

    const [updateResult] = await pool.query(
      `UPDATE pengaduan 
             SET respon_admin = ?, 
                 status_keluhan = ?,
                 tanggal_update = CURRENT_TIMESTAMP
             WHERE id_pengaduan = ?`,
      [respon_admin, status_keluhan, id_pengaduan]
    );

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ message: 'Pengaduan tidak ditemukan atau tidak ada perubahan' });
    }

    const [updatedPengaduan] = await pool.query(
      `SELECT * FROM pengaduan WHERE id_pengaduan = ?`,
      [id_pengaduan]
    );

    res.status(200).json({
      message: 'Respon berhasil disimpan',
      data: updatedPengaduan[0]
    });
  } catch (error) {
    console.error('Update respon pengaduan error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 20. GET PELANGGARAN BY KOS
const getPelanggaranByKos = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userResult[0].id_pengguna;

    const [kosResult] = await pool.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosResult.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    const isPemilik = kosResult[0].id_pemilik === id_pengguna;

    // Check if user is tenaga_kos (pengelola/pekerja) for this kos
    const [tenagaResult] = await pool.query(
      'SELECT id_tenaga, peran FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
      [id_pendaftaran, id_pengguna]
    );

    const isTenaga = tenagaResult.length > 0;

    if (!isPemilik && !isTenaga) {
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak memiliki akses ke kos ini.' });
    }

    const [result] = await pool.query(
      `SELECT
        pel.*,
        us.id_unit_sewa,
        us.id_pendaftaran,
        pk.nama_kos,
        pk.id_pemilik,
        penyewa.nama_pengguna AS nama_penyewa,
        penyewa.email AS email_penyewa,
        up.nama_unit,
        up.lantai
      FROM pelanggaran pel
      LEFT JOIN unit_sewa us ON pel.id_unit_sewa = us.id_unit_sewa
      LEFT JOIN pendaftaran_kos pk ON us.id_pendaftaran = pk.id_pendaftaran
      LEFT JOIN pengguna penyewa ON us.id_pengguna = penyewa.id_pengguna
      LEFT JOIN unit_properti up ON us.id_unit = up.id_unit
      WHERE us.id_pendaftaran = ?
      ORDER BY pel.tanggal_pelanggaran DESC`,
      [id_pendaftaran]
    );

    res.status(200).json(result || []);
  } catch (error) {
    console.error('Get pelanggaran by kos error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 21. GET TENAGA KOS BY KOS
const getTenagaKosByKos = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userResult[0].id_pengguna;

    const [kosResult] = await pool.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosResult.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    const isPemilik = kosResult[0].id_pemilik === id_pengguna;

    // Check if user is tenaga_kos (pengelola/pekerja) for this kos
    const [tenagaResult] = await pool.query(
      'SELECT id_tenaga, peran FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
      [id_pendaftaran, id_pengguna]
    );

    const isTenaga = tenagaResult.length > 0;

    if (!isPemilik && !isTenaga) {
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak memiliki akses ke kos ini.' });
    }

    const [result] = await pool.query(
      `SELECT 
        tk.id_tenaga,
        tk.id_pendaftaran,
        tk.id_pengguna,
        tk.peran,
        p.nama_pengguna,
        p.email,
        p.nomor_telepon,
        p.foto_profile
       FROM tenaga_kos tk
       JOIN pengguna p ON tk.id_pengguna = p.id_pengguna
       WHERE tk.id_pendaftaran = ?
       ORDER BY tk.id_tenaga DESC`,
      [id_pendaftaran]
    );

    res.status(200).json(result || []);
  } catch (error) {
    console.error('Get tenaga kos by kos error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 22. GET STOK BARANG BY KOS
const getStokBarangByKos = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userResult[0].id_pengguna;

    // Check if user is pemilik or pengelola/pekerja
    const [kosResult] = await pool.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosResult.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    const isPemilik = kosResult[0].id_pemilik === id_pengguna;

    // Check if user is tenaga_kos (pengelola/pekerja)
    const [tenagaResult] = await pool.query(
      'SELECT id_tenaga FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
      [id_pendaftaran, id_pengguna]
    );

    const isTenaga = tenagaResult.length > 0;

    if (!isPemilik && !isTenaga) {
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak memiliki akses ke kos ini.' });
    }

    const [result] = await pool.query(
      `SELECT 
        id_stok,
        id_pendaftaran,
        nama_barang,
        posisi_barang,
        jumlah as jumlah_stok,
        satuan,
        harga_satuan,
        catatan as keterangan,
        COALESCE(minimal_stok, 0) as minimal_stok,
        foto_barang,
        created_at,
        updated_at
       FROM stok_barang
       WHERE id_pendaftaran = ?
       ORDER BY created_at DESC`,
      [id_pendaftaran]
    );

    // Map to consistent format
    const mappedRows = result.map(row => ({
      id: row.id_stok,
      id_stok: row.id_stok,
      id_pendaftaran: row.id_pendaftaran,
      nama_barang: row.nama_barang,
      posisi_barang: row.posisi_barang,
      jumlah_stok: row.jumlah_stok,
      satuan: row.satuan,
      harga_satuan: Number(row.harga_satuan) || 0,
      minimal_stok: row.minimal_stok || 0,
      keterangan: row.keterangan,
      catatan: row.keterangan,
      foto_barang: row.foto_barang || null,
      created_at: row.created_at,
      updated_at: row.updated_at
    }));

    res.status(200).json(mappedRows || []);
  } catch (error) {
    console.error('Get stok barang by kos error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 30. CREATE STOK BARANG
const createStokBarang = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const {
      id_pendaftaran,
      nama_barang,
      posisi_barang,
      jumlah_stok,
      satuan,
      harga_satuan,
      catatan,
      minimal_stok,
      foto_barang
    } = req.body;

    if (!supabase_user_id) {
      await connection.rollback();
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    if (!id_pendaftaran || !nama_barang || !posisi_barang) {
      await connection.rollback();
      return res.status(400).json({ error: 'id_pendaftaran, nama_barang, dan posisi_barang wajib diisi' });
    }

    const [userResult] = await connection.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }
    const id_pengguna = userResult[0].id_pengguna;

    const [kosResult] = await connection.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosResult.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    const isPemilik = kosResult[0].id_pemilik === id_pengguna;

    const [tenagaResult] = await connection.query(
      'SELECT id_tenaga FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
      [id_pendaftaran, id_pengguna]
    );

    const isTenaga = tenagaResult.length > 0;

    if (!isPemilik && !isTenaga) {
      await connection.rollback();
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak memiliki akses ke kos ini.' });
    }

    const jumlah = Number(jumlah_stok) || 0;
    const hargaSatuan = harga_satuan ? Number(harga_satuan) : 0;
    const hargaTotal = jumlah * hargaSatuan;

    const [insertResult] = await connection.query(
      `INSERT INTO stok_barang (
                id_pendaftaran, nama_barang, posisi_barang, jumlah, satuan, harga_satuan, catatan, minimal_stok, foto_barang
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id_pendaftaran,
        nama_barang,
        posisi_barang,
        jumlah,
        satuan || 'unit',
        hargaSatuan,
        catatan || null,
        minimal_stok ? Number(minimal_stok) : 0,
        foto_barang || null
      ]
    );
    const newId = insertResult.insertId;

    // Buat transaksi_stok untuk laporan keuangan (jika jumlah > 0 dan harga_satuan > 0)
    if (jumlah > 0 && hargaSatuan > 0) {
      await connection.query(
        `INSERT INTO transaksi_stok (
                  id_stok, id_pendaftaran, jenis_transaksi, jumlah, harga_total, keterangan, id_pengguna, nama_barang
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newId,
          id_pendaftaran,
          'masuk',
          jumlah,
          hargaTotal,
          catatan || 'Stok baru ditambahkan',
          id_pengguna,
          nama_barang
        ]
      );
    }

      await connection.commit();
      connection.release();

      const [newStok] = await pool.query(
        `SELECT * FROM stok_barang WHERE id_stok = ?`,
        [newId]
      );

      if (newStok.length === 0) {
        return res.status(500).json({ message: 'Gagal mengambil data stok yang baru dibuat.' });
      }

      const dataBaru = newStok[0];
      const mappedData = {
      id: dataBaru.id_stok,
      id_stok: dataBaru.id_stok,
      id_pendaftaran: dataBaru.id_pendaftaran,
      nama_barang: dataBaru.nama_barang,
      posisi_barang: dataBaru.posisi_barang,
      jumlah_stok: dataBaru.jumlah,
      satuan: dataBaru.satuan,
      harga_satuan: Number(dataBaru.harga_satuan) || 0,
      minimal_stok: dataBaru.minimal_stok || 0,
      keterangan: dataBaru.catatan,
      catatan: dataBaru.catatan,
      foto_barang: dataBaru.foto_barang || null,
      created_at: dataBaru.created_at,
      updated_at: dataBaru.updated_at
    };

    res.status(201).json({
      message: 'Stok barang berhasil ditambahkan',
      data: mappedData
    });
  } catch (error) {
    if (connection && typeof connection.rollback === 'function') {
      await connection.rollback();
      connection.release();
    }
    console.error('Create stok barang error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 31. UPDATE STOK BARANG
const updateStokBarang = async (req, res) => {
  try {
    const { id } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const {
      nama_barang,
      posisi_barang,
      jumlah_stok,
      satuan,
      harga_satuan,
      catatan,
      minimal_stok,
      foto_barang
    } = req.body;

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );
    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }
    const id_pengguna = userResult[0].id_pengguna;

    const [stokResult] = await pool.query(
      'SELECT id_pendaftaran FROM stok_barang WHERE id_stok = ?',
      [id]
    );
    if (stokResult.length === 0) {
      return res.status(404).json({ message: 'Stok barang tidak ditemukan' });
    }
    const id_pendaftaran = stokResult[0].id_pendaftaran;

    const [kosResult] = await pool.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );
    if (kosResult.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }
    const isPemilik = kosResult[0].id_pemilik === id_pengguna;

    const [tenagaResult] = await pool.query(
      'SELECT id_tenaga FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
      [id_pendaftaran, id_pengguna]
    );
    const isTenaga = tenagaResult.length > 0;

    if (!isPemilik && !isTenaga) {
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak memiliki akses ke kos ini.' });
    }

    const [updateResult] = await pool.query(
      `UPDATE stok_barang
             SET
               nama_barang = COALESCE(?, nama_barang),
               posisi_barang = COALESCE(?, posisi_barang),
               jumlah = COALESCE(?, jumlah),
               satuan = COALESCE(?, satuan),
               harga_satuan = COALESCE(?, harga_satuan),
               catatan = COALESCE(?, catatan),
               minimal_stok = COALESCE(?, minimal_stok),
               foto_barang = COALESCE(?, foto_barang),
               updated_at = NOW()
             WHERE id_stok = ?`,
      [
        nama_barang || null,
        posisi_barang || null,
        typeof jumlah_stok === 'number' ? jumlah_stok : (jumlah_stok ? Number(jumlah_stok) : null),
        satuan || null,
        typeof harga_satuan === 'number' ? harga_satuan : (harga_satuan ? Number(harga_satuan) : null),
        catatan || null,
        typeof minimal_stok === 'number' ? minimal_stok : (minimal_stok ? Number(minimal_stok) : null),
        foto_barang || null,
        id
      ]
    );

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ message: 'Stok barang tidak ditemukan atau tidak ada perubahan' });
    }

    const [updatedStok] = await pool.query(
      `SELECT * FROM stok_barang WHERE id_stok = ?`,
      [id]
    );

    if (updatedStok.length === 0) {
      return res.status(500).json({ message: 'Gagal mengambil data stok yang baru diperbarui.' });
    }

    const dataBaru = updatedStok[0];
    const mappedData = {
      id: dataBaru.id_stok,
      id_stok: dataBaru.id_stok,
      id_pendaftaran: dataBaru.id_pendaftaran,
      nama_barang: dataBaru.nama_barang,
      posisi_barang: dataBaru.posisi_barang,
      jumlah_stok: dataBaru.jumlah,
      satuan: dataBaru.satuan,
      harga_satuan: Number(dataBaru.harga_satuan) || 0,
      minimal_stok: dataBaru.minimal_stok || 0,
      keterangan: dataBaru.catatan,
      catatan: dataBaru.catatan,
      foto_barang: dataBaru.foto_barang || null,
      created_at: dataBaru.created_at,
      updated_at: dataBaru.updated_at
    };

    res.status(200).json({
      message: 'Stok barang berhasil diperbarui',
      data: mappedData
    });
  } catch (error) {
    console.error('Update stok barang error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 32. DELETE STOK BARANG
const deleteStokBarang = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const { id } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      await connection.rollback();
      connection.release();
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await connection.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }
    const id_pengguna = userResult[0].id_pengguna;

    const [stokResult] = await connection.query(
      'SELECT id_pendaftaran, jumlah, harga_satuan, nama_barang FROM stok_barang WHERE id_stok = ?',
      [id]
    );

    if (stokResult.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ message: 'Stok barang tidak ditemukan' });
    }
    const id_pendaftaran = stokResult[0].id_pendaftaran;
    const stokInfo = stokResult[0];
    const jumlahStok = stokInfo.jumlah || 0;
    const hargaSatuan = Number(stokInfo.harga_satuan) || 0;
    const hargaTotal = jumlahStok * hargaSatuan;
    const namaBarang = stokInfo.nama_barang || 'Barang Dihapus';

    const [kosResult] = await connection.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosResult.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ message: 'Kos terkait tidak ditemukan' });
    }

    const isPemilik = kosResult[0].id_pemilik === id_pengguna;

    const [tenagaResult] = await connection.query(
      'SELECT id_tenaga FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
      [id_pendaftaran, id_pengguna]
    );
    const isTenaga = tenagaResult.length > 0;

    if (!isPemilik && !isTenaga) {
      await connection.rollback();
      connection.release();
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak memiliki akses ke kos ini.' });
    }

    // Buat transaksi_stok untuk laporan keuangan (jika jumlah > 0 dan harga_satuan > 0)
    if (jumlahStok > 0 && hargaSatuan > 0) {
      await connection.query(
        `INSERT INTO transaksi_stok (
                  id_stok, id_pendaftaran, jenis_transaksi, jumlah, harga_total, keterangan, id_pengguna, nama_barang
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id, // id_stok akan menjadi NULL setelah stok dihapus karena ON DELETE SET NULL
          id_pendaftaran,
          'keluar',
          jumlahStok,
          hargaTotal,
          'Stok barang dihapus',
          id_pengguna,
          namaBarang
        ]
      );
    }

    // Hapus stok barang
    const [deleteResult] = await connection.query(
      'DELETE FROM stok_barang WHERE id_stok = ?',
      [id]
    );

    if (deleteResult.affectedRows === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ message: 'Stok barang tidak ditemukan (sudah terhapus)' });
    }

    await connection.commit();
    connection.release();
    res.status(200).json({ message: 'Stok barang berhasil dihapus' });
  } catch (error) {
    if (connection && typeof connection.rollback === 'function') {
      await connection.rollback();
    }
    if (connection && typeof connection.release === 'function') {
      connection.release();
    }
    console.error('Delete stok barang error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 33. UPDATE QUANTITY STOK BARANG (tambah/kurang dengan tracking transaksi)
const updateQuantityStok = async (req, res) => {
  // Gunakan getConnection() untuk mengelola transaksi
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction(); // Mulai Transaksi ACID

    const { id } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];
    const { jumlah, jenis_transaksi, keterangan } = req.body;

    if (!supabase_user_id) {
      await connection.rollback();
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    if (!jumlah || jumlah === 0) {
      await connection.rollback();
      return res.status(400).json({ message: 'Jumlah harus diisi dan tidak boleh 0' });
    }

    const jumlahInt = parseInt(jumlah, 10);
    if (isNaN(jumlahInt)) {
      await connection.rollback();
      return res.status(400).json({ message: 'Jumlah harus berupa angka' });
    }

    // 1. Get user info
    const [userResult] = await connection.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }
    const id_pengguna = userResult[0].id_pengguna;

    // 2. Get stok barang info untuk otorisasi dan perhitungan
    const [stokResult] = await connection.query(
      'SELECT id_stok, id_pendaftaran, jumlah, harga_satuan, nama_barang, posisi_barang, satuan, catatan, minimal_stok, created_at, updated_at FROM stok_barang WHERE id_stok = ?',
      [id]
    );

    if (stokResult.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Stok barang tidak ditemukan' });
    }

    const stok = stokResult[0];
    const id_pendaftaran = stok.id_pendaftaran;
    const jumlahSekarang = parseInt(stok.jumlah, 10);
    const hargaSatuan = parseFloat(stok.harga_satuan) || 0;

    // 3. Check access (Pemilik atau Tenaga Kos)
    const [kosResult] = await connection.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosResult.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    const isPemilik = kosResult[0].id_pemilik === id_pengguna;
    const [tenagaResult] = await connection.query(
      'SELECT id_tenaga FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
      [id_pendaftaran, id_pengguna]
    );
    const isTenaga = tenagaResult.length > 0;

    if (!isPemilik && !isTenaga) {
      await connection.rollback();
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak memiliki akses ke kos ini.' });
    }

    // 4. Perhitungan Stok Baru dan Pengecekan
    const jumlahBaru = jumlahSekarang + jumlahInt;
    if (jumlahBaru < 0) {
      await connection.rollback();
      return res.status(400).json({ message: `Jumlah stok tidak boleh negatif. Stok saat ini: ${jumlahSekarang}` });
    }

    // 5. Persiapan Transaksi
    const jenis = jenis_transaksi || (jumlahInt > 0 ? 'masuk' : 'keluar');
    const jumlahAbsolut = Math.abs(jumlahInt);
    const hargaTotal = jumlahAbsolut * hargaSatuan;

    // 6. UPDATE stok_barang (Tanpa RETURNING *)
    const [updateResult] = await connection.query(
      `UPDATE stok_barang
             SET jumlah = ?, updated_at = NOW()
             WHERE id_stok = ?`,
      [jumlahBaru, id]
    );

    if (updateResult.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Gagal update stok barang.' });
    }

    // Ambil data stok yang baru diperbarui
    const [updatedStok] = await connection.query(
      `SELECT * FROM stok_barang WHERE id_stok = ?`,
      [id]
    );

    // 7. CREATE transaksi_stok (dengan nama_barang untuk history)
    const namaBarang = updatedStok[0]?.nama_barang || null;
    const [transaksiInsertResult] = await connection.query(
      `INSERT INTO transaksi_stok (
                id_stok, id_pendaftaran, jenis_transaksi, jumlah, harga_total, keterangan, id_pengguna, nama_barang
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        id_pendaftaran,
        jenis,
        jumlahAbsolut,
        hargaTotal,
        keterangan || null,
        id_pengguna,
        namaBarang
      ]
    );
    const newTransaksiId = transaksiInsertResult.insertId;

    // Ambil data transaksi yang baru dibuat
    const [newTransaksi] = await connection.query(
      `SELECT * FROM transaksi_stok WHERE id_transaksi = ?`,
      [newTransaksiId]
    );

    // 8. COMMIT Transaksi
    await connection.commit();

    // 9. Mapping Hasil
    const dataBaru = updatedStok[0];
    const mappedData = {
      id: dataBaru.id_stok,
      id_stok: dataBaru.id_stok,
      id_pendaftaran: dataBaru.id_pendaftaran,
      nama_barang: dataBaru.nama_barang,
      posisi_barang: dataBaru.posisi_barang,
      jumlah_stok: dataBaru.jumlah,
      satuan: dataBaru.satuan,
      harga_satuan: Number(dataBaru.harga_satuan) || 0,
      minimal_stok: dataBaru.minimal_stok || 0,
      keterangan: dataBaru.catatan,
      catatan: dataBaru.catatan,
      created_at: dataBaru.created_at,
      updated_at: dataBaru.updated_at
    };

    const dataTransaksi = newTransaksi[0];
    const mappedTransaksi = {
      id_transaksi: dataTransaksi.id_transaksi,
      jenis_transaksi: dataTransaksi.jenis_transaksi,
      jumlah: dataTransaksi.jumlah,
      harga_total: Number(dataTransaksi.harga_total) || 0,
      keterangan: dataTransaksi.keterangan,
      created_at: dataTransaksi.created_at
    };

    res.status(200).json({
      message: `Stok berhasil ${jenis === 'masuk' ? 'ditambahkan' : 'dikurangi'}`,
      data: mappedData,
      transaksi: mappedTransaksi
    });

  } catch (error) {
    // ROLLBACK jika ada kesalahan di tengah transaksi
    await connection.rollback();
    console.error('Update quantity stok error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  } finally {
    // Pastikan koneksi dilepaskan
    connection.release();
  }
};

// 37. GET TRANSAKSI STOK BY KOS (untuk laporan keuangan)
const getTransaksiStokByKos = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userResult[0].id_pengguna;

    // Check if user is pemilik or tenaga_kos (pengelola/pekerja)
    const [kosResult] = await pool.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosResult.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    const isPemilik = kosResult[0].id_pemilik === id_pengguna;

    const [tenagaResult] = await pool.query(
      'SELECT id_tenaga FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
      [id_pendaftaran, id_pengguna]
    );

    const isTenaga = tenagaResult.length > 0;

    if (!isPemilik && !isTenaga) {
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak memiliki akses ke kos ini.' });
    }

    const [result] = await pool.query(
      `SELECT 
        ts.*,
        COALESCE(ts.nama_barang, sb.nama_barang, 'Barang Dihapus') as nama_barang
      FROM transaksi_stok ts
      LEFT JOIN stok_barang sb ON ts.id_stok = sb.id_stok
      WHERE ts.id_pendaftaran = ?
      ORDER BY ts.created_at DESC`,
      [id_pendaftaran]
    );

    res.status(200).json(result || []);
  } catch (error) {
    console.error('Get transaksi stok by kos error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 38. UPDATE INFORMASI KOS (REVISI)
const updateInformasiKos = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userResult[0].id_pengguna;

    // --- Otorisasi: Check if user is pemilik or pengelola ---
    const [kosResult] = await pool.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosResult.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    const isPemilik = kosResult[0].id_pemilik === id_pengguna;

    const [tenagaResult] = await pool.query(
      'SELECT id_tenaga, peran FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
      [id_pendaftaran, id_pengguna]
    );

    const isPengelola = tenagaResult.length > 0 && tenagaResult[0].peran === 'pengelola';

    if (!isPemilik && !isPengelola) {
      return res.status(403).json({ message: 'Akses ditolak. Anda tidak memiliki akses untuk mengedit informasi kos ini.' });
    }

    const { alamat_lengkap, kota, provinsi, fasilitas_umum, dokumentasi, peraturan, foto_kos } = req.body;

    // --- Dynamic Query Builder ---
    const updateFields = [];
    const updateValues = [];

    if (alamat_lengkap !== undefined) {
      updateFields.push(`alamat_lengkap = ?`);
      updateValues.push(alamat_lengkap);
    }

    if (kota !== undefined) {
      updateFields.push(`kota = ?`);
      updateValues.push(kota);
    }

    if (provinsi !== undefined) {
      updateFields.push(`provinsi = ?`);
      updateValues.push(provinsi);
    }

    if (fasilitas_umum !== undefined) {
      // Jika dikirim, gunakan nilainya, jika kosong (''), gunakan null
      updateFields.push(`fasilitas_umum = ?`);
      updateValues.push(fasilitas_umum || null);
    }

    if (dokumentasi !== undefined) {
      updateFields.push(`dokumentasi = ?`);
      updateValues.push(dokumentasi || null);
    }

    if (peraturan !== undefined) {
      updateFields.push(`peraturan = ?`);
      updateValues.push(peraturan || null);
    }

    if (foto_kos !== undefined) {
      updateFields.push(`foto_kos = ?`);
      updateValues.push(foto_kos || null);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'Tidak ada data yang akan diupdate' });
    }

    // Tambahkan ID sebagai parameter terakhir untuk WHERE clause
    updateValues.push(id_pendaftaran);

    // --- Eksekusi UPDATE (Hapus RETURNING *) ---
    let updateResult;
    try {
      [updateResult] = await pool.query(
        `UPDATE pendaftaran_kos 
               SET ${updateFields.join(', ')}
               WHERE id_pendaftaran = ?`,
        updateValues
      );
    } catch (updateError) {
      // Handle data too long error for foto_kos
      if (updateError.code === 'ER_DATA_TOO_LONG' && foto_kos !== undefined) {
        console.error('Foto kos terlalu besar untuk kolom. Mencoba memperbaiki kolom...');
        
        // Try to fix the column to LONGTEXT
        try {
          await pool.query(`
            ALTER TABLE pendaftaran_kos 
            MODIFY COLUMN foto_kos LONGTEXT
          `);
          console.log('Kolom foto_kos berhasil diperbaiki menjadi LONGTEXT, retrying update...');
          
          // Retry the update
          [updateResult] = await pool.query(
            `UPDATE pendaftaran_kos 
                   SET ${updateFields.join(', ')}
                   WHERE id_pendaftaran = ?`,
            updateValues
          );
        } catch (fixError) {
          console.error('Error fixing foto_kos column:', fixError.message);
          return res.status(400).json({ 
            message: 'Foto kos terlalu besar. Silakan gunakan gambar yang lebih kecil atau hubungi administrator untuk memperbaiki database.',
            error: 'ER_DATA_TOO_LONG'
          });
        }
      } else {
        throw updateError;
      }
    }

    if (updateResult.affectedRows === 0) {
      // 404 jika ID tidak ditemukan, meskipun sudah dicheck sebelumnya.
      return res.status(404).json({ message: 'Kos tidak ditemukan atau tidak ada perubahan data.' });
    }

    // --- Ambil data yang baru diperbarui ---
    const [updatedKos] = await pool.query(
      `SELECT * FROM pendaftaran_kos WHERE id_pendaftaran = ?`,
      [id_pendaftaran]
    );

    res.status(200).json({
      message: 'Informasi kos berhasil diupdate',
      data: updatedKos[0]
    });
  } catch (error) {
    console.error('Update informasi kos error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// UPDATE PENDAFTARAN KOS (untuk edit data pendaftaran)
const updatePendaftaranKos = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userResult[0].id_pengguna;

    // Check if user is the owner of this pendaftaran
    const [kosResult] = await pool.query(
      'SELECT id_pemilik, status_verifikasi FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosResult.length === 0) {
      return res.status(404).json({ message: 'Pendaftaran kos tidak ditemukan' });
    }

    if (kosResult[0].id_pemilik !== id_pengguna) {
      return res.status(403).json({ message: 'Akses ditolak. Anda bukan pemilik pendaftaran ini.' });
    }

    // Only allow update if status is pending or rejected
    const currentStatus = kosResult[0].status_verifikasi;
    if (currentStatus === 'approved') {
      return res.status(400).json({ message: 'Tidak dapat mengedit pendaftaran yang sudah disetujui. Gunakan fitur update informasi kos.' });
    }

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

    // Build update query dynamically
    const updateFields = [];
    const updateValues = [];

    if (nama_pemilik !== undefined) {
      updateFields.push('nama_pemilik = ?');
      updateValues.push(nama_pemilik);
    }

    if (nama_kos !== undefined) {
      updateFields.push('nama_kos = ?');
      updateValues.push(nama_kos);
    }

    if (alamat_lengkap !== undefined) {
      updateFields.push('alamat_lengkap = ?');
      updateValues.push(alamat_lengkap);
    }

    if (kota !== undefined) {
      updateFields.push('kota = ?');
      updateValues.push(kota);
    }

    if (provinsi !== undefined) {
      updateFields.push('provinsi = ?');
      updateValues.push(provinsi);
    }

    if (catatan !== undefined) {
      updateFields.push('catatan = ?');
      updateValues.push(catatan || null);
    }

    if (fasilitas_umum !== undefined) {
      updateFields.push('fasilitas_umum = ?');
      updateValues.push(fasilitas_umum || null);
    }

    if (foto_kos !== undefined) {
      updateFields.push('foto_kos = ?');
      updateValues.push(foto_kos || null);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'Tidak ada data yang akan diupdate' });
    }

    updateValues.push(id_pendaftaran);

    // Execute update
    let updateResult;
    try {
      [updateResult] = await pool.query(
        `UPDATE pendaftaran_kos 
         SET ${updateFields.join(', ')}
         WHERE id_pendaftaran = ?`,
        updateValues
      );
    } catch (updateError) {
      // Handle data too long error for foto_kos
      if (updateError.code === 'ER_DATA_TOO_LONG' && foto_kos !== undefined) {
        try {
          await pool.query(`
            ALTER TABLE pendaftaran_kos 
            MODIFY COLUMN foto_kos LONGTEXT
          `);
          [updateResult] = await pool.query(
            `UPDATE pendaftaran_kos 
             SET ${updateFields.join(', ')}
             WHERE id_pendaftaran = ?`,
            updateValues
          );
        } catch (fixError) {
          return res.status(400).json({ 
            message: 'Foto kos terlalu besar. Silakan gunakan gambar yang lebih kecil.',
            error: 'ER_DATA_TOO_LONG'
          });
        }
      } else {
        throw updateError;
      }
    }

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ message: 'Pendaftaran kos tidak ditemukan atau tidak ada perubahan data.' });
    }

    // Get updated data
    const [updatedKos] = await pool.query(
      'SELECT * FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    res.status(200).json({
      message: 'Pendaftaran kos berhasil diupdate',
      data: updatedKos[0]
    });
  } catch (error) {
    console.error('Update pendaftaran kos error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// RESUBMIT PENDAFTARAN KOS (ubah status ke pending)
const resubmitPendaftaranKos = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userResult[0].id_pengguna;

    // Check if user is the owner of this pendaftaran
    const [kosResult] = await pool.query(
      'SELECT id_pemilik, status_verifikasi FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosResult.length === 0) {
      return res.status(404).json({ message: 'Pendaftaran kos tidak ditemukan' });
    }

    if (kosResult[0].id_pemilik !== id_pengguna) {
      return res.status(403).json({ message: 'Akses ditolak. Anda bukan pemilik pendaftaran ini.' });
    }

    // Only allow resubmit if status is rejected
    const currentStatus = kosResult[0].status_verifikasi;
    if (currentStatus === 'approved') {
      return res.status(400).json({ message: 'Pendaftaran sudah disetujui, tidak perlu resubmit.' });
    }

    if (currentStatus === 'pending') {
      return res.status(400).json({ message: 'Pendaftaran masih dalam proses verifikasi.' });
    }

    // Update status to pending and clear catatan_penolakan
    const [updateResult] = await pool.query(
      `UPDATE pendaftaran_kos 
       SET status_verifikasi = 'pending', catatan_penolakan = NULL
       WHERE id_pendaftaran = ?`,
      [id_pendaftaran]
    );

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ message: 'Gagal mengupdate status pendaftaran.' });
    }

    // Get updated data
    const [updatedKos] = await pool.query(
      'SELECT * FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    res.status(200).json({
      message: 'Pendaftaran kos berhasil diajukan ulang',
      data: updatedKos[0]
    });
  } catch (error) {
    console.error('Resubmit pendaftaran kos error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 39. CREATE JADWAL PEKERJA
const createJadwalPekerja = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const {
      id_pendaftaran,
      id_pekerja,
      judul_pekerjaan,
      deskripsi,
      jenis_pekerjaan,
      hari_jadwal,
      waktu_jadwal,
      tanggal_deadline
    } = req.body;

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    if (!id_pendaftaran || !id_pekerja || !judul_pekerjaan || !jenis_pekerjaan || !hari_jadwal) {
      return res.status(400).json({ message: 'Data wajib (id_pendaftaran, id_pekerja, judul_pekerjaan, jenis_pekerjaan, hari_jadwal) tidak lengkap' });
    }

    // Pastikan id_pendaftaran adalah integer
    const parsed_id_pendaftaran = parseInt(id_pendaftaran, 10);
    if (isNaN(parsed_id_pendaftaran)) {
      return res.status(400).json({ message: 'id_pendaftaran tidak valid' });
    }

    // Pastikan id_pekerja adalah integer
    const parsed_id_pekerja = parseInt(id_pekerja, 10);
    if (isNaN(parsed_id_pekerja)) {
      return res.status(400).json({ message: 'id_pekerja tidak valid' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }
    // Pastikan id_pengguna adalah integer untuk konsistensi dengan tabel tenaga_kos
    const id_pengguna = parseInt(userResult[0].id_pengguna, 10);
    if (isNaN(id_pengguna)) {
      return res.status(400).json({ message: 'id_pengguna tidak valid' });
    }
    
    console.log('DEBUG createJadwal - User lookup:', {
      supabase_user_id,
      found_id_pengguna: userResult[0].id_pengguna,
      parsed_id_pengguna: id_pengguna,
      original_id_pendaftaran: id_pendaftaran,
      parsed_id_pendaftaran: parsed_id_pendaftaran
    });

    const [kosResult] = await pool.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [parsed_id_pendaftaran]
    );

    if (kosResult.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    // Pastikan id_pemilik juga integer untuk perbandingan yang konsisten
    const id_pemilik = parseInt(kosResult[0].id_pemilik, 10);
    const isPemilik = id_pemilik === id_pengguna;

    // Pengecekan tenaga_kos dengan tipe data yang konsisten
    // Coba beberapa variasi query untuk memastikan menemukan data
    let isPengelola = false;
    let tenagaResult = [];
    
    // Query 1: Dengan filter status
    [tenagaResult] = await pool.query(
      'SELECT id_tenaga, peran, id_pendaftaran, id_pengguna, status FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ? AND (status IS NULL OR status = ?)',
      [parsed_id_pendaftaran, id_pengguna, 'aktif']
    );
    
    if (tenagaResult.length > 0) {
      // Cek semua item dalam array, bukan hanya yang pertama
      isPengelola = tenagaResult.some(tk => tk.peran === 'pengelola');
      console.log('Found tenaga_kos with status filter:', tenagaResult);
      console.log('isPengelola check:', isPengelola, 'from roles:', tenagaResult.map(tk => tk.peran));
    } else {
      // Query 2: Tanpa filter status
      const [tenagaResultAlt] = await pool.query(
        'SELECT id_tenaga, peran, id_pendaftaran, id_pengguna, status FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
        [parsed_id_pendaftaran, id_pengguna]
      );
      if (tenagaResultAlt.length > 0) {
        // Cek semua item dalam array, bukan hanya yang pertama
        isPengelola = tenagaResultAlt.some(tk => tk.peran === 'pengelola');
        tenagaResult = tenagaResultAlt;
        console.log('Found tenaga_kos without status filter:', tenagaResultAlt);
        console.log('isPengelola check:', isPengelola, 'from roles:', tenagaResultAlt.map(tk => tk.peran));
      } else {
        // Query 3: Cek dengan casting eksplisit
        const [tenagaResultCast] = await pool.query(
          'SELECT id_tenaga, peran, id_pendaftaran, id_pengguna, status FROM tenaga_kos WHERE CAST(id_pendaftaran AS UNSIGNED) = ? AND CAST(id_pengguna AS UNSIGNED) = ?',
          [parsed_id_pendaftaran, id_pengguna]
        );
        if (tenagaResultCast.length > 0) {
          // Cek semua item dalam array, bukan hanya yang pertama
          isPengelola = tenagaResultCast.some(tk => tk.peran === 'pengelola');
          tenagaResult = tenagaResultCast;
          console.log('Found tenaga_kos with CAST:', tenagaResultCast);
          console.log('isPengelola check:', isPengelola, 'from roles:', tenagaResultCast.map(tk => tk.peran));
        } else {
          // Debug: Cek semua data tenaga_kos untuk id_pendaftaran ini
          const [allTenagaKos] = await pool.query(
            'SELECT id_tenaga, peran, id_pendaftaran, id_pengguna, status FROM tenaga_kos WHERE id_pendaftaran = ?',
            [parsed_id_pendaftaran]
          );
          console.log('DEBUG - All tenaga_kos for id_pendaftaran', parsed_id_pendaftaran, ':', allTenagaKos);
          console.log('DEBUG - Looking for id_pengguna:', id_pengguna, 'type:', typeof id_pengguna);
          // Cek juga dengan id_pengguna saja
          const [allTenagaKosByUser] = await pool.query(
            'SELECT id_tenaga, peran, id_pendaftaran, id_pengguna, status FROM tenaga_kos WHERE id_pengguna = ?',
            [id_pengguna]
          );
          console.log('DEBUG - All tenaga_kos for id_pengguna', id_pengguna, ':', allTenagaKosByUser);
          
          // Cek apakah ada match dengan perbandingan manual (fallback terakhir)
          if (allTenagaKos.length > 0) {
            const match = allTenagaKos.find(tk => {
              const tkIdPendaftaran = parseInt(tk.id_pendaftaran, 10);
              const tkIdPengguna = parseInt(tk.id_pengguna, 10);
              const isMatch = tkIdPendaftaran === parsed_id_pendaftaran && 
                             tkIdPengguna === id_pengguna && 
                             tk.peran === 'pengelola';
              if (!isMatch) {
                console.log('Manual comparison failed:', {
                  tk_id_pendaftaran: tk.id_pendaftaran,
                  tk_id_pendaftaran_parsed: tkIdPendaftaran,
                  looking_for_id_pendaftaran: parsed_id_pendaftaran,
                  tk_id_pengguna: tk.id_pengguna,
                  tk_id_pengguna_parsed: tkIdPengguna,
                  looking_for_id_pengguna: id_pengguna,
                  tk_peran: tk.peran,
                  looking_for_peran: 'pengelola'
                });
              }
              return isMatch;
            });
            if (match) {
              isPengelola = true;
              tenagaResult = [match];
              console.log('✅ Found match with manual comparison:', match);
            } else {
              console.log('❌ No match found even with manual comparison');
            }
          } else if (allTenagaKosByUser.length > 0) {
            // Coba match dari allTenagaKosByUser juga
            const match = allTenagaKosByUser.find(tk => {
              const tkIdPendaftaran = parseInt(tk.id_pendaftaran, 10);
              const tkIdPengguna = parseInt(tk.id_pengguna, 10);
              return tkIdPendaftaran === parsed_id_pendaftaran && 
                     tkIdPengguna === id_pengguna && 
                     tk.peran === 'pengelola';
            });
            if (match) {
              isPengelola = true;
              tenagaResult = [match];
              console.log('✅ Found match from allTenagaKosByUser:', match);
            }
          }
        }
      }
    }

    // Debug logging dengan detail lengkap
    console.log('Create jadwal - Authorization check:', {
      supabase_user_id,
      id_pengguna,
      id_pengguna_type: typeof id_pengguna,
      id_pendaftaran: parsed_id_pendaftaran,
      id_pendaftaran_type: typeof parsed_id_pendaftaran,
      id_pemilik: id_pemilik,
      id_pemilik_type: typeof id_pemilik,
      isPemilik,
      tenagaResult_count: tenagaResult.length,
      tenagaResult: tenagaResult.length > 0 ? tenagaResult : [],
      isPengelola,
      final_authorization: isPemilik || isPengelola
    });

    if (!isPemilik && !isPengelola) {
      return res.status(403).json({ message: 'Akses ditolak. Hanya pemilik atau pengelola yang dapat membuat jadwal.' });
    }

    const [pekerjaCheck] = await pool.query(
      "SELECT id_tenaga FROM tenaga_kos WHERE id_tenaga = ? AND id_pendaftaran = ? AND peran = 'pekerja'", // Memastikan peran adalah 'pekerja'
      [parsed_id_pekerja, parsed_id_pendaftaran]
    );

    if (pekerjaCheck.length === 0) {
      return res.status(404).json({ message: 'Pekerja tidak ditemukan atau tidak terdaftar sebagai pekerja di kos ini' });
    }


    // Set status default ke 'aktif' untuk jadwal baru (belum deadline)
    const statusJadwal = 'aktif';
    
    let insertResult;
    try {
      [insertResult] = await pool.query(
        `INSERT INTO jadwal_pekerja (
                  id_pendaftaran, id_pekerja, judul_pekerjaan, deskripsi, jenis_pekerjaan,
                  hari_jadwal, waktu_jadwal, tanggal_deadline, status
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          parsed_id_pendaftaran,
          parsed_id_pekerja,
          judul_pekerjaan,
          deskripsi || null,
          jenis_pekerjaan,
          hari_jadwal,
          waktu_jadwal || null,
          tanggal_deadline || null,
          statusJadwal
        ]
      );
    } catch (insertError) {
      // Jika error karena status tidak valid, coba update schema dulu
      if (insertError.code === 'WARN_DATA_TRUNCATED' || insertError.errno === 1265 || insertError.sqlState === '01000') {
        console.warn('Status column issue detected, attempting to fix schema...');
        try {
          // Update ENUM untuk memastikan 'aktif' ada
          await pool.query(`
            ALTER TABLE jadwal_pekerja 
            MODIFY COLUMN status ENUM('aktif','terjadwal','selesai','dibatalkan') DEFAULT 'aktif'
          `);
          console.log('Schema updated, retrying insert...');
          // Retry insert
          [insertResult] = await pool.query(
            `INSERT INTO jadwal_pekerja (
                      id_pendaftaran, id_pekerja, judul_pekerjaan, deskripsi, jenis_pekerjaan,
                      hari_jadwal, waktu_jadwal, tanggal_deadline, status
                  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              parsed_id_pendaftaran,
              parsed_id_pekerja,
              judul_pekerjaan,
              deskripsi || null,
              jenis_pekerjaan,
              hari_jadwal,
              waktu_jadwal || null,
              tanggal_deadline || null,
              statusJadwal
            ]
          );
        } catch (retryError) {
          console.error('Error retrying insert after schema update:', retryError);
          // Jika masih error, coba lagi tanpa status (biarkan default)
          try {
            [insertResult] = await pool.query(
              `INSERT INTO jadwal_pekerja (
                        id_pendaftaran, id_pekerja, judul_pekerjaan, deskripsi, jenis_pekerjaan,
                        hari_jadwal, waktu_jadwal, tanggal_deadline
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                parsed_id_pendaftaran,
                parsed_id_pekerja,
                judul_pekerjaan,
                deskripsi || null,
                jenis_pekerjaan,
                hari_jadwal,
                waktu_jadwal || null,
                tanggal_deadline || null
              ]
            );
            console.log('Insert berhasil tanpa status (menggunakan default)');
          } catch (finalError) {
            console.error('Error on final retry:', finalError);
            return res.status(500).json({ 
              message: 'Gagal membuat jadwal pekerja setelah memperbaiki schema', 
              error: finalError.message 
            });
          }
        }
      } else {
        // Error lain selain status truncation
        console.error('Create jadwal pekerja error:', insertError);
        return res.status(500).json({ 
          message: 'Gagal membuat jadwal pekerja', 
          error: insertError.message 
        });
      }
    }
    const newId = insertResult.insertId;

    const [newJadwal] = await pool.query(
      `SELECT * FROM jadwal_pekerja WHERE id_jadwal = ?`,
      [newId]
    );

    if (newJadwal.length === 0) {
      return res.status(500).json({ message: 'Jadwal berhasil dibuat, tetapi gagal diambil kembali.' });
    }

    res.status(201).json({
      message: 'Jadwal pekerja berhasil dibuat',
      data: newJadwal[0]
    });
  } catch (error) {
    console.error('Create jadwal pekerja error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 39. GET JADWAL PEKERJA BY KOS
const getJadwalPekerjaByKos = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userResult[0].id_pengguna;

    // Check access
    const [kosResult] = await pool.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosResult.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    const isPemilik = kosResult[0].id_pemilik === id_pengguna;

    const [tenagaResult] = await pool.query(
      'SELECT id_tenaga, peran FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
      [id_pendaftaran, id_pengguna]
    );

    const isTenaga = tenagaResult.length > 0;

    if (!isPemilik && !isTenaga) {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    const [result] = await pool.query(
      `SELECT 
        jp.*,
        tk.id_pengguna as id_pengguna_pekerja,
        p.nama_pengguna as nama_pekerja,
        p.email as email_pekerja
       FROM jadwal_pekerja jp
       LEFT JOIN tenaga_kos tk ON jp.id_pekerja = tk.id_tenaga
       LEFT JOIN pengguna p ON tk.id_pengguna = p.id_pengguna
       WHERE jp.id_pendaftaran = ?
       ORDER BY jp.created_at DESC`,
      [id_pendaftaran]
    );

    res.status(200).json(result || []);
  } catch (error) {
    console.error('Get jadwal pekerja error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 40. GET JADWAL PEKERJA BY PEKERJA (untuk pekerja melihat jadwal mereka)
const getJadwalPekerjaByPekerja = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userResult[0].id_pengguna;

    // Get pekerja's tenaga_kos records (tidak filter status karena mungkin belum ada kolom status)
    const [tenagaResult] = await pool.query(
      'SELECT id_tenaga, id_pendaftaran FROM tenaga_kos WHERE id_pengguna = ? AND peran = ?',
      [id_pengguna, 'pekerja']
    );

    console.log('DEBUG getJadwalPekerjaByPekerja - tenagaResult:', {
      id_pengguna,
      tenagaResult_count: tenagaResult.length,
      tenagaResult: tenagaResult
    });

    if (tenagaResult.length === 0) {
      console.log('DEBUG - No tenaga_kos records found for pekerja');
      return res.status(200).json([]);
    }

    const idTenagaList = tenagaResult.map(t => t.id_tenaga);

    if (idTenagaList.length === 0) {
      console.log('DEBUG - idTenagaList is empty');
      return res.status(200).json([]);
    }

    console.log('DEBUG - idTenagaList:', idTenagaList);

    // MySQL menggunakan IN (?) untuk array, bukan ANY(?::int[])
    const placeholders = idTenagaList.map(() => '?').join(',');
    
    // Query jadwal - tampilkan semua jadwal yang belum selesai atau dibatalkan
    // Filter hanya untuk mengecualikan jadwal yang sudah selesai atau dibatalkan
    const [result] = await pool.query(
      `SELECT 
        jp.*,
        pk.nama_kos,
        pk.alamat_lengkap
       FROM jadwal_pekerja jp
       LEFT JOIN pendaftaran_kos pk ON jp.id_pendaftaran = pk.id_pendaftaran
       WHERE jp.id_pekerja IN (${placeholders})
         AND (jp.status IS NULL OR jp.status != 'selesai' AND jp.status != 'dibatalkan')
       ORDER BY jp.tanggal_deadline ASC, jp.created_at DESC`,
      idTenagaList
    );

    console.log('DEBUG getJadwalPekerjaByPekerja - result:', {
      result_count: result.length,
      result: result
    });

    res.status(200).json(result || []);
  } catch (error) {
    console.error('Get jadwal pekerja by pekerja error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 41. UPDATE JADWAL PEKERJA
const updateJadwalPekerja = async (req, res) => {
  try {
    const { id } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const {
      judul_pekerjaan,
      deskripsi,
      jenis_pekerjaan,
      hari_jadwal,
      waktu_jadwal,
      tanggal_deadline,
      status
    } = req.body;

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }
    const id_pengguna = userResult[0].id_pengguna;

    // Pastikan id adalah integer
    const parsedId = parseInt(id, 10);
    if (isNaN(parsedId)) {
      return res.status(400).json({ message: 'ID jadwal tidak valid' });
    }
    
    const [jadwalResult] = await pool.query(
      'SELECT id_pendaftaran FROM jadwal_pekerja WHERE id_jadwal = ?',
      [parsedId]
    );

    if (jadwalResult.length === 0) {
      return res.status(404).json({ message: 'Jadwal tidak ditemukan' });
    }
    const id_pendaftaran = jadwalResult[0].id_pendaftaran;

    const [kosResult] = await pool.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    const isPemilik = kosResult[0].id_pemilik === id_pengguna;

    const [tenagaResult] = await pool.query(
      'SELECT id_tenaga, peran FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
      [id_pendaftaran, id_pengguna]
    );

    const isPengelola = tenagaResult.length > 0 && tenagaResult[0].peran === 'pengelola';

    if (!isPemilik && !isPengelola) {
      return res.status(403).json({ message: 'Akses ditolak. Hanya pemilik atau pengelola yang dapat mengubah jadwal.' });
    }

    // Konversi tanggal_deadline dari ISO string ke format MySQL DATE (YYYY-MM-DD)
    // Periksa apakah tanggal_deadline ada di request body (termasuk null atau empty string)
    const hasTanggalDeadline = 'tanggal_deadline' in req.body;
    let formattedTanggalDeadline = null;
    
    if (hasTanggalDeadline) {
      if (tanggal_deadline && tanggal_deadline.trim() !== '') {
        try {
          const dateObj = new Date(tanggal_deadline);
          if (!isNaN(dateObj.getTime())) {
            // Format ke YYYY-MM-DD untuk MySQL DATE
            formattedTanggalDeadline = dateObj.toISOString().split('T')[0];
          }
        } catch (error) {
          console.error('Error parsing tanggal_deadline:', error);
          // Jika parsing gagal, coba langsung gunakan jika sudah format YYYY-MM-DD
          if (typeof tanggal_deadline === 'string' && /^\d{4}-\d{2}-\d{2}/.test(tanggal_deadline)) {
            formattedTanggalDeadline = tanggal_deadline.split('T')[0];
          }
        }
      }
      // Jika tanggal_deadline adalah empty string atau null, formattedTanggalDeadline tetap null
    }

    // Build query dinamis berdasarkan field yang ada
    const updateFields = [];
    const updateValues = [];

    if (judul_pekerjaan !== undefined) {
      updateFields.push('judul_pekerjaan = ?');
      updateValues.push(judul_pekerjaan || null);
    }
    if (deskripsi !== undefined) {
      updateFields.push('deskripsi = ?');
      updateValues.push(deskripsi || null);
    }
    if (jenis_pekerjaan !== undefined) {
      updateFields.push('jenis_pekerjaan = ?');
      updateValues.push(jenis_pekerjaan || null);
    }
    if (hari_jadwal !== undefined) {
      updateFields.push('hari_jadwal = ?');
      updateValues.push(hari_jadwal || null);
    }
    if (waktu_jadwal !== undefined) {
      updateFields.push('waktu_jadwal = ?');
      updateValues.push(waktu_jadwal || null);
    }
    if (hasTanggalDeadline) {
      updateFields.push('tanggal_deadline = ?');
      updateValues.push(formattedTanggalDeadline);
    }
    if (status !== undefined) {
      updateFields.push('status = ?');
      updateValues.push(status || null);
    }

    updateFields.push('updated_at = NOW()');
    updateValues.push(id);

    const updateQuery = `UPDATE jadwal_pekerja SET ${updateFields.join(', ')} WHERE id_jadwal = ?`;

    const [updateResult] = await pool.query(updateQuery, updateValues);

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ message: 'Jadwal tidak ditemukan atau tidak ada perubahan data.' });
    }

    const [updatedJadwal] = await pool.query(
      `SELECT * FROM jadwal_pekerja WHERE id_jadwal = ?`,
      [id]
    );

    if (updatedJadwal.length === 0) {
      return res.status(500).json({ message: 'Gagal mengambil data jadwal yang baru diperbarui.' });
    }

    res.status(200).json({
      message: 'Jadwal berhasil diperbarui',
      data: updatedJadwal[0]
    });

  } catch (error) {
    console.error('Update jadwal pekerja error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 42. DELETE JADWAL PEKERJA
const deleteJadwalPekerja = async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id || id === 'undefined') {
      return res.status(400).json({ message: 'ID jadwal tidak ditemukan atau tidak valid' });
    }
    
    // Pastikan id adalah integer
    const parsedId = parseInt(id, 10);
    if (isNaN(parsedId)) {
      return res.status(400).json({ message: 'ID jadwal tidak valid' });
    }
    
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    // Pastikan id_pengguna adalah integer untuk konsistensi dengan tabel tenaga_kos
    const id_pengguna = parseInt(userResult[0].id_pengguna, 10);
    
    console.log('DEBUG deleteJadwal - User lookup:', {
      supabase_user_id,
      found_id_pengguna: userResult[0].id_pengguna,
      parsed_id_pengguna: id_pengguna
    });

    const [jadwalResult] = await pool.query(
      'SELECT id_pendaftaran FROM jadwal_pekerja WHERE id_jadwal = ?',
      [parsedId]
    );

    if (jadwalResult.length === 0) {
      return res.status(404).json({ message: 'Jadwal tidak ditemukan' });
    }

    // Pastikan id_pendaftaran adalah integer untuk konsistensi
    const id_pendaftaran = parseInt(jadwalResult[0].id_pendaftaran, 10);
    
    console.log('DEBUG deleteJadwal - Jadwal lookup:', {
      jadwal_id: parsedId,
      found_id_pendaftaran: jadwalResult[0].id_pendaftaran,
      parsed_id_pendaftaran: id_pendaftaran
    });

    const [kosResult] = await pool.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosResult.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    // Pastikan id_pemilik juga integer untuk perbandingan yang konsisten
    const id_pemilik = parseInt(kosResult[0].id_pemilik, 10);
    const isPemilik = id_pemilik === id_pengguna;

    // Pengecekan tenaga_kos dengan tipe data yang konsisten
    // Coba beberapa variasi query untuk memastikan menemukan data
    let isPengelola = false;
    let tenagaResult = [];
    
    // Query 1: Dengan filter status
    [tenagaResult] = await pool.query(
      'SELECT id_tenaga, peran, id_pendaftaran, id_pengguna, status FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ? AND (status IS NULL OR status = ?)',
      [id_pendaftaran, id_pengguna, 'aktif']
    );
    
    if (tenagaResult.length > 0) {
      // Cek semua item dalam array, bukan hanya yang pertama
      isPengelola = tenagaResult.some(tk => tk.peran === 'pengelola');
      console.log('Found tenaga_kos with status filter:', tenagaResult);
      console.log('isPengelola check:', isPengelola, 'from roles:', tenagaResult.map(tk => tk.peran));
    } else {
      // Query 2: Tanpa filter status
      const [tenagaResultAlt] = await pool.query(
        'SELECT id_tenaga, peran, id_pendaftaran, id_pengguna, status FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
        [id_pendaftaran, id_pengguna]
      );
      if (tenagaResultAlt.length > 0) {
        // Cek semua item dalam array, bukan hanya yang pertama
        isPengelola = tenagaResultAlt.some(tk => tk.peran === 'pengelola');
        tenagaResult = tenagaResultAlt;
        console.log('Found tenaga_kos without status filter:', tenagaResultAlt);
        console.log('isPengelola check:', isPengelola, 'from roles:', tenagaResultAlt.map(tk => tk.peran));
      } else {
        // Query 3: Cek dengan casting eksplisit
        const [tenagaResultCast] = await pool.query(
          'SELECT id_tenaga, peran, id_pendaftaran, id_pengguna, status FROM tenaga_kos WHERE CAST(id_pendaftaran AS UNSIGNED) = ? AND CAST(id_pengguna AS UNSIGNED) = ?',
          [id_pendaftaran, id_pengguna]
        );
        if (tenagaResultCast.length > 0) {
          // Cek semua item dalam array, bukan hanya yang pertama
          isPengelola = tenagaResultCast.some(tk => tk.peran === 'pengelola');
          tenagaResult = tenagaResultCast;
          console.log('Found tenaga_kos with CAST:', tenagaResultCast);
          console.log('isPengelola check:', isPengelola, 'from roles:', tenagaResultCast.map(tk => tk.peran));
        } else {
          // Debug: Cek semua data tenaga_kos untuk id_pendaftaran ini
          const [allTenagaKos] = await pool.query(
            'SELECT id_tenaga, peran, id_pendaftaran, id_pengguna, status FROM tenaga_kos WHERE id_pendaftaran = ?',
            [id_pendaftaran]
          );
          console.log('DEBUG - All tenaga_kos for id_pendaftaran', id_pendaftaran, ':', allTenagaKos);
          console.log('DEBUG - Looking for id_pengguna:', id_pengguna, 'type:', typeof id_pengguna);
          // Cek juga dengan id_pengguna saja
          const [allTenagaKosByUser] = await pool.query(
            'SELECT id_tenaga, peran, id_pendaftaran, id_pengguna, status FROM tenaga_kos WHERE id_pengguna = ?',
            [id_pengguna]
          );
          console.log('DEBUG - All tenaga_kos for id_pengguna', id_pengguna, ':', allTenagaKosByUser);
          
          // Cek apakah ada match dengan perbandingan manual (fallback terakhir)
          if (allTenagaKos.length > 0) {
            const match = allTenagaKos.find(tk => {
              const tkIdPendaftaran = parseInt(tk.id_pendaftaran, 10);
              const tkIdPengguna = parseInt(tk.id_pengguna, 10);
              const isMatch = tkIdPendaftaran === id_pendaftaran && 
                             tkIdPengguna === id_pengguna && 
                             tk.peran === 'pengelola';
              if (!isMatch) {
                console.log('Manual comparison failed:', {
                  tk_id_pendaftaran: tk.id_pendaftaran,
                  tk_id_pendaftaran_parsed: tkIdPendaftaran,
                  looking_for_id_pendaftaran: id_pendaftaran,
                  tk_id_pengguna: tk.id_pengguna,
                  tk_id_pengguna_parsed: tkIdPengguna,
                  looking_for_id_pengguna: id_pengguna,
                  tk_peran: tk.peran,
                  looking_for_peran: 'pengelola'
                });
              }
              return isMatch;
            });
            if (match) {
              isPengelola = true;
              tenagaResult = [match];
              console.log('✅ Found match with manual comparison:', match);
            } else {
              console.log('❌ No match found even with manual comparison');
            }
          } else if (allTenagaKosByUser.length > 0) {
            // Coba match dari allTenagaKosByUser juga
            const match = allTenagaKosByUser.find(tk => {
              const tkIdPendaftaran = parseInt(tk.id_pendaftaran, 10);
              const tkIdPengguna = parseInt(tk.id_pengguna, 10);
              return tkIdPendaftaran === id_pendaftaran && 
                     tkIdPengguna === id_pengguna && 
                     tk.peran === 'pengelola';
            });
            if (match) {
              isPengelola = true;
              tenagaResult = [match];
              console.log('✅ Found match from allTenagaKosByUser:', match);
            }
          }
        }
      }
    }

    // Debug logging dengan detail lengkap
    console.log('Delete jadwal - Authorization check:', {
      supabase_user_id,
      id_pengguna,
      id_pengguna_type: typeof id_pengguna,
      id_pendaftaran,
      id_pendaftaran_type: typeof id_pendaftaran,
      id_pemilik: id_pemilik,
      id_pemilik_type: typeof id_pemilik,
      isPemilik,
      tenagaResult_count: tenagaResult.length,
      tenagaResult: tenagaResult.length > 0 ? tenagaResult : [],
      isPengelola,
      final_authorization: isPemilik || isPengelola
    });

    if (!isPemilik && !isPengelola) {
      return res.status(403).json({ message: 'Akses ditolak. Hanya pemilik atau pengelola yang dapat menghapus jadwal.' });
    }

    await pool.query('DELETE FROM jadwal_pekerja WHERE id_jadwal = ?', [parsedId]);

    res.status(200).json({ message: 'Jadwal berhasil dihapus' });
  } catch (error) {
    console.error('Delete jadwal pekerja error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 43. CREATE LOG PEKERJAAN (REVISI - TRANSACTIONAL)
const createLogPekerjaan = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const {
      id_jadwal,
      keterangan,
      foto_url
    } = req.body;

    if (!supabase_user_id) {
      await connection.rollback();
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    if (!id_jadwal || !keterangan) {
      await connection.rollback();
      return res.status(400).json({ message: 'id_jadwal dan keterangan wajib diisi' });
    }

    const [userResult] = await connection.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }
    const id_pengguna = userResult[0].id_pengguna;

    const [jadwalResult] = await connection.query(
      'SELECT id_pekerja, id_pendaftaran FROM jadwal_pekerja WHERE id_jadwal = ?',
      [id_jadwal]
    );

    if (jadwalResult.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Jadwal tidak ditemukan' });
    }
    const jadwal = jadwalResult[0];

    const [pekerjaCheck] = await connection.query(
      'SELECT id_tenaga FROM tenaga_kos WHERE id_tenaga = ? AND id_pengguna = ?',
      [jadwal.id_pekerja, id_pengguna]
    );

    if (pekerjaCheck.length === 0) {
      await connection.rollback();
      return res.status(403).json({ message: 'Anda tidak memiliki akses untuk submit log pekerjaan ini' });
    }

    const [insertResult] = await connection.query(
      `INSERT INTO log_pekerjaan (
                id_jadwal, id_pekerja, id_pendaftaran, keterangan, foto_url
            ) VALUES (?, ?, ?, ?, ?)`,
      [
        id_jadwal,
        jadwal.id_pekerja,
        jadwal.id_pendaftaran,
        keterangan,
        foto_url || null
      ]
    );
    const newLogId = insertResult.insertId;

    const [updateResult] = await connection.query(
      'UPDATE jadwal_pekerja SET status = ?, updated_at = NOW() WHERE id_jadwal = ?',
      ['selesai', id_jadwal]
    );

    if (updateResult.affectedRows === 0) {
      await connection.rollback();
      return res.status(500).json({ message: 'Gagal memperbarui status jadwal terkait.' });
    }

    await connection.commit();

    const [newLog] = await pool.query(
      `SELECT * FROM log_pekerjaan WHERE id_log = ?`,
      [newLogId]
    );

    if (newLog.length === 0) {
      return res.status(500).json({ message: 'Log berhasil dibuat, tetapi gagal diambil kembali.' });
    }

    res.status(201).json({
      message: 'Log pekerjaan berhasil disubmit',
      data: newLog[0]
    });

  } catch (error) {
    await connection.rollback();
    console.error('Create log pekerjaan error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  } finally {
    connection.release();
  }
};

// 44. GET LOG PEKERJAAN BY JADWAL
const getLogPekerjaanByJadwal = async (req, res) => {
  try {
    const { id_jadwal } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const [result] = await pool.query(
      `SELECT 
        lp.*,
        p.nama_pengguna as nama_pekerja
       FROM log_pekerjaan lp
       LEFT JOIN tenaga_kos tk ON lp.id_pekerja = tk.id_tenaga
       LEFT JOIN pengguna p ON tk.id_pengguna = p.id_pengguna
       WHERE lp.id_jadwal = ?
       ORDER BY lp.created_at DESC`,
      [id_jadwal]
    );

    res.status(200).json(result || []);
  } catch (error) {
    console.error('Get log pekerjaan error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 23. CREATE KAMAR KOS
const createKamarKos = async (req, res) => {

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      await connection.rollback();
      return res.status(400).json({ error: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await connection.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'User tidak ditemukan' });
    }
    const id_pengguna = userResult[0].id_pengguna;

    const {
      id_pendaftaran,
      nomor_kamar,
      nama_unit,
      lantai,
      harga_sewa,
      harga_sewa_harian,
      harga_sewa_mingguan,
      harga_sewa_bulanan,
      harga_sewa_tahunan,
      kapasitas_orang,
      deskripsi,
      fasilitas_khusus
    } = req.body;

    if (!id_pendaftaran || !nomor_kamar) {
      await connection.rollback();
      return res.status(400).json({ error: 'id_pendaftaran dan nomor_kamar wajib diisi' });
    }

    const [kosCheck] = await connection.query(
      'SELECT * FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosCheck.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Kos tidak ditemukan' });
    }

    const kos = kosCheck[0];

    if (kos.id_pemilik !== id_pengguna) {
      await connection.rollback();
      return res.status(403).json({ error: 'Akses ditolak. Anda bukan pemilik kos ini.' });
    }

    let [propertiResult] = await connection.query(
      'SELECT id_properti FROM properti WHERE nama_properti LIKE ? AND id_pemilik = ?',
      [`%${kos.nama_kos}%`, id_pengguna]
    );

    let propertiId;
    if (propertiResult.length === 0) {
      const [newProperti] = await connection.query(
        `INSERT INTO properti (nama_properti, alamat, lokasi_properti, id_pemilik, deskripsi) 
                 VALUES (?, ?, ?, ?, ?)`,
        [
          kos.nama_kos,
          kos.alamat_lengkap,
          `${kos.kota}, ${kos.provinsi}`,
          id_pengguna,
          kos.catatan || `Properti ${kos.nama_kos}`
        ]
      );
      propertiId = newProperti.insertId;
    } else {
      propertiId = propertiResult[0].id_properti;
    }

    let unitPropertiInsert;
    try {
      [unitPropertiInsert] = await connection.query(
        `INSERT INTO unit_properti 
               (id_properti, nomor_kamar, nama_unit, lantai, status_isi, status_buka, kapasitas_orang, harga_sewa, harga_sewa_harian, harga_sewa_mingguan, harga_sewa_bulanan, harga_sewa_tahunan, fasilitas_khusus) 
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
        propertiId,
        nomor_kamar,
        nama_unit || nomor_kamar,
        lantai || 1,
        0, // status_isi: 0 = kosong
        1, // status_buka: 1 = terbuka
        kapasitas_orang || 1,
        harga_sewa ? parseFloat(harga_sewa) : 0, // Keep for backward compatibility
        harga_sewa_harian ? parseInt(harga_sewa_harian) : null,
        harga_sewa_mingguan ? parseInt(harga_sewa_mingguan) : null,
        harga_sewa_bulanan ? parseInt(harga_sewa_bulanan) : null,
        harga_sewa_tahunan ? parseInt(harga_sewa_tahunan) : null,
        fasilitas_khusus || null
        ]
      );
    } catch (insertError) {
      // Handle data truncated error for status_isi/status_buka
      if (insertError.code === 'WARN_DATA_TRUNCATED' || insertError.code === 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD') {
        console.error('Status column error. Mencoba memperbaiki kolom...');
        
        // Try to fix the columns
        try {
          await connection.query(`
            ALTER TABLE unit_properti 
            MODIFY COLUMN status_isi TINYINT(1) DEFAULT 0
          `);
          await connection.query(`
            ALTER TABLE unit_properti 
            MODIFY COLUMN status_buka TINYINT(1) DEFAULT 1
          `);
          console.log('Kolom status berhasil diperbaiki, retrying insert...');
          
          // Retry the insert
          [unitPropertiInsert] = await connection.query(
            `INSERT INTO unit_properti 
                   (id_properti, nomor_kamar, nama_unit, lantai, status_isi, status_buka, kapasitas_orang, harga_sewa, harga_sewa_harian, harga_sewa_mingguan, harga_sewa_bulanan, harga_sewa_tahunan, fasilitas_khusus) 
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              propertiId,
              nomor_kamar,
              nama_unit || nomor_kamar,
              lantai || 1,
              0,
              1,
              kapasitas_orang || 1,
              harga_sewa || 0,
              harga_sewa_harian ? parseInt(harga_sewa_harian) : null,
              harga_sewa_mingguan ? parseInt(harga_sewa_mingguan) : null,
              harga_sewa_bulanan ? parseInt(harga_sewa_bulanan) : null,
              harga_sewa_tahunan ? parseInt(harga_sewa_tahunan) : null,
              fasilitas_khusus || null
            ]
          );
        } catch (fixError) {
          console.error('Error fixing status columns:', fixError.message);
          await connection.rollback();
          return res.status(400).json({ 
            message: 'Error saat membuat kamar. Silakan hubungi administrator.',
            error: insertError.message
          });
        }
      } else {
        throw insertError;
      }
    }
    const unitId = unitPropertiInsert.insertId;

    let unitSewaInsert;
    try {
      [unitSewaInsert] = await connection.query(
        `INSERT INTO unit_sewa 
               (id_unit, id_pengguna, tanggal_mulai_sewa, tanggal_selesai_sewa, harga_sewa, status_sewa, durasi, id_pendaftaran) 
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          unitId,
          null,
          null,
          null,
          harga_sewa ? parseFloat(harga_sewa) : 0, // Parse to avoid extra zeros
          'belum_disewa',
          'bulanan',
          id_pendaftaran
        ]
      );
    } catch (sewaInsertError) {
      // Handle error for durasi column
      if (sewaInsertError.code === 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD' && sewaInsertError.message.includes('durasi')) {
        console.error('Durasi column error. Mencoba memperbaiki kolom...');
        
        // Try to fix the column
        try {
          await connection.query(`
            ALTER TABLE unit_sewa 
            MODIFY COLUMN durasi VARCHAR(20)
          `);
          console.log('Kolom durasi berhasil diperbaiki, retrying insert...');
          
          // Retry the insert
          [unitSewaInsert] = await connection.query(
            `INSERT INTO unit_sewa 
                   (id_unit, id_pengguna, tanggal_mulai_sewa, tanggal_selesai_sewa, harga_sewa, status_sewa, durasi, id_pendaftaran) 
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              unitId,
              null,
              null,
              null,
              harga_sewa ? parseFloat(harga_sewa) : 0,
              'belum_disewa',
              'bulanan',
              id_pendaftaran
            ]
          );
        } catch (fixError) {
          console.error('Error fixing durasi column:', fixError.message);
          await connection.rollback();
          return res.status(400).json({ 
            message: 'Error saat membuat kamar. Silakan hubungi administrator.',
            error: sewaInsertError.message
          });
        }
      } else {
        await connection.rollback();
        throw sewaInsertError;
      }
    }
    const unitSewaId = unitSewaInsert.insertId;

    await connection.commit();

    const [unitSewaResult] = await pool.query(
      `SELECT * FROM unit_sewa WHERE id_unit_sewa = ?`,
      [unitSewaId]
    );

    if (unitSewaResult.length === 0) {
      return res.status(500).json({ error: 'Kamar berhasil dibuat, tetapi gagal diambil kembali.' });
    }

    res.status(201).json({
      message: 'Kamar berhasil ditambahkan',
      data: unitSewaResult[0]
    });

  } catch (error) {
    await connection.rollback();
    console.error('Create kamar kos error:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  } finally {
    connection.release();
  }
};

// 23.1 UPDATE KAMAR KOS 
const updateKamarKos = async (req, res) => {

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const { id_unit_sewa } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      await connection.rollback();
      return res.status(400).json({ error: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await connection.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'User tidak ditemukan' });
    }
    const id_pengguna = userResult[0].id_pengguna;

    const {
      nomor_kamar,
      nama_unit,
      lantai,
      harga_sewa,
      harga_sewa_harian,
      harga_sewa_mingguan,
      harga_sewa_bulanan,
      harga_sewa_tahunan,
      kapasitas_orang,
      deskripsi,
      fasilitas_khusus
    } = req.body;

    const [unitSewaCheck] = await connection.query(
      `SELECT 
                us.*, 
                up.id_unit, up.id_properti, up.nomor_kamar AS up_nomor_kamar, up.nama_unit AS up_nama_unit, up.lantai AS up_lantai, up.kapasitas_orang AS up_kapasitas, up.fasilitas_khusus AS up_fasilitas,
                p.id_pemilik 
            FROM unit_sewa us 
            LEFT JOIN unit_properti up ON us.id_unit = up.id_unit 
            LEFT JOIN properti p ON up.id_properti = p.id_properti 
            WHERE us.id_unit_sewa = ?`,
      [id_unit_sewa]
    );

    if (unitSewaCheck.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Kamar tidak ditemukan' });
    }

    const unitSewa = unitSewaCheck[0];

    if (unitSewa.id_pemilik !== id_pengguna) {
      await connection.rollback();
      return res.status(403).json({ error: 'Akses ditolak. Anda bukan pemilik kos ini.' });
    }

    await connection.query(
      `UPDATE unit_properti 
             SET 
               nomor_kamar = COALESCE(?, nomor_kamar), 
               nama_unit = COALESCE(?, nama_unit), 
               lantai = COALESCE(?, lantai), 
               harga_sewa = COALESCE(?, harga_sewa), 
               harga_sewa_harian = ?,
               harga_sewa_mingguan = ?,
               harga_sewa_bulanan = ?,
               harga_sewa_tahunan = ?,
               kapasitas_orang = COALESCE(?, kapasitas_orang), 
               fasilitas_khusus = COALESCE(?, fasilitas_khusus),
               updated_at = NOW()
             WHERE id_unit = ?`,
      [
        nomor_kamar || null,
        nama_unit || nomor_kamar || null,
        lantai || null,
        harga_sewa || null,
        harga_sewa_harian ? parseInt(harga_sewa_harian) : null,
        harga_sewa_mingguan ? parseInt(harga_sewa_mingguan) : null,
        harga_sewa_bulanan ? parseInt(harga_sewa_bulanan) : null,
        harga_sewa_tahunan ? parseInt(harga_sewa_tahunan) : null,
        kapasitas_orang || null,
        fasilitas_khusus || null,
        unitSewa.id_unit
      ]
    );


    const [updateSewaResult] = await connection.query(
      `UPDATE unit_sewa 
             SET harga_sewa = COALESCE(?, harga_sewa), updated_at = NOW()
             WHERE id_unit_sewa = ?`,
      [harga_sewa || null, id_unit_sewa]
    );


    if (updateSewaResult.affectedRows === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Gagal memperbarui kamar.' });
    }


    await connection.commit();

    const [finalResult] = await pool.query(
      `SELECT us.*, up.*, p.id_pemilik 
            FROM unit_sewa us 
            LEFT JOIN unit_properti up ON us.id_unit = up.id_unit 
            LEFT JOIN properti p ON up.id_properti = p.id_properti 
            WHERE us.id_unit_sewa = ?`,
      [id_unit_sewa]
    );

    res.status(200).json({
      message: 'Kamar berhasil diupdate',
      data: finalResult[0]
    });

  } catch (error) {
    await connection.rollback();
    console.error('Update kamar kos error:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  } finally {
    connection.release();
  }
};

// 24. GET PAKET (untuk Supabase OTP authentication)
const getPaket = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna, role FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json([]);
    }

    const { id_pengguna, role } = userResult[0];

    // Jika pengelola, ambil paket dari properti yang dikelola
    if (role === 'pengelola') {
      const [result] = await pool.query(
        `SELECT 
          p.*,
          pr.nama_properti,
          pr.alamat
         FROM paket p
         LEFT JOIN properti pr ON p.id_properti = pr.id_properti
         LEFT JOIN tenaga_kos tk ON tk.id_pendaftaran IN (
           SELECT id_pendaftaran FROM pendaftaran_kos WHERE id_pemilik = pr.id_pemilik
         )
         WHERE tk.id_pengguna = ?
         ORDER BY p.tanggal_dibuat DESC`,
        [id_pengguna]
      );
      return res.status(200).json(result || []);
    }

    const [propertiRows] = await pool.query(
      `SELECT DISTINCT up2.id_properti
       FROM unit_sewa us2
       JOIN unit_properti up2 ON us2.id_unit = up2.id_unit
       WHERE us2.id_pengguna = ?`,
      [id_pengguna]
    );
    
    const propertiIds = propertiRows.map(row => row.id_properti);
    
    // Build query with properti IDs
    let query;
    let queryParams;
    
    if (propertiIds.length > 0) {
      const placeholders = propertiIds.map(() => '?').join(',');
      query = `SELECT DISTINCT
        p.*,
        COALESCE(pr1.nama_properti, pr2.nama_properti) as nama_properti,
        COALESCE(pr1.alamat, pr2.alamat) as alamat
       FROM paket p
       LEFT JOIN unit_sewa us ON p.id_unit_sewa = us.id_unit_sewa AND us.id_pengguna = ?
       LEFT JOIN unit_properti up ON us.id_unit = up.id_unit
       LEFT JOIN properti pr1 ON up.id_properti = pr1.id_properti
       LEFT JOIN properti pr2 ON p.id_properti = pr2.id_properti
       WHERE (us.id_pengguna = ?)
       OR (p.id_properti IS NOT NULL AND pr2.id_properti IS NOT NULL AND pr2.id_properti IN (${placeholders}))
       ORDER BY p.tanggal_dibuat DESC`;
      queryParams = [id_pengguna, id_pengguna, ...propertiIds];
    } else {
      query = `SELECT DISTINCT
        p.*,
        COALESCE(pr1.nama_properti, pr2.nama_properti) as nama_properti,
        COALESCE(pr1.alamat, pr2.alamat) as alamat
       FROM paket p
       LEFT JOIN unit_sewa us ON p.id_unit_sewa = us.id_unit_sewa AND us.id_pengguna = ?
       LEFT JOIN unit_properti up ON us.id_unit = up.id_unit
       LEFT JOIN properti pr1 ON up.id_properti = pr1.id_properti
       LEFT JOIN properti pr2 ON p.id_properti = pr2.id_properti
       WHERE us.id_pengguna = ?
       ORDER BY p.tanggal_dibuat DESC`;
      queryParams = [id_pengguna, id_pengguna];
    }
    
    const [result] = await pool.query(query, queryParams);

    res.status(200).json(result || []);
  } catch (error) {
    console.error('Get paket error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 25. CREATE PAKET
const createPaket = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const { id_properti, id_unit_sewa, jenis_paket, deskripsi, foto_paket } = req.body;

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    if ((!id_properti && !id_unit_sewa) || !jenis_paket || !deskripsi) {
      return res.status(400).json({ error: 'id_properti atau id_unit_sewa, jenis_paket, dan deskripsi wajib diisi' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna, role FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const { id_pengguna, role } = userResult[0];

    if (role !== 'pengelola' && role !== 'pekerja') {
      return res.status(403).json({ error: 'Hanya pengelola dan pekerja yang dapat menambahkan paket' });
    }

    let finalIdProperti = id_properti;
    let finalIdUnitSewa = id_unit_sewa || null;
    let id_pendaftaran = null;

    if (id_unit_sewa && !id_properti) {
      const [unitSewaResult] = await pool.query(
        `SELECT us.id_unit_sewa, up.id_properti, us.id_pendaftaran
                 FROM unit_sewa us
                 JOIN unit_properti up ON us.id_unit = up.id_unit
                 WHERE us.id_unit_sewa = ?`,
        [id_unit_sewa]
      );

      if (unitSewaResult.length === 0) {
        return res.status(404).json({ error: 'Unit sewa tidak ditemukan' });
      }

      finalIdProperti = unitSewaResult[0].id_properti;
      finalIdUnitSewa = unitSewaResult[0].id_unit_sewa;
      id_pendaftaran = unitSewaResult[0].id_pendaftaran;
    }

    if (!finalIdProperti) {
      return res.status(400).json({ error: 'id_properti tidak dapat ditentukan' });
    }

    let hasAccess = false;

    if (role === 'pengelola' || role === 'pekerja') {

      const [accessResult] = await pool.query(
        `SELECT tk.id_tenaga, pk.id_pendaftaran
                 FROM properti pr
                 JOIN pendaftaran_kos pk ON pk.id_pemilik = pr.id_pemilik
                 JOIN tenaga_kos tk ON tk.id_pendaftaran = pk.id_pendaftaran 
                 WHERE pr.id_properti = ? AND tk.id_pengguna = ? AND tk.peran = ?`,
        [finalIdProperti, id_pengguna, role]
      );

      hasAccess = accessResult.length > 0;
      if (hasAccess && !id_pendaftaran) {
        id_pendaftaran = accessResult[0].id_pendaftaran;
      }
    }


    if (!hasAccess) {
      return res.status(403).json({ error: 'Anda tidak memiliki akses (sebagai ' + role + ') ke properti/kos ini' });
    }

    try {
      const [insertResult] = await pool.query(
        `INSERT INTO paket (id_properti, id_unit_sewa, jenis_paket, deskripsi, foto_paket, id_pengguna)
               VALUES (?, ?, ?, ?, ?, ?)`,
        [finalIdProperti, finalIdUnitSewa, jenis_paket, deskripsi, foto_paket || null, id_pengguna]
      );
      const newId = insertResult.insertId;

      const [newPaket] = await pool.query(
        `SELECT * FROM paket WHERE id_paket = ?`,
        [newId]
      );

      res.status(201).json({
        message: 'Paket berhasil ditambahkan',
        data: newPaket[0]
      });
    } catch (insertError) {
      // Handle ER_DATA_TOO_LONG error for foto_paket
      // Check multiple error indicators: code, sqlState, or sqlMessage
      const isDataTooLongError = (
        (insertError.code === 'ER_DATA_TOO_LONG' || insertError.sqlState === '22001') &&
        insertError.sqlMessage && 
        insertError.sqlMessage.includes('foto_paket')
      );
      
      if (isDataTooLongError) {
        console.log('Foto paket terlalu panjang, mencoba mengubah kolom menjadi LONGTEXT...');
        console.log('Error details:', {
          code: insertError.code,
          sqlState: insertError.sqlState,
          sqlMessage: insertError.sqlMessage?.substring(0, 200)
        });
        try {
          await pool.query(`ALTER TABLE paket MODIFY COLUMN foto_paket LONGTEXT`);
          console.log('Kolom foto_paket berhasil diubah menjadi LONGTEXT, mencoba insert lagi...');
          
          // Retry insert
          const [insertResult] = await pool.query(
            `INSERT INTO paket (id_properti, id_unit_sewa, jenis_paket, deskripsi, foto_paket, id_pengguna)
                   VALUES (?, ?, ?, ?, ?, ?)`,
            [finalIdProperti, finalIdUnitSewa, jenis_paket, deskripsi, foto_paket || null, id_pengguna]
          );
          const newId = insertResult.insertId;

          const [newPaket] = await pool.query(
            `SELECT * FROM paket WHERE id_paket = ?`,
            [newId]
          );

          res.status(201).json({
            message: 'Paket berhasil ditambahkan',
            data: newPaket[0]
          });
        } catch (retryError) {
          console.error('Error retrying insert after column modification:', retryError);
          res.status(500).json({ message: 'Gagal menambahkan paket setelah modifikasi kolom', error: retryError.message });
        }
      } else {
        throw insertError;
      }
    }

  } catch (error) {
    console.error('Create paket error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 26. UPDATE PAKET
const updatePaket = async (req, res) => {
  try {
    const { id } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const { id_properti, jenis_paket, deskripsi, foto_paket } = req.body;

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna, role FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const { id_pengguna, role } = userResult[0];

    if (role !== 'pengelola') {
      return res.status(403).json({ error: 'Akses ditolak. Hanya pengelola yang dapat mengupdate paket' });
    }

    const [paketCheck] = await pool.query(
      `SELECT p.id_paket 
             FROM paket p
             JOIN properti pr ON p.id_properti = pr.id_properti
             JOIN pendaftaran_kos pk ON pk.id_pemilik = pr.id_pemilik
             JOIN tenaga_kos tk ON tk.id_pendaftaran = pk.id_pendaftaran
             WHERE p.id_paket = ? AND tk.id_pengguna = ? AND tk.peran = 'pengelola'`,
      [id, id_pengguna]
    );

    if (paketCheck.length === 0) {
      return res.status(403).json({ error: 'Akses ditolak. Anda tidak memiliki wewenang pengelola atas paket ini.' });
    }

    try {
      const [updateResult] = await pool.query(
        `UPDATE paket SET
                 id_properti = COALESCE(?, id_properti),
                 jenis_paket = COALESCE(?, jenis_paket),
                 deskripsi = COALESCE(?, deskripsi),
                 foto_paket = COALESCE(?, foto_paket),
                 updated_at = NOW()
               WHERE id_paket = ?`,
        [
          id_properti || null,
          jenis_paket || null,
          deskripsi || null,
          foto_paket || null,
          id
        ]
      );

      if (updateResult.affectedRows === 0) {
        return res.status(404).json({ error: 'Paket tidak ditemukan atau tidak ada perubahan data.' });
      }
    } catch (updateError) {
      // Handle ER_DATA_TOO_LONG error for foto_paket
      // Check multiple error indicators: code, sqlState, or sqlMessage
      const isDataTooLongError = (
        (updateError.code === 'ER_DATA_TOO_LONG' || updateError.sqlState === '22001') &&
        updateError.sqlMessage && 
        updateError.sqlMessage.includes('foto_paket')
      );
      
      if (isDataTooLongError) {
        console.log('Foto paket terlalu panjang, mencoba mengubah kolom menjadi LONGTEXT...');
        console.log('Error details:', {
          code: updateError.code,
          sqlState: updateError.sqlState,
          sqlMessage: updateError.sqlMessage?.substring(0, 200)
        });
        try {
          await pool.query(`ALTER TABLE paket MODIFY COLUMN foto_paket LONGTEXT`);
          console.log('Kolom foto_paket berhasil diubah menjadi LONGTEXT, mencoba update lagi...');
          
          // Retry update
          const [updateResult] = await pool.query(
            `UPDATE paket SET
                     id_properti = COALESCE(?, id_properti),
                     jenis_paket = COALESCE(?, jenis_paket),
                     deskripsi = COALESCE(?, deskripsi),
                     foto_paket = COALESCE(?, foto_paket),
                     updated_at = NOW()
                   WHERE id_paket = ?`,
            [
              id_properti || null,
              jenis_paket || null,
              deskripsi || null,
              foto_paket || null,
              id
            ]
          );

          if (updateResult.affectedRows === 0) {
            return res.status(404).json({ error: 'Paket tidak ditemukan atau tidak ada perubahan data.' });
          }
        } catch (retryError) {
          console.error('Error retrying update after column modification:', retryError);
          res.status(500).json({ message: 'Gagal mengupdate paket setelah modifikasi kolom', error: retryError.message });
          return;
        }
      } else {
        throw updateError;
      }
    }

    const [updatedPaket] = await pool.query(
      `SELECT * FROM paket WHERE id_paket = ?`,
      [id]
    );

    if (updatedPaket.length === 0) {
      return res.status(500).json({ message: 'Gagal mengambil data paket yang baru diperbarui.' });
    }

    res.status(200).json({
      message: 'Paket berhasil diupdate',
      data: updatedPaket[0]
    });

  } catch (error) {
    console.error('Update paket error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 27. DELETE PAKET (untuk Supabase OTP authentication - hanya pengelola)
const deletePaket = async (req, res) => {
  try {
    const { id } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna, role FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const { id_pengguna, role } = userResult[0];

    // Hanya pengelola yang bisa delete paket
    if (role !== 'pengelola') {
      return res.status(403).json({ error: 'Hanya pengelola yang dapat menghapus paket' });
    }

    // Verifikasi paket milik properti yang dikelola
    const [paketCheck] = await pool.query(
      `SELECT p.* FROM paket p
       JOIN properti pr ON p.id_properti = pr.id_properti
       JOIN tenaga_kos tk ON tk.id_pendaftaran IN (
         SELECT id_pendaftaran FROM pendaftaran_kos WHERE id_pemilik = pr.id_pemilik
       )
       WHERE p.id_paket = ? AND tk.id_pengguna = ?`,
      [id, id_pengguna]
    );

    if (paketCheck.length === 0) {
      return res.status(403).json({ error: 'Anda tidak memiliki akses ke paket ini' });
    }

    const [result] = await pool.query(
      `DELETE FROM paket WHERE id_paket = ? RETURNING *`,
      [id]
    );

    if (result.length === 0) {
      return res.status(404).json({ error: 'Paket tidak ditemukan' });
    }

    res.status(200).json({
      message: 'Paket berhasil dihapus',
      data: result[0]
    });
  } catch (error) {
    console.error('Delete paket error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 27.1. GET PAKET BY KOS (untuk pemilik/pengelola)
const getPaketByKos = async (req, res) => {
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

    // Check if user is pengelola
    const [pengelolaCheck] = await pool.query(
      `SELECT id_pengguna FROM tenaga_kos 
       WHERE id_pendaftaran = ? AND id_pengguna = ? AND peran = 'pengelola'`,
      [id_pendaftaran, id_pengguna]
    );
    const isPengelola = pengelolaCheck.length > 0;

    if (!isOwner && !isPengelola) {
      return res.status(403).json({ message: 'Akses ditolak. Anda bukan pemilik atau pengelola kos ini.' });
    }

    // Get all paket from this kos
    // Hanya menampilkan paket yang dibuat oleh pekerja di kos ini
    // Pekerja harus terdaftar di kos ini melalui tenaga_kos
    // Paket harus terkait dengan unit_sewa yang ada di kos ini
    const [result] = await pool.query(
      `SELECT 
        p.*,
        pr.nama_properti,
        pr.alamat as alamat_properti,
        up.nomor_kamar,
        us.id_pendaftaran,
        up.nama_unit,
        pg.nama_pengguna as nama_pekerja,
        pg.email as email_pekerja
       FROM paket p
       LEFT JOIN unit_sewa us ON p.id_unit_sewa = us.id_unit_sewa
       LEFT JOIN unit_properti up ON us.id_unit = up.id_unit
       LEFT JOIN properti pr ON p.id_properti = pr.id_properti
       LEFT JOIN pengguna pg ON p.id_pengguna = pg.id_pengguna
       INNER JOIN tenaga_kos tk ON tk.id_pengguna = p.id_pengguna AND tk.id_pendaftaran = ? AND tk.peran = 'pekerja'
       WHERE p.id_unit_sewa IS NOT NULL AND us.id_pendaftaran = ?
       ORDER BY p.tanggal_dibuat DESC`,
      [id_pendaftaran, id_pendaftaran]
    );

    res.status(200).json(result || []);
  } catch (error) {
    console.error('Get paket by kos error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 28. ADD TENAGA KOS
// PENTING: Sistem Multi Entitas
// - Role di tabel 'pengguna' TIDAK diubah saat mendaftarkan tenaga kos
// - Akses dashboard ditentukan oleh data di 'tenaga_kos', bukan role di 'pengguna'
// - Satu user bisa punya banyak role: penyewa (unit_sewa), pengelola (tenaga_kos), pekerja (tenaga_kos), pemilik (pendaftaran_kos)
// - User bisa mengakses semua dashboard yang relevan berdasarkan assignment mereka
const addTenagaKos = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const {
      id_pendaftaran,
      id_pengguna,
      peran,
      catatan,
      nama_pengguna,
      email,
      nomor_telepon
    } = req.body;

    if (!supabase_user_id) {
      await connection.rollback();
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    if (!id_pendaftaran || !peran) {
      await connection.rollback();
      return res.status(400).json({ error: 'id_pendaftaran dan peran wajib diisi' });
    }

    const allowedRoles = ['pekerja', 'pengelola'];
    if (!allowedRoles.includes(peran)) {
      await connection.rollback();
      return res.status(400).json({ error: 'Peran tidak valid' });
    }

    const [ownerResult] = await connection.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (ownerResult.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'User tidak ditemukan' });
    }
    const ownerId = ownerResult[0].id_pengguna;

    const [kosCheck] = await connection.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosCheck.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Kos tidak ditemukan' });
    }

    const isPemilik = kosCheck[0].id_pemilik === ownerId;

    // Cek apakah user adalah pengelola di kos ini
    const [pengelolaCheck] = await connection.query(
      `SELECT id_tenaga, peran FROM tenaga_kos 
       WHERE id_pendaftaran = ? AND id_pengguna = ? AND peran = 'pengelola'`,
      [id_pendaftaran, ownerId]
    );
    const isPengelola = pengelolaCheck.length > 0;

    // Hanya pemilik atau pengelola yang bisa menambahkan tenaga kos
    if (!isPemilik && !isPengelola) {
      await connection.rollback();
      return res.status(403).json({ error: 'Akses ditolak. Hanya pemilik atau pengelola yang dapat menambahkan tenaga kos.' });
    }

    let penggunaId = id_pengguna;

    if (!penggunaId) {
      if (!email) {
        await connection.rollback();
        return res.status(400).json({ error: 'Email wajib diisi ketika membuat pengguna baru' });
      }

      const [existingUser] = await connection.query(
        'SELECT id_pengguna, role FROM pengguna WHERE email = ?',
        [email]
      );

      if (existingUser.length > 0) {
        const existing = existingUser[0];
        penggunaId = existing.id_pengguna;
        // Update nama dan nomor telepon saja jika ada, JANGAN ubah role (multi entitas)
        await connection.query(
          'UPDATE pengguna SET nama_pengguna = COALESCE(?, nama_pengguna), nomor_telepon = COALESCE(?, nomor_telepon) WHERE id_pengguna = ?',
          [nama_pengguna || null, nomor_telepon || null, penggunaId]
        );
      } else {
        // Buat user baru dengan role default 'penyewa', bukan peran yang diminta
        // Karena sistem multi entitas, role di pengguna tidak menentukan akses
        // Gunakan email sebagai nama default jika nama_pengguna tidak ada
        const defaultNama = nama_pengguna || email.split('@')[0];
        const [newUser] = await connection.query(
          `INSERT INTO pengguna (nama_pengguna, email, nomor_telepon, role, terdaftar_oleh_pemilik, login_tipe)
                     VALUES (?, ?, ?, 'penyewa', 1, 'otp_email')`,
          [defaultNama, email, nomor_telepon || null]
        );
        penggunaId = newUser.insertId;
      }
    } else {
      const [penggunaResult] = await connection.query(
        'SELECT id_pengguna FROM pengguna WHERE id_pengguna = ?',
        [penggunaId]
      );

      if (penggunaResult.length === 0) {
        await connection.rollback();
        return res.status(404).json({ error: 'Pengguna yang ditambahkan tidak ditemukan' });
      }

      // JANGAN ubah role user - sistem multi entitas
      // Akses dashboard ditentukan oleh tenaga_kos, bukan role di pengguna
    }

    const [existing] = await connection.query(
      `SELECT id_tenaga FROM tenaga_kos 
             WHERE id_pendaftaran = ? AND id_pengguna = ? AND peran = ?`,
      [id_pendaftaran, penggunaId, peran]
    );

    if (existing.length > 0) {
      await connection.rollback();
      return res.status(400).json({ error: 'Pengguna sudah terdaftar sebagai ' + peran + ' pada kos ini' });
    }

    const [insertTenaga] = await connection.query(
      `INSERT INTO tenaga_kos (id_pendaftaran, id_pengguna, peran)
             VALUES (?, ?, ?)`,
      [id_pendaftaran, penggunaId, peran]
    );
    const newTenagaId = insertTenaga.insertId;

    await connection.commit();

    const [detail] = await pool.query(
      `SELECT tk.id_tenaga,
                    tk.id_pendaftaran,
                    tk.id_pengguna,
                    tk.peran,
                    p.nama_pengguna,
                    p.email,
                    p.nomor_telepon
            FROM tenaga_kos tk
            LEFT JOIN pengguna p ON tk.id_pengguna = p.id_pengguna
            WHERE tk.id_tenaga = ?`,
      [newTenagaId]
    );

    if (detail.length === 0) {
      return res.status(500).json({ message: 'Tenaga kos berhasil ditambahkan, tetapi gagal diambil kembali.' });
    }

    res.status(201).json({
      message: 'Tenaga kos berhasil ditambahkan',
      data: detail[0]
    });

  } catch (error) {
    await connection.rollback();
    console.error('Error adding tenaga kos:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  } finally {
    connection.release();
  }
};

// 29. DELETE TENAGA KOS (Unassign dari kos)
// Bisa dilakukan oleh pemilik atau pengelola
const deleteTenagaKos = async (req, res) => {
  try {
    const { id } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ error: 'User tidak ditemukan' });
    }
    const userId = userResult[0].id_pengguna;

    const [tenagaCheck] = await pool.query(
      `SELECT tk.*, pk.id_pemilik
             FROM tenaga_kos tk
             JOIN pendaftaran_kos pk ON tk.id_pendaftaran = pk.id_pendaftaran
             WHERE tk.id_tenaga = ?`,
      [id]
    );

    if (tenagaCheck.length === 0) {
      return res.status(404).json({ error: 'Tenaga kos tidak ditemukan' });
    }

    const id_pendaftaran = tenagaCheck[0].id_pendaftaran;
    const isPemilik = tenagaCheck[0].id_pemilik === userId;

    // Cek apakah user adalah pengelola di kos ini
    const [pengelolaCheck] = await pool.query(
      `SELECT id_tenaga, peran FROM tenaga_kos 
       WHERE id_pendaftaran = ? AND id_pengguna = ? AND peran = 'pengelola'`,
      [id_pendaftaran, userId]
    );
    const isPengelola = pengelolaCheck.length > 0;

    // Hanya pemilik atau pengelola yang bisa menghapus (unassign) tenaga kos
    if (!isPemilik && !isPengelola) {
      return res.status(403).json({ error: 'Akses ditolak. Hanya pemilik atau pengelola yang dapat menghapus tenaga kos.' });
    }

    // Unassign tenaga kos dari kos ini (tidak menghapus dari database pengguna)
    const [result] = await pool.query(
      'DELETE FROM tenaga_kos WHERE id_tenaga = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Gagal menghapus tenaga kos.' });
    }

    res.status(200).json({
      message: 'Tenaga kos berhasil dihapus dari kos ini',
      data: { id_tenaga: id }
    });

  } catch (error) {
    console.error('Error deleting tenaga kos:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
};

// 33. CREATE TAGIHAN (REVISI)
const createTagihan = async (req, res) => {
  // Gunakan getConnection() untuk Transaksi MySQL karena ada UPDATE unit_sewa dan INSERT tagihan
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      await connection.rollback();
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const {
      jenis_tagihan,
      id_unit_sewa,
      id_pengguna,
      total_tagihan,
      tanggal_terbit,
      tanggal_jatuh_tempo,
      status_tagihan = 'belum_dibayar',
      meteran_awal,
      meteran_akhir,
      harga_per_unit,
      metode_pembayaran_denda,
      merged_group_id
    } = req.body;

    // Validasi input dasar
    if (!jenis_tagihan || !id_unit_sewa || !id_pengguna) {
      await connection.rollback();
      return res.status(400).json({ message: 'Data tidak lengkap. jenis_tagihan, id_unit_sewa, dan id_pengguna wajib diisi.' });
    }

    // --- Langkah 1: Get user info ---
    const [userResult] = await connection.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }
    const id_user_login = userResult[0].id_pengguna; // ID user yang login (Pemilik/Pengelola)

    // --- Langkah 2: Verify unit_sewa exists & Otorisasi Kos ---
    const [unitSewaResult] = await connection.query(`
            SELECT us.id_unit_sewa, us.id_pendaftaran, pk.id_pemilik, us.id_pengguna AS id_penyewa
            FROM unit_sewa us
            JOIN pendaftaran_kos pk ON us.id_pendaftaran = pk.id_pendaftaran
            WHERE us.id_unit_sewa = ?
        `, [id_unit_sewa]);

    if (unitSewaResult.length === 0) {
      await connection.rollback();
      return res.status(404).json({ message: 'Unit sewa tidak ditemukan' });
    }

    const { id_pendaftaran, id_pemilik, id_penyewa } = unitSewaResult[0];

    // Otorisasi: Check if user is the Owner
    const isPemilik = id_pemilik === id_user_login;

    // Otorisasi: Check if user is a Manager (pengelola)
    const [tenagaResult] = await connection.query(
      'SELECT id_tenaga FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ? AND peran = \'pengelola\'',
      [id_pendaftaran, id_user_login]
    );
    const isPengelola = tenagaResult.length > 0;

    if (!isPemilik && !isPengelola) {
      await connection.rollback();
      return res.status(403).json({ message: 'Akses ditolak. Anda bukan pemilik atau pengelola kos ini.' });
    }

    // Validasi: ID pengguna penyewa harus sesuai dengan unit sewa
    const unitSewaId = parseInt(id_unit_sewa, 10);
    const penggunaId = parseInt(id_pengguna, 10);

    if (id_penyewa !== penggunaId) {
      await connection.rollback();
      return res.status(400).json({ message: 'ID pengguna tidak sesuai dengan penyewa unit sewa yang dipilih.' });
    }

    // --- Langkah 3: Kalkulasi dan Validasi Tagihan ---
    let calculatedTotalTagihan = null;
    let meteranAwalValue = null;
    let meteranAkhirValue = null;
    let hargaPerUnitValue = null;

    const isSewaType = jenis_tagihan === 'sewa_harian' || jenis_tagihan === 'sewa_mingguan' || 
                       jenis_tagihan === 'sewa_kamar' || jenis_tagihan === 'sewa_tahunan';

    if (jenis_tagihan === 'listrik' || jenis_tagihan === 'air') {
      // Validasi dan Hitung Meteran
      if (!meteran_awal || !meteran_akhir || !harga_per_unit) {
        await connection.rollback();
        return res.status(400).json({ message: 'Untuk tagihan listrik/air, meteran_awal, meteran_akhir, dan harga_per_unit wajib diisi.' });
      }

      meteranAwalValue = parseFloat(meteran_awal);
      meteranAkhirValue = parseFloat(meteran_akhir);
      hargaPerUnitValue = parseFloat(harga_per_unit);

      if (isNaN(meteranAwalValue) || isNaN(meteranAkhirValue) || isNaN(hargaPerUnitValue) || meteranAkhirValue < meteranAwalValue || meteranAwalValue < 0) {
        await connection.rollback();
        return res.status(400).json({ message: 'Data meteran atau harga per unit tidak valid atau meteran akhir < meteran awal.' });
      }

      calculatedTotalTagihan = (meteranAkhirValue - meteranAwalValue) * hargaPerUnitValue;
    } else if (isSewaType) {
      // Untuk jenis tagihan sewa, total_tagihan sudah dihitung di frontend
      if (!total_tagihan || isNaN(parseFloat(total_tagihan))) {
        await connection.rollback();
        return res.status(400).json({ message: 'Total tagihan wajib diisi dan harus berupa angka.' });
      }
      calculatedTotalTagihan = parseFloat(total_tagihan);
      if (calculatedTotalTagihan < 0) {
        await connection.rollback();
        return res.status(400).json({ message: 'Total tagihan harus berupa angka positif.' });
      }
    } else {
      // Untuk jenis tagihan lain
      if (!total_tagihan || isNaN(parseFloat(total_tagihan))) {
        await connection.rollback();
        return res.status(400).json({ message: 'Total tagihan wajib diisi dan harus berupa angka.' });
      }
      calculatedTotalTagihan = parseFloat(total_tagihan);
      if (calculatedTotalTagihan < 0) {
        await connection.rollback();
        return res.status(400).json({ message: 'Total tagihan harus berupa angka positif.' });
      }
    }

    // --- Langkah 4: Handle Tanggal dan Mapping Jenis Tagihan ---
    const tanggalTerbitFinal = tanggal_terbit || new Date().toISOString().split('T')[0];
    let tanggalJatuhTempoFinal = tanggal_jatuh_tempo;
    if (!tanggalJatuhTempoFinal) {
      const terbitDate = new Date(tanggalTerbitFinal);
      terbitDate.setDate(terbitDate.getDate() + 30);
      tanggalJatuhTempoFinal = terbitDate.toISOString().split('T')[0];
    }

    const jenisTagihanMapping = {
      'sewa_kamar': 'sewa_bulanan', 'sewa': 'sewa_bulanan', 
      'sewa_harian': 'sewa_harian',
      'sewa_mingguan': 'sewa_mingguan',
      'sewa_tahunan': 'sewa_tahunan',
      'listrik': 'listrik', 'air': 'air',
      'maintenance': 'maintenance', 'denda': 'denda', 'internet': 'maintenance', 'lainnya': 'maintenance'
    };
    const jenisTagihanFinal = jenisTagihanMapping[jenis_tagihan] || jenis_tagihan;

    const allowedJenis = ['sewa_harian', 'sewa_mingguan', 'sewa_bulanan', 'sewa_tahunan', 'air', 'listrik', 'maintenance', 'denda'];
    if (!allowedJenis.includes(jenisTagihanFinal)) {
      await connection.rollback();
      return res.status(400).json({ message: `Jenis tagihan tidak valid. Harus salah satu dari: ${allowedJenis.join(', ')}` });
    }

    // --- Langkah 5: Handle Denda dan Pemotongan Deposit ---
    let finalStatusTagihan = status_tagihan;
    let finalMetodePembayaranDenda = null;

    if (jenisTagihanFinal === 'denda') {
      finalMetodePembayaranDenda = metode_pembayaran_denda;
      if (!finalMetodePembayaranDenda || !['deposit', 'ganti_rugi'].includes(finalMetodePembayaranDenda)) {
        await connection.rollback();
        return res.status(400).json({ message: 'Metode pembayaran denda wajib diisi (deposit atau ganti_rugi)' });
      }

      if (finalMetodePembayaranDenda === 'deposit') {
        // Check deposit
        const [depositCheck] = await connection.query(
          'SELECT deposit FROM unit_sewa WHERE id_unit_sewa = ?',
          [unitSewaId]
        );

        const currentDeposit = parseFloat(depositCheck[0]?.deposit || 0);

        if (currentDeposit < calculatedTotalTagihan) {
          await connection.rollback();
          return res.status(400).json({ message: `Deposit tidak mencukupi. Deposit saat ini: ${currentDeposit}, Tagihan: ${calculatedTotalTagihan}` });
        }

        // Potong deposit
        const newDeposit = currentDeposit - calculatedTotalTagihan;
        await connection.query(
          'UPDATE unit_sewa SET deposit = ? WHERE id_unit_sewa = ?',
          [newDeposit, unitSewaId]
        );

        // Set status tagihan menjadi sudah_dibayar
        finalStatusTagihan = 'sudah_dibayar';
      }
    }

    // --- Langkah 6: INSERT Tagihan (Menggunakan single query dan binding opsional) ---
    // Check if merged_group_id column exists
    let mergedGroupIdColumn = '';
    let mergedGroupIdValue = null;
    
    try {
      const [columnCheck] = await connection.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'tagihan' AND column_name = 'merged_group_id'
      `);
      
      if (columnCheck.length > 0 && merged_group_id) {
        mergedGroupIdColumn = ', merged_group_id';
        mergedGroupIdValue = merged_group_id;
      }
    } catch (err) {
      console.log('Column check error for merged_group_id (non-critical):', err.message);
    }
    
    // Asumsi skema memiliki semua kolom opsional: meteran_awal, meteran_akhir, harga_per_unit, metode_pembayaran_denda
    const insertQuery = `
             INSERT INTO tagihan (
                 jenis_tagihan, id_unit_sewa, id_pengguna, total_tagihan,
                 tanggal_terbit, tanggal_jatuh_tempo, status_tagihan,
                 meteran_awal, meteran_akhir, harga_per_unit, metode_pembayaran_denda${mergedGroupIdColumn}
             )
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?${mergedGroupIdValue !== null ? ', ?' : ''})
         `;
    const insertValues = [
      jenisTagihanFinal, unitSewaId, penggunaId, calculatedTotalTagihan,
      tanggalTerbitFinal, tanggalJatuhTempoFinal, finalStatusTagihan,
      meteranAwalValue, meteranAkhirValue, hargaPerUnitValue, finalMetodePembayaranDenda
    ];
    
    if (mergedGroupIdValue !== null) {
      insertValues.push(mergedGroupIdValue);
    }

    const [insertResult] = await connection.query(insertQuery, insertValues);
    const newId = insertResult.insertId;

    // --- Langkah 7: COMMIT Transaksi ---
    await connection.commit();

    // --- Langkah 8: Ambil data final untuk respons ---
    const [tagihanFinal] = await pool.query(`SELECT * FROM tagihan WHERE id_tagihan = ?`, [newId]);

    if (tagihanFinal.length === 0) {
      return res.status(500).json({ message: 'Tagihan berhasil dibuat, tetapi gagal diambil kembali.' });
    }

    res.status(201).json({
      message: 'Tagihan berhasil dibuat',
      data: tagihanFinal[0]
    });
  } catch (error) {
    await connection.rollback();
    console.error('Create tagihan error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  } finally {
    connection.release();
  }
};

// Fungsi checkAndUpdateOverdueTagihan tidak memerlukan perubahan sintaks MySQL karena tidak menggunakan RETURNING
const checkAndUpdateOverdueTagihan = async () => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString().split('T')[0];

    // Get all unpaid tagihan that are past due date
    const [overdueTagihan] = await pool.query(`
            SELECT 
                id_tagihan,
                tanggal_jatuh_tempo,
                status_tagihan,
                biaya_tambahan,
                total_tagihan
            FROM tagihan
            WHERE status_tagihan IN ('belum_dibayar', 'menunggu_konfirmasi')
              AND tanggal_jatuh_tempo IS NOT NULL
              AND tanggal_jatuh_tempo < ?
        `, [todayStr]);

    for (const tagihan of overdueTagihan) {
      const jatuhTempo = new Date(tagihan.tanggal_jatuh_tempo);
      jatuhTempo.setHours(0, 0, 0, 0);

      // Calculate days overdue
      const diffTime = today - jatuhTempo;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays > 0) {
        // Calculate denda: 10.000 per hari
        const dendaPerHari = 10000;
        const totalDenda = diffDays * dendaPerHari;

        // Update status and denda
        await pool.query(`
                    UPDATE tagihan
                    SET status_tagihan = 'terlambat',
                        biaya_tambahan = ?
                    WHERE id_tagihan = ?
                `, [totalDenda, tagihan.id_tagihan]);

        console.log(`Updated tagihan ${tagihan.id_tagihan}: ${diffDays} hari terlambat, denda Rp ${totalDenda}`);
      }
    }
  } catch (error) {
    console.error('Error checking overdue tagihan:', error);
  }
};

// 34. GET TAGIHAN BY USER (untuk Supabase OTP authentication)
const getTagihanByUser = async (req, res) => {
  try {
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

    // Check and update overdue tagihan before fetching
    await checkAndUpdateOverdueTagihan();

    // Get tagihan for this user
    // Check if foto_bukti_pembayaran column exists first
    let fotoColumn = '';
    let tanggalPembayaranColumn = '';
    let mergedGroupIdColumn = '';

    try {
      const [columnCheck] = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'tagihan' 
        AND column_name IN ('foto_bukti_pembayaran', 'tanggal_pembayaran', 'merged_group_id')
      `);

      const existingColumns = columnCheck.map(r => r.column_name);
      if (existingColumns.includes('foto_bukti_pembayaran')) {
        fotoColumn = ', t.foto_bukti_pembayaran';
      }
      if (existingColumns.includes('tanggal_pembayaran')) {
        tanggalPembayaranColumn = ', t.tanggal_pembayaran';
      }
      if (existingColumns.includes('merged_group_id')) {
        mergedGroupIdColumn = ', t.merged_group_id';
      }
    } catch (err) {
      console.log('Column check error (non-critical):', err.message);
    }

    const [result] = await pool.query(
      `SELECT 
        t.*,
        up.nama_unit AS nomor_kamar,
        pr.nama_properti AS nama_kos,
        MONTH(t.tanggal_terbit) AS bulan, 
        YEAR(t.tanggal_terbit) AS tahun,
        CASE 
          WHEN t.status_tagihan = 'sudah_dibayar' THEN 'lunas'
          WHEN t.status_tagihan = 'menunggu_konfirmasi' THEN 'menunggu_konfirmasi'
          WHEN t.status_tagihan = 'terlambat' THEN 'terlambat'
          ELSE 'belum_lunas'
        END AS status_pembayaran,
        COALESCE(t.biaya_tambahan, 0) AS denda,
        t.total_tagihan AS jumlah_tagihan,
        (t.total_tagihan + COALESCE(t.biaya_tambahan, 0)) AS total_akhir,
        t.metode_pembayaran_denda${fotoColumn}${tanggalPembayaranColumn}${mergedGroupIdColumn}
      FROM tagihan t
      LEFT JOIN unit_sewa us ON t.id_unit_sewa = us.id_unit_sewa
      LEFT JOIN unit_properti up ON us.id_unit = up.id_unit
      LEFT JOIN properti pr ON up.id_properti = pr.id_properti
      WHERE t.id_pengguna = ?
      ORDER BY t.tanggal_terbit DESC`,
      [id_pengguna]
    );

    console.log(`Found ${result.length} tagihan for user ${id_pengguna}`);
    res.json(result || []);
  } catch (error) {
    console.error('Get tagihan by user error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 35. GET TAGIHAN BY KOS (untuk pemilik/pengelola)
const getTagihanByKos = async (req, res) => {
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

    // Verify user is owner of the kos and kos is approved
    const [kosResult] = await pool.query(
      'SELECT id_pemilik, status_verifikasi FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosResult.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    // Check if kos is approved
    if (kosResult[0].status_verifikasi !== 'approved') {
      return res.status(403).json({ message: 'Kos belum diverifikasi. Hanya kos yang sudah approved yang dapat diakses.' });
    }

    // Check if user is owner or pengelola
    const isOwner = kosResult[0].id_pemilik === id_pengguna;

    // Check if user is pengelola
    const [pengelolaCheck] = await pool.query(
      `SELECT id_pengguna FROM tenaga_kos 
       WHERE id_pendaftaran = ? AND id_pengguna = ? AND peran = 'pengelola'`,
      [id_pendaftaran, id_pengguna]
    );
    const isPengelola = pengelolaCheck.length > 0;

    if (!isOwner && !isPengelola) {
      return res.status(403).json({ message: 'Akses ditolak. Anda bukan pemilik atau pengelola kos ini.' });
    }

    // Check and update overdue tagihan before fetching
    await checkAndUpdateOverdueTagihan();

    // Get tagihan for this kos - hanya tagihan dari unit_sewa yang terkait dengan kos ini
    // Check if merged_group_id column exists
    let mergedGroupIdColumn = '';
    try {
      const [columnCheck] = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'tagihan' AND column_name = 'merged_group_id'
      `);
      if (columnCheck.length > 0) {
        mergedGroupIdColumn = ', t.merged_group_id';
      }
    } catch (err) {
      console.log('Column check error for merged_group_id (non-critical):', err.message);
    }

    const [result] = await pool.query(
      `SELECT 
        t.*,
        pg.nama_pengguna,
        pg.email,
        pg.nomor_telepon,
        up.nama_unit AS nomor_kamar,
        pr.nama_properti AS nama_kos,
        MONTH(t.tanggal_terbit) AS bulan,
        YEAR(t.tanggal_terbit) AS tahun,
        CASE 
          WHEN t.status_tagihan = 'sudah_dibayar' THEN 'lunas'
          WHEN t.status_tagihan = 'menunggu_konfirmasi' THEN 'menunggu_konfirmasi'
          WHEN t.status_tagihan = 'terlambat' THEN 'terlambat'
          ELSE 'belum_lunas'
        END AS status_pembayaran,
        COALESCE(t.biaya_tambahan, 0) AS denda,
        t.total_tagihan AS jumlah_tagihan,
        (t.total_tagihan + COALESCE(t.biaya_tambahan, 0)) AS total_akhir,
        t.foto_bukti_pembayaran,
        t.tanggal_pembayaran${mergedGroupIdColumn}
      FROM tagihan t
      INNER JOIN pengguna pg ON t.id_pengguna = pg.id_pengguna
      INNER JOIN unit_sewa us ON t.id_unit_sewa = us.id_unit_sewa
      LEFT JOIN unit_properti up ON us.id_unit = up.id_unit
      LEFT JOIN properti pr ON up.id_properti = pr.id_properti
      WHERE us.id_pendaftaran = ?
      ORDER BY t.tanggal_terbit DESC`,
      [id_pendaftaran]
    );

    res.status(200).json(result || []);
  } catch (error) {
    console.error('Get tagihan by kos error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 36. GET LAPORAN KEUANGAN PENYEWA (untuk pemilik/pengelola)
const getLaporanKeuanganPenyewa = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;
    const { id_pengguna, bulan, tahun } = req.query;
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

    const id_pengguna_admin = userResult[0].id_pengguna;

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

    const isOwner = kosResult[0].id_pemilik === id_pengguna_admin;

    const [pengelolaCheck] = await pool.query(
      `SELECT id_pengguna FROM tenaga_kos 
       WHERE id_pendaftaran = ? AND id_pengguna = ? AND peran = 'pengelola'`,
      [id_pendaftaran, id_pengguna_admin]
    );
    const isPengelola = pengelolaCheck.length > 0;

    if (!isOwner && !isPengelola) {
      return res.status(403).json({ message: 'Akses ditolak. Anda bukan pemilik atau pengelola kos ini.' });
    }

    // Check and update overdue tagihan before fetching
    await checkAndUpdateOverdueTagihan();

    // Build query filters
    let whereConditions = ['us.id_pendaftaran = ?'];
    let queryParams = [id_pendaftaran];
    let paramIndex = 2;

    if (id_pengguna) {
      whereConditions.push(`t.id_pengguna = ?`);
      queryParams.push(id_pengguna);
      paramIndex++;
    }

    if (bulan) {
      whereConditions.push(`EXTRACT(MONTH FROM t.tanggal_terbit) = ?`);
      queryParams.push(bulan);
      paramIndex++;
    }

    if (tahun) {
      whereConditions.push(`EXTRACT(YEAR FROM t.tanggal_terbit) = ?`);
      queryParams.push(tahun);
      paramIndex++;
    }

    // Get tagihan grouped by penyewa
    // Exclude denda yang dibayar dengan deposit dari perhitungan total
    const [result] = await pool.query(`
      SELECT 
        t.id_pengguna,
        pg.nama_pengguna,
        pg.email,
        pg.nomor_telepon,
        up.nama_unit AS nomor_kamar,
        up.nomor_kamar,
        us.tanggal_mulai_sewa,
        us.deposit,
        -- Summary by jenis tagihan (exclude denda yang dibayar dengan deposit dari total)
        SUM(CASE WHEN t.jenis_tagihan = 'sewa_bulanan' THEN t.total_tagihan + COALESCE(t.biaya_tambahan, 0) ELSE 0 END) AS total_sewa,
        SUM(CASE WHEN t.jenis_tagihan = 'air' THEN t.total_tagihan + COALESCE(t.biaya_tambahan, 0) ELSE 0 END) AS total_air,
        SUM(CASE WHEN t.jenis_tagihan = 'listrik' THEN t.total_tagihan + COALESCE(t.biaya_tambahan, 0) ELSE 0 END) AS total_listrik,
        SUM(CASE WHEN t.jenis_tagihan = 'denda' AND (t.metode_pembayaran_denda IS NULL OR t.metode_pembayaran_denda != 'deposit') THEN t.total_tagihan + COALESCE(t.biaya_tambahan, 0) ELSE 0 END) AS total_denda,
        SUM(CASE WHEN t.jenis_tagihan = 'maintenance' THEN t.total_tagihan + COALESCE(t.biaya_tambahan, 0) ELSE 0 END) AS total_maintenance,
        SUM(CASE WHEN NOT (t.jenis_tagihan = 'denda' AND t.metode_pembayaran_denda = 'deposit') THEN COALESCE(t.biaya_tambahan, 0) ELSE 0 END) AS total_denda_keterlambatan,
        SUM(CASE WHEN NOT (t.jenis_tagihan = 'denda' AND t.metode_pembayaran_denda = 'deposit') THEN t.total_tagihan + COALESCE(t.biaya_tambahan, 0) ELSE 0 END) AS total_semua_tagihan,
        -- Count by status
        COUNT(CASE WHEN t.status_tagihan = 'sudah_dibayar' THEN 1 END) AS jumlah_lunas,
        COUNT(CASE WHEN t.status_tagihan = 'belum_dibayar' THEN 1 END) AS jumlah_belum_dibayar,
        COUNT(CASE WHEN t.status_tagihan = 'terlambat' THEN 1 END) AS jumlah_terlambat,
        COUNT(CASE WHEN t.status_tagihan = 'menunggu_konfirmasi' THEN 1 END) AS jumlah_menunggu_konfirmasi,
        COUNT(*) AS total_tagihan_count
      FROM tagihan t
      INNER JOIN pengguna pg ON t.id_pengguna = pg.id_pengguna
      INNER JOIN unit_sewa us ON t.id_unit_sewa = us.id_unit_sewa
      LEFT JOIN unit_properti up ON us.id_unit = up.id_unit
      WHERE ${whereConditions.join(' AND ')}
      GROUP BY t.id_pengguna, pg.nama_pengguna, pg.email, pg.nomor_telepon, up.nama_unit, up.nomor_kamar, us.tanggal_mulai_sewa, us.deposit
      ORDER BY pg.nama_pengguna
    `, queryParams);

    // Get detailed tagihan for each penyewa
    const [detailedResult] = await pool.query(`
      SELECT 
        t.*,
        pg.nama_pengguna,
        pg.email,
        up.nama_unit AS nomor_kamar,
        up.nomor_kamar,
        CASE 
          WHEN t.status_tagihan = 'sudah_dibayar' THEN 'lunas'
          WHEN t.status_tagihan = 'menunggu_konfirmasi' THEN 'menunggu_konfirmasi'
          WHEN t.status_tagihan = 'terlambat' THEN 'terlambat'
          ELSE 'belum_lunas'
        END AS status_pembayaran,
        COALESCE(t.biaya_tambahan, 0) AS denda,
        t.total_tagihan AS jumlah_tagihan,
        (t.total_tagihan + COALESCE(t.biaya_tambahan, 0)) AS total_akhir,
        t.metode_pembayaran_denda,
        MONTH(t.tanggal_terbit) AS bulan,
        YEAR(t.tanggal_terbit) AS tahun
      FROM tagihan t
      INNER JOIN pengguna pg ON t.id_pengguna = pg.id_pengguna
      INNER JOIN unit_sewa us ON t.id_unit_sewa = us.id_unit_sewa
      LEFT JOIN unit_properti up ON us.id_unit = up.id_unit
      WHERE ${whereConditions.join(' AND ')}
      ORDER BY t.tanggal_terbit DESC
    `, queryParams);

    // Group detailed tagihan by penyewa
    const tagihanByPenyewa = {};
    detailedResult.forEach(tagihan => {
      const key = tagihan.id_pengguna;
      if (!tagihanByPenyewa[key]) {
        tagihanByPenyewa[key] = [];
      }
      tagihanByPenyewa[key].push(tagihan);
    });

    // Combine summary with detailed tagihan
    const laporan = result.map(summary => ({
      ...summary,
      tagihan_detail: tagihanByPenyewa[summary.id_pengguna] || []
    }));

    res.status(200).json(laporan);
  } catch (error) {
    console.error('Get laporan keuangan penyewa error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 36. APPROVE TAGIHAN (REVISI)
const approveTagihan = async (req, res) => {
  try {
    const { id } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    // --- Langkah 1: Get user info ---
    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }
    const id_pengguna = userResult[0].id_pengguna;

    // --- Langkah 2: Get tagihan info & Otorisasi Kos ---
    const [tagihanResult] = await pool.query(`
            SELECT t.*, us.id_pendaftaran, pk.id_pemilik
            FROM tagihan t
            JOIN unit_sewa us ON t.id_unit_sewa = us.id_unit_sewa
            JOIN pendaftaran_kos pk ON us.id_pendaftaran = pk.id_pendaftaran
            WHERE t.id_tagihan = ?
        `, [id]);

    if (tagihanResult.length === 0) {
      return res.status(404).json({ message: 'Tagihan tidak ditemukan' });
    }

    const tagihan = tagihanResult[0];

    // Check if user is owner
    const isOwner = tagihan.id_pemilik === id_pengguna;

    // Check if user is pengelola
    const [pengelolaCheck] = await pool.query(
      `SELECT id_pengguna FROM tenaga_kos 
             WHERE id_pendaftaran = ? AND id_pengguna = ? AND peran = 'pengelola'`,
      [tagihan.id_pendaftaran, id_pengguna]
    );
    const isPengelola = pengelolaCheck.length > 0;

    if (!isOwner && !isPengelola) {
      return res.status(403).json({ message: 'Akses ditolak. Hanya pemilik atau pengelola yang dapat approve tagihan.' });
    }

    // --- Langkah 3: Check Status Tagihan ---
    if (tagihan.status_tagihan !== 'menunggu_konfirmasi') {
      return res.status(400).json({ message: `Tagihan ini tidak dalam status menunggu konfirmasi (Status saat ini: ${tagihan.status_tagihan})` });
    }

    // --- Langkah 4: Update status to sudah_dibayar (Hapus RETURNING *) ---
    const [updateResult] = await pool.query(
      `UPDATE tagihan 
             SET status_tagihan = 'sudah_dibayar', updated_at = NOW()
             WHERE id_tagihan = ?`,
      [id]
    );

    if (updateResult.affectedRows === 0) {
      return res.status(500).json({ message: 'Gagal memperbarui status tagihan.' });
    }

    // --- Langkah 5: Ambil data terbaru untuk respons ---
    const [finalTagihan] = await pool.query(
      `SELECT * FROM tagihan WHERE id_tagihan = ?`,
      [id]
    );

    res.status(200).json({
      message: 'Tagihan berhasil diapprove',
      data: finalTagihan[0]
    });
  } catch (error) {
    console.error('Approve tagihan error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 37. UPDATE TAGIHAN (REVISI - Untuk Upload Bukti Pembayaran oleh Penyewa)
const updateTagihan = async (req, res) => {
  try {
    const { id } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const {
      foto_bukti_pembayaran,
      tanggal_pembayaran
      // Status tagihan akan dipaksa ke 'menunggu_konfirmasi' jika bukti diunggah
    } = req.body;

    // --- Langkah 1: Get user info ---
    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }
    const id_pengguna_login = userResult[0].id_pengguna;

    // --- Langkah 2: Verify tagihan exists and belongs to this user ---
    const [tagihanResult] = await pool.query(
      'SELECT id_pengguna, status_tagihan FROM tagihan WHERE id_tagihan = ?',
      [id]
    );

    if (tagihanResult.length === 0) {
      return res.status(404).json({ message: 'Tagihan tidak ditemukan' });
    }

    // Verifikasi kepemilikan
    if (tagihanResult[0].id_pengguna !== id_pengguna_login) {
      return res.status(403).json({ message: 'Akses ditolak. Tagihan ini bukan milik Anda.' });
    }

    // Cek status saat ini
    if (tagihanResult[0].status_tagihan === 'sudah_dibayar' || tagihanResult[0].status_tagihan === 'batal') {
      return res.status(400).json({ message: `Tagihan tidak dapat diupdate karena status saat ini adalah ${tagihanResult[0].status_tagihan}.` });
    }

    // --- Langkah 3: Build Dynamic Update Query ---
    const updates = [];
    const values = [];

    // 1. Update Bukti Pembayaran
    if (foto_bukti_pembayaran) {
      updates.push(`foto_bukti_pembayaran = ?`);
      values.push(foto_bukti_pembayaran);

      // Jika bukti diunggah, status tagihan harus diubah menjadi 'menunggu_konfirmasi'
      if (tagihanResult[0].status_tagihan !== 'menunggu_konfirmasi') {
        updates.push(`status_tagihan = ?`);
        values.push('menunggu_konfirmasi');
      }
    }

    // 2. Update Tanggal Pembayaran
    if (tanggal_pembayaran) {
      updates.push(`tanggal_pembayaran = ?`);
      values.push(tanggal_pembayaran);
    }

    // Jika tidak ada bukti pembayaran atau tanggal yang dikirim, batalkan update
    if (updates.length === 0) {
      return res.status(400).json({ message: 'Tidak ada data foto bukti pembayaran atau tanggal pembayaran yang akan diupdate.' });
    }

    // Tambahkan updated_at
    updates.push(`updated_at = NOW()`);

    // Tambahkan id tagihan ke akhir array values
    values.push(id);

    // Perbaiki sintaks query update (Hapus RETURNING *)
    const updateQuery = `
             UPDATE tagihan 
             SET ${updates.join(', ')}
             WHERE id_tagihan = ?
         `;

    try {
      const [updateResult] = await pool.query(updateQuery, values);

      if (updateResult.affectedRows === 0) {
        return res.status(404).json({ message: 'Gagal mengupdate tagihan atau tagihan tidak ditemukan.' });
      }
    } catch (updateError) {
      // Handle ER_DATA_TOO_LONG error for foto_bukti_pembayaran
      // Check multiple error indicators: code, sqlState, or sqlMessage
      const isDataTooLongError = (
        (updateError.code === 'ER_DATA_TOO_LONG' || updateError.sqlState === '22001') &&
        updateError.sqlMessage && 
        updateError.sqlMessage.includes('foto_bukti_pembayaran')
      );
      
      if (isDataTooLongError) {
        console.log('Foto bukti pembayaran terlalu panjang, mencoba mengubah kolom menjadi LONGTEXT...');
        console.log('Error details:', {
          code: updateError.code,
          sqlState: updateError.sqlState,
          sqlMessage: updateError.sqlMessage?.substring(0, 200)
        });
        try {
          await pool.query(`ALTER TABLE tagihan MODIFY COLUMN foto_bukti_pembayaran LONGTEXT`);
          console.log('Kolom foto_bukti_pembayaran berhasil diubah menjadi LONGTEXT, mencoba update lagi...');
          
          // Retry update
          const [updateResult] = await pool.query(updateQuery, values);

          if (updateResult.affectedRows === 0) {
            return res.status(404).json({ message: 'Gagal mengupdate tagihan atau tagihan tidak ditemukan.' });
          }
        } catch (retryError) {
          console.error('Error retrying update after column modification:', retryError);
          res.status(500).json({ message: 'Gagal mengupdate tagihan setelah modifikasi kolom', error: retryError.message });
          return;
        }
      } else {
        throw updateError;
      }
    }

    // --- Langkah 4: Ambil data terbaru untuk respons ---
    const [finalTagihan] = await pool.query(
      `SELECT * FROM tagihan WHERE id_tagihan = ?`,
      [id]
    );

    res.status(200).json({
      message: 'Bukti pembayaran berhasil diunggah. Menunggu konfirmasi dari pengelola/pemilik.',
      data: finalTagihan[0]
    });

  } catch (error) {
    console.error('Update tagihan error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 45. CREATE METERAN AIR (REVISI)
const createMeteranAir = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const { id_pendaftaran, judul, tanggal, nilai_meteran, foto_meteran } = req.body;

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    if (!id_pendaftaran || !tanggal || !nilai_meteran) {
      return res.status(400).json({ message: 'id_pendaftaran, tanggal, dan nilai_meteran wajib diisi' });
    }

    // --- Langkah 1: Get user info ---
    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }
    const id_pengguna = userResult[0].id_pengguna;

    // --- Langkah 2: Verify ownership or tenaga kos ---
    const [kosCheck] = await pool.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosCheck.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    const isPemilik = kosCheck[0].id_pemilik === id_pengguna;

    const [tenagaCheck] = await pool.query(
      // Cek apakah user adalah pemilik ATAU tenaga kos di pendaftaran ini
      'SELECT id_tenaga FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
      [id_pendaftaran, id_pengguna]
    );
    const isTenaga = tenagaCheck.length > 0;

    if (!isPemilik && !isTenaga) {
      return res.status(403).json({ message: 'Akses ditolak. Anda bukan pemilik atau tenaga kos di kos ini.' });
    }

    // --- Langkah 3: Eksekusi INSERT (Hapus RETURNING *) ---
    const [insertResult] = await pool.query(
      `INSERT INTO meteran_air (id_pendaftaran, judul, tanggal, nilai_meteran, foto_meteran, created_by)
             VALUES (?, ?, ?, ?, ?, ?)`,
      [id_pendaftaran, judul || null, tanggal, nilai_meteran, foto_meteran || null, id_pengguna]
    );

    const newMeteranId = insertResult.insertId;

    if (!newMeteranId) {
      return res.status(500).json({ message: 'Gagal mendapatkan ID meteran air yang baru dibuat.' });
    }

    // --- Langkah 4: Ambil data terbaru untuk respons ---
    const [finalMeteran] = await pool.query(
      `SELECT ma.*, p.nama_pengguna AS nama_creator 
              FROM meteran_air ma
              JOIN pengguna p ON ma.created_by = p.id_pengguna
              WHERE ma.id_meteran_air = ?`,
      [newMeteranId]
    );

    res.status(201).json({
      message: 'Meteran air berhasil ditambahkan',
      data: finalMeteran[0]
    });

  } catch (error) {
    console.error('Create meteran air error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 46. GET METERAN AIR BY KOS
const getMeteranAirByKos = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userResult[0].id_pengguna;

    // Verify access
    const [kosCheck] = await pool.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosCheck.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    const isPemilik = kosCheck[0].id_pemilik === id_pengguna;
    const [tenagaCheck] = await pool.query(
      'SELECT id_tenaga FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
      [id_pendaftaran, id_pengguna]
    );
    const isTenaga = tenagaCheck.length > 0;

    if (!isPemilik && !isTenaga) {
      return res.status(403).json({ message: 'Akses ditolak' });
    }

    const [result] = await pool.query(
      `SELECT ma.*, p.nama_pengguna as created_by_name
       FROM meteran_air ma
       LEFT JOIN pengguna p ON ma.created_by = p.id_pengguna
       WHERE ma.id_pendaftaran = ?
       ORDER BY ma.tanggal DESC, ma.created_at DESC`,
      [id_pendaftaran]
    );

    res.status(200).json(result);
  } catch (error) {
    console.error('Get meteran air error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 47. DELETE METERAN AIR
const deleteMeteranAir = async (req, res) => {
  try {
    const { id } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const [result] = await pool.query('DELETE FROM meteran_air WHERE id = ? RETURNING *', [id]);

    if (result.length === 0) {
      return res.status(404).json({ message: 'Meteran air tidak ditemukan' });
    }

    res.status(200).json({ message: 'Meteran air berhasil dihapus' });
  } catch (error) {
    console.error('Delete meteran air error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 48. CREATE METERAN LISTRIK (REVISI)
const createMeteranListrik = async (req, res) => {
  try {
    const supabase_user_id = req.query.supabase_user_id || req.body.supabase_user_id || req.headers['x-supabase-user-id'];
    const { id_pendaftaran, judul, tanggal, nilai_meteran, foto_meteran } = req.body;

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    if (!id_pendaftaran || !tanggal || !nilai_meteran) {
      return res.status(400).json({ message: 'id_pendaftaran, tanggal, dan nilai_meteran wajib diisi' });
    }

    // --- Langkah 1: Get user info ---
    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }
    const id_pengguna = userResult[0].id_pengguna;

    // --- Langkah 2: Verify ownership or tenaga kos ---
    const [kosCheck] = await pool.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosCheck.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    const isPemilik = kosCheck[0].id_pemilik === id_pengguna;

    const [tenagaCheck] = await pool.query(
      // Cek apakah user adalah pemilik ATAU tenaga kos di pendaftaran ini
      'SELECT id_tenaga FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
      [id_pendaftaran, id_pengguna]
    );
    const isTenaga = tenagaCheck.length > 0;

    if (!isPemilik && !isTenaga) {
      return res.status(403).json({ message: 'Akses ditolak. Anda bukan pemilik atau tenaga kos di kos ini.' });
    }

    // --- Langkah 3: Eksekusi INSERT (Hapus RETURNING *) ---
    const [insertResult] = await pool.query(
      `INSERT INTO meteran_listrik (id_pendaftaran, judul, tanggal, nilai_meteran, foto_meteran, created_by)
             VALUES (?, ?, ?, ?, ?, ?)`,
      [id_pendaftaran, judul || null, tanggal, nilai_meteran, foto_meteran || null, id_pengguna]
    );

    const newMeteranId = insertResult.insertId;

    if (!newMeteranId) {
      return res.status(500).json({ message: 'Gagal mendapatkan ID meteran listrik yang baru dibuat.' });
    }

    // --- Langkah 4: Ambil data terbaru untuk respons ---
    const [finalMeteran] = await pool.query(
      `SELECT ml.*, p.nama_pengguna AS nama_creator 
              FROM meteran_listrik ml
              JOIN pengguna p ON ml.created_by = p.id_pengguna
              WHERE ml.id_meteran_listrik = ?`,
      [newMeteranId]
    );

    res.status(201).json({
      message: 'Meteran listrik berhasil ditambahkan',
      data: finalMeteran[0]
    });

  } catch (error) {
    console.error('Create meteran listrik error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 49. GET METERAN LISTRIK BY KOS
const getMeteranListrikByKos = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const id_pengguna = userResult[0].id_pengguna;

    // Verify access
    const [kosCheck] = await pool.query(
      'SELECT id_pemilik FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosCheck.length === 0) {
      return res.status(404).json({ message: 'Kos tidak ditemukan' });
    }

    const isPemilik = kosCheck[0].id_pemilik === id_pengguna;
    const [tenagaCheck] = await pool.query(
      'SELECT id_tenaga FROM tenaga_kos WHERE id_pendaftaran = ? AND id_pengguna = ?',
      [id_pendaftaran, id_pengguna]
    );
    const isTenaga = tenagaCheck.length > 0;

    if (!isPemilik && !isTenaga) {
      return res.status(403).json({ message: 'Akses ditolak' });
    }

    const [result] = await pool.query(
      `SELECT ml.*, p.nama_pengguna as created_by_name
       FROM meteran_listrik ml
       LEFT JOIN pengguna p ON ml.created_by = p.id_pengguna
       WHERE ml.id_pendaftaran = ?
       ORDER BY ml.tanggal DESC, ml.created_at DESC`,
      [id_pendaftaran]
    );

    res.status(200).json(result);
  } catch (error) {
    console.error('Get meteran listrik error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

// 50. DELETE METERAN LISTRIK
const deleteMeteranListrik = async (req, res) => {
  try {
    const { id } = req.params;
    const supabase_user_id = req.query.supabase_user_id || req.headers['x-supabase-user-id'];

    if (!supabase_user_id) {
      return res.status(400).json({ message: 'Supabase User ID tidak ditemukan' });
    }

    const [userResult] = await pool.query(
      'SELECT id_pengguna FROM pengguna WHERE supabase_user_id = ?',
      [supabase_user_id]
    );

    if (userResult.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan' });
    }

    const [result] = await pool.query('DELETE FROM meteran_listrik WHERE id = ? RETURNING *', [id]);

    if (result.length === 0) {
      return res.status(404).json({ message: 'Meteran listrik tidak ditemukan' });
    }

    res.status(200).json({ message: 'Meteran listrik berhasil dihapus' });
  } catch (error) {
    console.error('Delete meteran listrik error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
};

module.exports = {
  checkEmail,
  signup,
  getMe,
  getTenagaKosStatus,
  checkUser,
  getOwnerStatus,
  getOwnerAllStatus,
  getMyRooms,
  getPelanggaran,
  createPelanggaran,
  updatePelanggaran,
  updateStatusPelanggaran,
  deletePelanggaran,
  getPengaduan,
  getUnitSewaForPengaduan,
  createPengaduan,
  getPropertiMilik,
  getUnitPropertiMilik,
  createUnitProperti,
  getPengaduanByKos,
  updateResponPengaduan,
  getPelanggaranByKos,
  getTenagaKosByKos,
  getStokBarangByKos,
  createStokBarang,
  updateStokBarang,
  deleteStokBarang,
  updateQuantityStok,
  createKamarKos,
  updateKamarKos,
  getPaket,
  getPaketByKos,
  createPaket,
  updatePaket,
  deletePaket,
  addTenagaKos,
  deleteTenagaKos,
  createTagihan,
  getTagihanByUser,
  getTagihanByKos,
  getLaporanKeuanganPenyewa,
  approveTagihan,
  updateTagihan,
  createJadwalPekerja,
  getJadwalPekerjaByKos,
  getJadwalPekerjaByPekerja,
  updateJadwalPekerja,
  deleteJadwalPekerja,
  createLogPekerjaan,
  getLogPekerjaanByJadwal,
  getTransaksiStokByKos,
  createMeteranAir,
  getMeteranAirByKos,
  deleteMeteranAir,
  createMeteranListrik,
  getMeteranListrikByKos,
  deleteMeteranListrik,
  updateInformasiKos,
  updatePendaftaranKos,
  resubmitPendaftaranKos

};

