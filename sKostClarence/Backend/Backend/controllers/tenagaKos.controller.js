const pool = require('../config/database');
const bcrypt = require('bcrypt');

const allowedRoles = ['pekerja', 'pengelola'];

const mapTenagaRow = (row) => ({
  id_tenaga: row.id_tenaga,
  id_pendaftaran: row.id_pendaftaran,
  id_pengguna: row.id_pengguna,
  nama_pengguna: row.nama_pengguna,
  email: row.email,
  nomor_telepon: row.nomor_telepon,
  peran: row.peran,
  catatan: row.catatan,
  created_at: row.created_at
});

const getMyStatus = async (req, res) => {
  try {
    const { id_pengguna } = req.user;

    console.log('getMyStatus called with req.user:', req.user);
    console.log('id_pengguna from token:', id_pengguna, 'type:', typeof id_pengguna);

    if (!id_pengguna) {
      console.error('id_pengguna is missing from req.user');
      return res.status(400).json({ error: 'User ID tidak ditemukan' });
    }

    // Convert to integer to ensure type consistency
    const userId = parseInt(id_pengguna, 10);
    if (isNaN(userId)) {
      console.error('id_pengguna is not a valid number:', id_pengguna);
      return res.status(400).json({ error: 'User ID tidak valid' });
    }

    console.log('Querying tenaga_kos for user_id:', userId);

    // First, check if user exists in tenaga_kos table at all
    const checkQuery = await pool.query(
      `SELECT * FROM tenaga_kos WHERE id_pengguna = $1`,
      [userId]
    );
    console.log(`Found ${checkQuery.rows.length} records in tenaga_kos for user ${userId}`);
    if (checkQuery.rows.length > 0) {
      console.log('Sample tenaga_kos records:', checkQuery.rows.slice(0, 2));
    }

    // Main query with JOIN
    const result = await pool.query(
      `SELECT tk.id_tenaga,
              tk.id_pendaftaran,
              tk.peran,
              p.nama_kos,
              p.alamat_lengkap,
              p.kota,
              p.provinsi,
              p.status_verifikasi,
              tk.created_at
       FROM tenaga_kos tk
       JOIN pendaftaran_kos p ON p.id_pendaftaran = tk.id_pendaftaran
       WHERE tk.id_pengguna = $1
         AND p.status_verifikasi = 'approved'
       ORDER BY tk.created_at DESC`,
      [userId]
    );

    console.log(`Found ${result.rows.length} approved kos for user ${userId}`);
    if (result.rows.length > 0) {
      console.log('Sample results:', result.rows.slice(0, 2));
    } else {
      // Check if there are kos but not approved
      const unapprovedQuery = await pool.query(
        `SELECT tk.id_pendaftaran, p.status_verifikasi
         FROM tenaga_kos tk
         JOIN pendaftaran_kos p ON p.id_pendaftaran = tk.id_pendaftaran
         WHERE tk.id_pengguna = $1`,
        [userId]
      );
      console.log(`Found ${unapprovedQuery.rows.length} kos (including unapproved) for user ${userId}`);
      if (unapprovedQuery.rows.length > 0) {
        console.log('Kos statuses:', unapprovedQuery.rows.map(r => ({ 
          id_pendaftaran: r.id_pendaftaran, 
          status: r.status_verifikasi 
        })));
      }
    }

    res.json(result.rows);
  } catch (error) {
    console.error("Error fetching tenaga my-status:", error);
    console.error("Error stack:", error.stack);
    res.status(500).json({ error: "Internal server error", details: error.message });
  }
};


