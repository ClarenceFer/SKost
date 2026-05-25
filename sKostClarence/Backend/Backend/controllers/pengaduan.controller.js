const pool = require("../config/database");
const getPengaduanByUser = async (req, res) => {
  try {
    const userId = req.user.id_pengguna;

    const result = await pool.query(
      `SELECT p.*, up.nama_unit, up.lantai 
       FROM pengaduan p
       LEFT JOIN unit_sewa us ON p.id_unit_sewa = us.id_unit_sewa
       LEFT JOIN unit_properti up ON us.id_unit = up.id_unit
       WHERE p.id_pengguna = $1
       ORDER BY p.tanggal_pengaduan DESC`,
      [userId]
    );

    return res.status(200).json(result.rows); // Return array directly
  } catch (error) {
    console.error("Error getPengaduanByUser:", error);
    return res.status(500).json({ error: "Server error" });
  }
};

const tambahPengaduan = async (req, res) => {
  try {
    const userId = req.user.id_pengguna;
    const { id_unit_sewa, deskripsi, judul_pengaduan } = req.body;

    if (!deskripsi)
      return res.status(400).json({ error: "Deskripsi tidak boleh kosong" });

    // Generate judul_pengaduan dari deskripsi jika tidak ada
    // Ambil 50 karakter pertama dari deskripsi sebagai judul
    let judul = judul_pengaduan;
    if (!judul || judul.trim() === '') {
      const deskripsiTrimmed = deskripsi.trim();
      // Ambil maksimal 50 karakter, potong di spasi terakhir jika memungkinkan
      if (deskripsiTrimmed.length > 50) {
        const truncated = deskripsiTrimmed.substring(0, 50);
        const lastSpace = truncated.lastIndexOf(' ');
        judul = lastSpace > 0 ? truncated.substring(0, lastSpace) + '...' : truncated + '...';
      } else {
        judul = deskripsiTrimmed;
      }
    }

    const result = await pool.query(
      `INSERT INTO pengaduan (id_unit_sewa, id_pengguna, judul_pengaduan, deskripsi)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [id_unit_sewa || null, userId, judul, deskripsi]
    );

    return res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Error tambahPengaduan:", error);
    return res.status(500).json({ error: "Server error" });
  }
};

// Di pengaduan.controller.js atau unit.controller.js

const getUnitSewaByUser = async (req, res) => {
  try {
    const userId = req.user.id_pengguna;

    const result = await pool.query(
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
       WHERE us.id_pengguna = $1 
       AND us.status_sewa = 'aktif'
       ORDER BY up.nama_unit`,
      [userId]
    );

    return res.status(200).json(result.rows);
  } catch (error) {
    console.error("Error getUnitSewaByUser:", error);
    return res.status(500).json({ error: "Server error" });
  }
};

// Get pengaduan berdasarkan kos (untuk pemilik/pengelola)
const getPengaduanByKos = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;

    const result = await pool.query(
      `SELECT 
        p.*,
        pg.nama_pengguna,
        pg.email,
        pg.nomor_telepon,
        up.nama_unit,
        up.lantai
       FROM pengaduan p
       JOIN pengguna pg ON p.id_pengguna = pg.id_pengguna
       LEFT JOIN unit_sewa us ON p.id_unit_sewa = us.id_unit_sewa
       LEFT JOIN unit_properti up ON us.id_unit = up.id_unit
       WHERE us.id_pendaftaran = $1 OR p.id_unit_sewa IN (
         SELECT id_unit_sewa FROM unit_sewa WHERE id_pendaftaran = $1
       )
       ORDER BY p.tanggal_pengaduan DESC`,
      [id_pendaftaran]
    );

    return res.status(200).json(result.rows);
  } catch (error) {
    console.error("Error getPengaduanByKos:", error);
    return res.status(500).json({ error: "Server error" });
  }
};

// Update respon dan status pengaduan
const updateResponPengaduan = async (req, res) => {
  try {
    const { id_pengaduan } = req.params;
    const { respon_admin, status_keluhan } = req.body;

    const result = await pool.query(
      `UPDATE pengaduan 
       SET respon_admin = $1, 
           status_keluhan = $2,
           tanggal_update = CURRENT_TIMESTAMP
       WHERE id_pengaduan = $3
       RETURNING *`,
      [respon_admin, status_keluhan, id_pengaduan]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Pengaduan tidak ditemukan" });
    }

    return res.status(200).json({
      message: "Respon berhasil disimpan",
      data: result.rows[0]
    });
  } catch (error) {
    console.error("Error updateResponPengaduan:", error);
    return res.status(500).json({ error: "Server error" });
  }
};

module.exports = {
  getPengaduanByUser,
  tambahPengaduan,
  getUnitSewaByUser,
  getPengaduanByKos,        // 🆕
  updateResponPengaduan      // 🆕
};