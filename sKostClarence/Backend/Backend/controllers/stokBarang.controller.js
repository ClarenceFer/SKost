const pool = require('../config/database');

const mapStokRow = (row) => ({
  id: row.id_stok,
  id_pendaftaran: row.id_pendaftaran,
  nama_barang: row.nama_barang,
  posisi_barang: row.posisi_barang,
  jumlah_stok: row.jumlah,
  satuan: row.satuan,
  harga_satuan: Number(row.harga_satuan) || 0,
  catatan: row.catatan,
  created_at: row.created_at,
  updated_at: row.updated_at
});

// GET /api/stok-barang/kos/:id_pendaftaran
const getStokByKos = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;

    const result = await pool.query(
      `SELECT 
        id_stok,
        id_pendaftaran,
        nama_barang,
        posisi_barang,
        jumlah,
        satuan,
        harga_satuan,
        catatan,
        created_at,
        updated_at
      FROM stok_barang
      WHERE id_pendaftaran = $1
      ORDER BY created_at DESC`,
      [id_pendaftaran]
    );

    res.json(result.rows.map(mapStokRow));
  } catch (error) {
    console.error('Error fetching stok barang:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// POST /api/stok-barang
const createStokBarang = async (req, res) => {
  try {
    const {
      id_pendaftaran,
      nama_barang,
      posisi_barang,
      jumlah_stok,
      satuan,
      harga_satuan,
      catatan
    } = req.body;

    if (!id_pendaftaran || !nama_barang || !posisi_barang) {
      return res.status(400).json({ error: 'id_pendaftaran, nama_barang, dan posisi_barang wajib diisi' });
    }

    const jumlah = Number(jumlah_stok) || 0;

    const result = await pool.query(
      `INSERT INTO stok_barang (
        id_pendaftaran,
        nama_barang,
        posisi_barang,
        jumlah,
        satuan,
        harga_satuan,
        catatan
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *`,
      [
        id_pendaftaran,
        nama_barang,
        posisi_barang,
        jumlah,
        satuan || 'unit',
        harga_satuan ? Number(harga_satuan) : 0,
        catatan || null
      ]
    );

    res.status(201).json({
      message: 'Stok barang berhasil ditambahkan',
      data: mapStokRow(result.rows[0])
    });
  } catch (error) {
    console.error('Error creating stok barang:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// PUT /api/stok-barang/:id_stok
const updateStokBarang = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      nama_barang,
      posisi_barang,
      jumlah_stok,
      satuan,
      harga_satuan,
      catatan
    } = req.body;

    const result = await pool.query(
      `UPDATE stok_barang
      SET
        nama_barang = COALESCE($1, nama_barang),
        posisi_barang = COALESCE($2, posisi_barang),
        jumlah = COALESCE($3, jumlah),
        satuan = COALESCE($4, satuan),
        harga_satuan = COALESCE($5, harga_satuan),
        catatan = COALESCE($6, catatan),
        updated_at = NOW()
      WHERE id_stok = $7
      RETURNING *`,
      [
        nama_barang || null,
        posisi_barang || null,
        typeof jumlah_stok === 'number' ? jumlah_stok : (jumlah_stok ? Number(jumlah_stok) : null),
        satuan || null,
        typeof harga_satuan === 'number' ? harga_satuan : (harga_satuan ? Number(harga_satuan) : null),
        catatan || null,
        id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Stok barang tidak ditemukan' });
    }

    res.json({
      message: 'Stok barang berhasil diperbarui',
      data: mapStokRow(result.rows[0])
    });
  } catch (error) {
    console.error('Error updating stok barang:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// DELETE /api/stok-barang/:id_stok
const deleteStokBarang = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM stok_barang WHERE id_stok = $1 RETURNING id_stok',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Stok barang tidak ditemukan' });
    }

    res.json({ message: 'Stok barang berhasil dihapus' });
  } catch (error) {
    console.error('Error deleting stok barang:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getStokByKos,
  createStokBarang,
  updateStokBarang,
  deleteStokBarang
};