const getTenagaByKos = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;
    const result = await pool.query(
      `SELECT tk.id_tenaga,
              tk.id_pendaftaran,
              tk.id_pengguna,
              tk.peran,
              tk.catatan,
              tk.created_at,
              p.nama_pengguna,
              p.email,
              p.nomor_telepon
       FROM tenaga_kos tk
       LEFT JOIN pengguna p ON tk.id_pengguna = p.id_pengguna
       WHERE tk.id_pendaftaran = $1
       ORDER BY tk.created_at DESC`,
      [id_pendaftaran]
    );
    res.json(result.rows.map(mapTenagaRow));
  } catch (error) {
    console.error('Error fetching tenaga kos:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const addTenagaKos = async (req, res) => {
  try {
    const {
      id_pendaftaran,
      id_pengguna,
      peran,
      catatan,
      nama_pengguna,
      email,
      nomor_telepon
    } = req.body;

    if (!id_pendaftaran || !peran) {
      return res.status(400).json({ error: 'id_pendaftaran dan peran wajib diisi' });
    }

    if (!allowedRoles.includes(peran)) {
      return res.status(400).json({ error: 'Peran tidak valid' });
    }

    let penggunaId = id_pengguna;

    if (!penggunaId) {
      if (!nama_pengguna || !email) {
        return res.status(400).json({ error: 'Nama dan email wajib diisi ketika membuat pengguna baru' });
      }

      const existingUser = await pool.query(
        'SELECT id_pengguna, role FROM pengguna WHERE email = $1',
        [email]
      );

      if (existingUser.rows.length > 0) {
        const existing = existingUser.rows[0];
        penggunaId = existing.id_pengguna;
        // Update role, nama, dan nomor telepon jika berbeda
        await pool.query(
          'UPDATE pengguna SET role = $1, nama_pengguna = COALESCE($2, nama_pengguna), nomor_telepon = COALESCE($3, nomor_telepon) WHERE id_pengguna = $4',
          [peran, nama_pengguna || null, nomor_telepon || null, penggunaId]
        );
      } else {
        const passwordHash = await bcrypt.hash('password123', 10);
        const newUser = await pool.query(
          `INSERT INTO pengguna (nama_pengguna, email, password, nomor_telepon, role, terdaftar_oleh_pemilik)
           VALUES ($1, $2, $3, $4, $5, true)
           RETURNING id_pengguna`,
          [nama_pengguna, email, passwordHash, nomor_telepon || null, peran]
        );
        penggunaId = newUser.rows[0].id_pengguna;
      }
    } else {
      const penggunaResult = await pool.query(
        'SELECT id_pengguna, role FROM pengguna WHERE id_pengguna = $1',
        [penggunaId]
      );

      if (penggunaResult.rows.length === 0) {
        return res.status(404).json({ error: 'Pengguna tidak ditemukan' });
      }

      // Update role user jika berbeda dengan peran yang diminta
      const user = penggunaResult.rows[0];
      if (user.role !== peran) {
        await pool.query(
          'UPDATE pengguna SET role = $1 WHERE id_pengguna = $2',
          [peran, penggunaId]
        );
      }
    }

    const existing = await pool.query(
      `SELECT id_tenaga FROM tenaga_kos 
       WHERE id_pendaftaran = $1 AND id_pengguna = $2 AND peran = $3`,
      [id_pendaftaran, penggunaId, peran]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Pengguna sudah terdaftar pada kos ini' });
    }

    const result = await pool.query(
      `INSERT INTO tenaga_kos (id_pendaftaran, id_pengguna, peran, catatan)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [id_pendaftaran, penggunaId, peran, catatan || null]
    );

    const detail = await pool.query(
      `SELECT tk.id_tenaga,
              tk.id_pendaftaran,
              tk.id_pengguna,
              tk.peran,
              tk.catatan,
              tk.created_at,
              p.nama_pengguna,
              p.email,
              p.nomor_telepon
       FROM tenaga_kos tk
       LEFT JOIN pengguna p ON tk.id_pengguna = p.id_pengguna
       WHERE tk.id_tenaga = $1`,
      [result.rows[0].id_tenaga]
    );

    res.status(201).json({
      message: 'Tenaga kos berhasil ditambahkan',
      data: mapTenagaRow(detail.rows[0])
    });
  } catch (error) {
    console.error('Error adding tenaga kos:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const deleteTenagaKos = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      'DELETE FROM tenaga_kos WHERE id_tenaga = $1 RETURNING id_tenaga',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tenaga kos tidak ditemukan' });
    }

    res.json({ message: 'Tenaga kos berhasil dihapus' });
  } catch (error) {
    console.error('Error deleting tenaga kos:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
// controllers/tenagaKos.controller.js


const getRolesInKos = async (req, res) => {
  try {
    const { id_pengguna, id_pendaftaran } = req.query;

    const result = await pool.query(
      `SELECT peran 
       FROM tenaga_kos 
       WHERE id_pengguna = $1 AND id_pendaftaran = $2`,
      [id_pengguna, id_pendaftaran]
    );

    res.json(result.rows.map(r => r.peran)); // hasilnya array: ["pengelola", "pekerja"]
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Gagal mengambil role." });
  }
};

// Debug endpoint to check user assignments
const debugMyAssignments = async (req, res) => {
  try {
    const { id_pengguna } = req.user;
    const userId = parseInt(id_pengguna, 10);

    // Get all tenaga_kos records for this user
    const tenagaRecords = await pool.query(
      `SELECT * FROM tenaga_kos WHERE id_pengguna = $1`,
      [userId]
    );

    // Get all pendaftaran_kos that this user is assigned to
    const kosRecords = await pool.query(
      `SELECT 
        tk.*,
        pk.id_pendaftaran,
        pk.nama_kos,
        pk.status_verifikasi,
        pk.id_pemilik
       FROM tenaga_kos tk
       JOIN pendaftaran_kos pk ON pk.id_pendaftaran = tk.id_pendaftaran
       WHERE tk.id_pengguna = $1`,
      [userId]
    );

    // Get user info
    const userInfo = await pool.query(
      `SELECT id_pengguna, nama_pengguna, email, role FROM pengguna WHERE id_pengguna = $1`,
      [userId]
    );

    res.json({
      user: userInfo.rows[0] || null,
      tenaga_kos_records: tenagaRecords.rows,
      kos_assignments: kosRecords.rows,
      summary: {
        total_assignments: tenagaRecords.rows.length,
        approved_kos: kosRecords.rows.filter(k => k.status_verifikasi === 'approved').length,
        unapproved_kos: kosRecords.rows.filter(k => k.status_verifikasi !== 'approved').length
      }
    });
  } catch (error) {
    console.error('Debug error:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
};


module.exports = {
  getTenagaByKos,
  addTenagaKos,
  deleteTenagaKos,
  getMyStatus,   // ← WAJIB ADA kalau kamu pakai route-nya
  getRolesInKos,
  debugMyAssignments
};


