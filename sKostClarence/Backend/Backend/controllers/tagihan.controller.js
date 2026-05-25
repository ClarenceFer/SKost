// controllers/tagihan.controller.js
const pool = require('../config/database');

const getAllTagihan = async (req, res) => {
  try {
    console.log('Fetching tagihan...');
    console.log('Query params:', req.query);

    const { id_pengguna } = req.query;

    const params = [];
    let query = `
      SELECT 
        t.*,
        up.nama_unit AS nomor_kamar,
        pr.nama_properti AS nama_kos,
        EXTRACT(MONTH FROM t.tanggal_terbit)::INTEGER AS bulan,
        EXTRACT(YEAR FROM t.tanggal_terbit)::INTEGER AS tahun,
        CASE 
          WHEN t.status_tagihan = 'sudah_dibayar' THEN 'lunas'
          WHEN t.status_tagihan = 'menunggu_konfirmasi' THEN 'menunggu_konfirmasi'
          WHEN t.status_tagihan = 'terlambat' THEN 'terlambat'
          ELSE 'belum_lunas'
        END AS status_pembayaran,
        COALESCE(t.biaya_tambahan, 0) AS denda,
        t.total_tagihan AS jumlah_tagihan
      FROM tagihan t
      LEFT JOIN unit_sewa us ON t.id_unit_sewa = us.id_unit_sewa
      LEFT JOIN unit_properti up ON us.id_unit = up.id_unit
      LEFT JOIN properti pr ON up.id_properti = pr.id_properti
    `;

    if (id_pengguna) {
      query += ` WHERE t.id_pengguna = $1`;
      params.push(id_pengguna);
    }

    query += ` ORDER BY t.tanggal_terbit DESC`;

    const result = await pool.query(query, params);
    console.log(`Found ${result.rows.length} tagihan for id_pengguna: ${id_pengguna}`);
    res.json(result.rows || []);
  } catch (error) {
    console.error('Error fetching tagihan:', error);
    res.status(500).json([]);
  }
};



// Get tagihan by ID
const getTagihanById = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(`
      SELECT 
        t.*,
        up.nama_unit AS nama_unit,
        p.nama_pengguna,
        p.email
      FROM tagihan t
      LEFT JOIN unit_sewa us ON t.id_unit_sewa = us.id_unit_sewa
      LEFT JOIN unit_properti up ON us.id_unit = up.id_unit
      LEFT JOIN pengguna p ON us.id_pengguna = p.id_pengguna
      WHERE t.id_tagihan = $1
    `, [id]);

    if (result.rows.length === 0)
      return res.status(404).json({ error: 'Tagihan not found' });

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching tagihan by ID:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};


// controllers/tagihan.controller.js (Versi yang Ditingkatkan)
const createTagihan = async (req, res) => {
  try {
    const {
      jenis_tagihan,
      id_unit_sewa,
      id_pengguna,                 // ⬅ tambahkan kolom ini dari body
      total_tagihan,
      tanggal_terbit,
      tanggal_jatuh_tempo,
      status_tagihan
    } = req.body;

    // konversi id menjadi number
    const unitSewaId = parseInt(id_unit_sewa, 10);
    const penggunaId = parseInt(id_pengguna, 10);

    if (isNaN(unitSewaId) || isNaN(penggunaId)) {
      return res.status(400).json({ error: "ID unit sewa atau ID pengguna tidak valid." });
    }

    const totalTagihan = parseFloat(total_tagihan);
    if (isNaN(totalTagihan) || totalTagihan < 0) {
      return res.status(400).json({ error: "Total tagihan harus berupa angka positif." });
    }

    // Handle tanggal kosong dari frontend
    const tanggalTerbitFinal = tanggal_terbit || null;
    const tanggalJatuhTempoFinal = tanggal_jatuh_tempo || null;

    const result = await pool.query(`
      INSERT INTO tagihan (
        jenis_tagihan,
        id_unit_sewa,
        id_pengguna,             -- ⬅ masukkan user ke tagihan
        total_tagihan,
        tanggal_terbit,
        tanggal_jatuh_tempo,
        status_tagihan
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `, [
      jenis_tagihan,
      unitSewaId,
      penggunaId,
      totalTagihan,
      tanggalTerbitFinal,
      tanggalJatuhTempoFinal,
      status_tagihan
    ]);

    return res.status(201).json(result.rows[0]);

  } catch (error) {
    console.error("Error creating tagihan:", error);
    return res.status(500).json({ error: "Terjadi kesalahan server saat membuat tagihan." });
  }
};


// Update tagihan status
const updateTagihanStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status_tagihan } = req.body;
    const result = await pool.query(`
      UPDATE tagihan SET status_tagihan = $1 WHERE id_tagihan = $2 RETURNING *
    `, [status_tagihan, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tagihan not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating tagihan:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getAllTagihan,
  getTagihanById,
  createTagihan,
  updateTagihanStatus
};

