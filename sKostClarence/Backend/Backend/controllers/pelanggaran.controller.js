// controllers/pelanggaran.controller.js
const pool = require('../config/database');

// Ambil semua pelanggaran — support filter id_pengguna (pemilik sewa) dan id_pendaftaran (kos tertentu)
// Ambil semua pelanggaran — support filter id_pemilik (pemilik kos) dan id_pendaftaran (kos tertentu)
const getAllPelanggaran = async (req, res) => {
  try {
    const { id_pemilik, id_pendaftaran } = req.query;
    const params = [];
    let where = '';

    // Join chain: pelanggaran -> unit_sewa (us) -> pendaftaran_kos (pk)
    if (id_pemilik) {
      params.push(id_pemilik);
      where += ` WHERE pk.id_pemilik = $${params.length}`;  // 🔥 beda dari sebelumnya
    }

    if (id_pendaftaran) {
      params.push(id_pendaftaran);
      where += where
        ? ` AND us.id_pendaftaran = $${params.length}`
        : ` WHERE us.id_pendaftaran = $${params.length}`;
    }

    const query = `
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
      ${where}
      ORDER BY pel.tanggal_pelanggaran DESC
    `;

    const result = await pool.query(query, params);
    res.json(result.rows || []);
  } catch (error) {
    console.error('Error getAllPelanggaran:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
};


// Create pelanggaran
const createPelanggaran = async (req, res) => {
  try {
    const {
      id_unit_sewa,
      jenis_pelanggaran,
      deskripsi,
      tanggal_pelanggaran,
      status_penanganan,
      bukti_pelanggaran
    } = req.body;

    const result = await pool.query(
      `INSERT INTO pelanggaran
        (id_unit_sewa, jenis_pelanggaran, deskripsi, tanggal_pelanggaran, status_penanganan, bukti_pelanggaran)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [id_unit_sewa, jenis_pelanggaran, deskripsi, tanggal_pelanggaran, status_penanganan, bukti_pelanggaran || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error createPelanggaran:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
};

// Update full pelanggaran (edit)
const updatePelanggaran = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      id_unit_sewa,
      jenis_pelanggaran,
      deskripsi,
      tanggal_pelanggaran,
      status_penanganan,
      bukti_pelanggaran
    } = req.body;

    const result = await pool.query(
      `UPDATE pelanggaran SET
        id_unit_sewa = $1,
        jenis_pelanggaran = $2,
        deskripsi = $3,
        tanggal_pelanggaran = $4,
        status_penanganan = $5,
        bukti_pelanggaran = $6
       WHERE id_pelanggaran = $7
       RETURNING *`,
      [id_unit_sewa, jenis_pelanggaran, deskripsi, tanggal_pelanggaran, status_penanganan, bukti_pelanggaran || null, id]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'Pelanggaran not found' });
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updatePelanggaran:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
};

// Update hanya status penanganan (existing endpoint)
const updatePelanggaranStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status_penanganan } = req.body;

    const result = await pool.query(
      `UPDATE pelanggaran SET status_penanganan = $1 WHERE id_pelanggaran = $2 RETURNING *`,
      [status_penanganan, id]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'Pelanggaran not found' });
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updatePelanggaranStatus:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
};

// Delete pelanggaran
const deletePelanggaran = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `DELETE FROM pelanggaran WHERE id_pelanggaran = $1 RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) return res.status(404).json({ error: 'Pelanggaran not found' });
    res.json({ message: 'Deleted', data: result.rows[0] });
  } catch (error) {
    console.error('Error deletePelanggaran:', error);
    res.status(500).json({ error: 'Internal server error', message: error.message });
  }
};

module.exports = {
  getAllPelanggaran,
  createPelanggaran,
  updatePelanggaran,
  updatePelanggaranStatus,
  deletePelanggaran
};
