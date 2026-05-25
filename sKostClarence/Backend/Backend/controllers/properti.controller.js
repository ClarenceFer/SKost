const pool = require('../config/database');

const getPropertiByPemilik = async (req, res) => {
  try {
    const pemilikId = req.user?.id_pengguna;
    if (!pemilikId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const result = await pool.query(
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
      WHERE id_pemilik = $1
      ORDER BY tanggal_dibuat DESC
      `,
      [pemilikId]
    );

    res.json(result.rows || []);
  } catch (error) {
    console.error('Error fetching properti pemilik:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getPropertiByPemilik
};

