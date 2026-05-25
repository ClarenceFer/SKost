const pool = require("../config/database");

// Ambil daftar paket
const getAllPaket = async (req, res) => {
  try {
    const result = await pool.query(`SELECT * FROM Paket ORDER BY tanggal_dibuat DESC`);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Tambah paket
const tambahPaket = async (req, res) => {
  try {
    const { id_unit_sewa, id_unit, nomor_resi, tanggal_tiba, foto_paket } = req.body;
    const query = `
      INSERT INTO Paket (id_unit_sewa, id_unit, nomor_resi, tanggal_tiba, foto_paket)
      VALUES ($1, $2, $3, $4, $5) RETURNING *;
    `;
    try {
      const result = await pool.query(query, [id_unit_sewa, id_unit, nomor_resi, tanggal_tiba, foto_paket]);
      res.status(201).json(result.rows[0]);
    } catch (insertError) {
      // Handle data too long error for foto_paket (PostgreSQL uses different error codes)
      if (insertError.code === '22001' || (insertError.message && insertError.message.includes('foto_paket'))) {
        console.log('Foto paket terlalu panjang, mencoba mengubah kolom menjadi TEXT...');
        try {
          await pool.query(`ALTER TABLE Paket ALTER COLUMN foto_paket TYPE TEXT`);
          console.log('Kolom foto_paket berhasil diubah menjadi TEXT, mencoba insert lagi...');
          
          // Retry insert
          const result = await pool.query(query, [id_unit_sewa, id_unit, nomor_resi, tanggal_tiba, foto_paket]);
          res.status(201).json(result.rows[0]);
        } catch (retryError) {
          console.error('Error retrying insert after column modification:', retryError);
          res.status(500).json({ message: 'Gagal menambahkan paket setelah modifikasi kolom' });
        }
      } else {
        throw insertError;
      }
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Update status paket
const updateStatusPaket = async (req, res) => {
  try {
    const { id_paket } = req.params;
    const { status_paket } = req.body;
    const result = await pool.query(
      `UPDATE Paket SET status_paket = $1 WHERE id_paket = $2 RETURNING *`,
      [status_paket, id_paket]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// Hapus paket
const deletePaket = async (req, res) => {
  try {
    const { id_paket } = req.params;
    await pool.query(`DELETE FROM Paket WHERE id_paket = $1`, [id_paket]);
    res.json({ message: "Paket berhasil dihapus" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  getAllPaket,
  tambahPaket,
  updateStatusPaket,
  deletePaket
};