const pool = require('../config/database');

const getUnitsByPemilik = async (req, res) => {
  try {
    const pemilikId = req.user?.id_pengguna;
    if (!pemilikId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const result = await pool.query(
      `
      SELECT
        up.*,
        p.nama_properti,
        p.alamat,
        COALESCE(us.status_sewa, 'belum_disewa') AS status_sewa,
        us.id_unit_sewa,
        us.tanggal_mulai_sewa,
        us.tanggal_selesai_sewa,
        us.harga_sewa,
        us.durasi,
        penyewa.nama_pengguna AS nama_penyewa,
        penyewa.email AS email_penyewa
      FROM unit_properti up
      JOIN properti p ON up.id_properti = p.id_properti
      LEFT JOIN unit_sewa us
        ON us.id_unit = up.id_unit AND us.status_sewa = 'aktif'
      LEFT JOIN pengguna penyewa
        ON us.id_pengguna = penyewa.id_pengguna
      WHERE p.id_pemilik = $1
      ORDER BY up.id_unit DESC
      `,
      [pemilikId]
    );

    res.json(result.rows || []);
  } catch (error) {
    console.error('Error fetching unit properti:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const createUnitProperti = async (req, res) => {
  try {
    const pemilikId = req.user?.id_pengguna;
    if (!pemilikId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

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

    if (!id_properti || !nama_unit || !id_tipe_unit || !kapasitas_orang) {
      return res.status(400).json({ error: 'id_properti, nama_unit, id_tipe_unit, dan kapasitas_orang wajib diisi' });
    }

    // Pastikan properti milik pemilik ini
    const propertiResult = await pool.query(
      `SELECT id_properti FROM properti WHERE id_properti = $1 AND id_pemilik = $2`,
      [id_properti, pemilikId]
    );

    if (propertiResult.rows.length === 0) {
      return res.status(403).json({ error: 'Anda tidak memiliki properti tersebut' });
    }

    const result = await pool.query(
      `
      INSERT INTO unit_properti (
        id_properti,
        id_jenis,
        nama_unit,
        id_tipe_unit,
        lantai,
        status_isi,
        status_buka,
        kapasitas_orang
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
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

    res.status(201).json({
      message: 'Unit berhasil ditambahkan',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating unit properti:', error);
    res.status(500).json({ error: 'Internal server error', details: error.message });
  }
};

module.exports = {
  getUnitsByPemilik,
  createUnitProperti
};

