// controllers/unitSewa.controller.js
const pool = require('../config/database');

// Get all unit sewa (with filter by kos)
const getAllUnitSewa = async (req, res) => {
  try {
    const { id_pendaftaran } = req.query; // Filter by kos

    let query = `
      SELECT us.*, 
             p.nama_pengguna as nama_penyewa, 
             p.email as email_penyewa,
             pk.nama_kos,
             pk.id_pemilik
      FROM unit_sewa us
      LEFT JOIN pengguna p ON us.id_pengguna = p.id_pengguna
      LEFT JOIN pendaftaran_kos pk ON us.id_pendaftaran = pk.id_pendaftaran
    `;

    const params = [];

    if (id_pendaftaran) {
      query += ' WHERE us.id_pendaftaran = ?';
      params.push(id_pendaftaran);
    }

    query += " ORDER BY COALESCE(us.tanggal_mulai_sewa, us.tanggal_dibuat, '1970-01-01') DESC";

    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching unit sewa:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get unit sewa by kos owner
const getUnitSewaByOwner = async (req, res) => {
  try {
    const { id_pemilik } = req.params;

    const [rows] = await pool.query(`
      SELECT us.*, 
             p.nama_pengguna as nama_penyewa, 
             p.email as email_penyewa,
             pk.nama_kos,
             pk.id_pendaftaran
      FROM unit_sewa us
      LEFT JOIN pengguna p ON us.id_pengguna = p.id_pengguna
      INNER JOIN pendaftaran_kos pk ON us.id_pendaftaran = pk.id_pendaftaran
      WHERE pk.id_pemilik = ? 
        AND pk.status_verifikasi = 'approved'
      ORDER BY us.tanggal_dibuat DESC
    `, [id_pemilik]);

    res.json(rows);
  } catch (error) {
    console.error('Error fetching unit sewa by owner:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get unit sewa by specific kos
const getUnitSewaByKos = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;

    const [rows] = await pool.query(`
      SELECT us.*, 
             p.nama_pengguna as nama_penyewa, 
             p.email as email_penyewa,
             p.nomor_telepon as telepon_penyewa,
             pk.nama_kos,
             up.nama_unit,
             up.nomor_kamar,
             up.lantai,
             up.kapasitas_orang,
             up.harga_sewa as harga_sewa_unit,
             up.harga_sewa_harian,
             up.harga_sewa_mingguan,
             up.harga_sewa_bulanan,
             up.harga_sewa_tahunan,
             up.fasilitas_khusus,
             up.id_properti
      FROM unit_sewa us
      LEFT JOIN pengguna p ON us.id_pengguna = p.id_pengguna
      INNER JOIN pendaftaran_kos pk ON us.id_pendaftaran = pk.id_pendaftaran
      INNER JOIN unit_properti up ON us.id_unit = up.id_unit
      WHERE us.id_pendaftaran = ?
      ORDER BY up.nomor_kamar, up.nama_unit
    `, [id_pendaftaran]);

    res.json(rows);
  } catch (error) {
    console.error('Error fetching unit sewa by kos:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get unit sewa by ID
const getUnitSewaById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query(`
      SELECT us.*, 
             p.nama_pengguna as nama_penyewa, 
             p.email as email_penyewa,
             p.nomor_telepon as telepon_penyewa,
             pk.nama_kos,
             pk.id_pemilik
      FROM unit_sewa us
      LEFT JOIN pengguna p ON us.id_pengguna = p.id_pengguna
      LEFT JOIN pendaftaran_kos pk ON us.id_pendaftaran = pk.id_pendaftaran
      WHERE us.id_unit_sewa = ?
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Unit sewa not found' });
    }
    res.json(rows[0]);
  } catch (error) {
    console.error('Error fetching unit sewa:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get unit sewa by status
const getUnitSewaByStatus = async (req, res) => {
  try {
    const { status } = req.params;
    const { id_pendaftaran } = req.query;

    let query = `
      SELECT us.*, 
             p.nama_pengguna as nama_penyewa,
             pk.nama_kos
      FROM unit_sewa us
      LEFT JOIN pengguna p ON us.id_pengguna = p.id_pengguna
      LEFT JOIN pendaftaran_kos pk ON us.id_pendaftaran = pk.id_pendaftaran
      WHERE us.status_sewa = ?
    `;

    const params = [status];

    if (id_pendaftaran) {
      query += ' AND us.id_pendaftaran = ?';
      params.push(id_pendaftaran);
    }

    query += ' ORDER BY us.tanggal_dibuat DESC';

    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching unit sewa by status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Create unit sewa
const createUnitSewa = async (req, res) => {
  try {
    const {
      id_pendaftaran, // WAJIB: ID kos
      nomor_kamar,
      nama_unit,
      lantai,
      tipe_kamar,
      luas_kamar,
      harga_sewa,
      fasilitas,
      status_unit,
      status_sewa,
      foto_unit,
      deskripsi
    } = req.body;

    // Validasi id_pendaftaran
    if (!id_pendaftaran) {
      return res.status(400).json({ error: 'id_pendaftaran (ID Kos) wajib diisi' });
    }

    // Cek apakah kos exists dan approved
    const [kosCheck] = await pool.query(
      'SELECT * FROM pendaftaran_kos WHERE id_pendaftaran = ? AND status_verifikasi = ?',
      [id_pendaftaran, 'approved']
    );

    if (kosCheck.length === 0) {
      return res.status(404).json({ error: 'Kos tidak ditemukan atau belum disetujui' });
    }

    const finalStatusSewa = status_sewa || status_unit || 'belum_disewa';
    
    // Parse harga_sewa to number to avoid extra zeros
    const hargaSewaValue = harga_sewa ? parseFloat(harga_sewa) : null;

    const [insertResult] = await pool.query(`
      INSERT INTO unit_sewa (
        id_pendaftaran,
        nomor_kamar,
        nama_unit,
        lantai,
        tipe_kamar,
        luas_kamar,
        harga_sewa,
        fasilitas,
        status_sewa,
        foto_unit,
        deskripsi
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      id_pendaftaran,
      nomor_kamar,
      nama_unit,
      lantai,
      tipe_kamar,
      luas_kamar,
      hargaSewaValue,
      fasilitas,
      finalStatusSewa,
      foto_unit,
      deskripsi
    ]);

    // Get inserted data
    const [insertedRows] = await pool.query(
      'SELECT * FROM unit_sewa WHERE id_unit_sewa = ?',
      [insertResult.insertId]
    );

    res.status(201).json(insertedRows[0]);
  } catch (error) {
    console.error('Error creating unit sewa:', error);
    res.status(500).json({
      error: 'Internal server error',
      details: error.message
    });
  }
};

// Update unit sewa
const updateUnitSewa = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      nomor_kamar,
      nama_unit,
      lantai,
      tipe_kamar,
      luas_kamar,
      harga_sewa,
      fasilitas,
      status_unit,
      status_sewa,
      foto_unit,
      deskripsi
    } = req.body;

    const finalStatusSewa = status_sewa || status_unit || 'belum_disewa';
    
    // Parse harga_sewa to number to avoid extra zeros
    const hargaSewaValue = harga_sewa ? parseFloat(harga_sewa) : null;

    const [updateResult] = await pool.query(`
      UPDATE unit_sewa 
      SET nomor_kamar = ?,
          nama_unit = ?,
          lantai = ?,
          tipe_kamar = ?,
          luas_kamar = ?, 
          harga_sewa = ?,
          fasilitas = ?,
          status_sewa = ?,
          foto_unit = ?,
          deskripsi = ?
      WHERE id_unit_sewa = ?
    `, [
      nomor_kamar,
      nama_unit,
      lantai,
      tipe_kamar,
      luas_kamar,
      hargaSewaValue,
      fasilitas,
      finalStatusSewa,
      foto_unit,
      deskripsi,
      id
    ]);

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ error: 'Unit sewa not found' });
    }
    
    // Get updated data
    const [updatedRows] = await pool.query(
      'SELECT * FROM unit_sewa WHERE id_unit_sewa = ?',
      [id]
    );
    
    res.json(updatedRows[0]);
  } catch (error) {
    console.error('Error updating unit sewa:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Assign penyewa to unit
const assignPenyewa = async (req, res) => {
  try {
    const { id } = req.params; // id unit_sewa
    const {
      id_pengguna,
      tanggal_mulai_sewa,
      tanggal_selesai_sewa,
      deposit
    } = req.body;

    if (!id_pengguna || !tanggal_mulai_sewa || !tanggal_selesai_sewa) {
      return res.status(400).json({
        error: 'id_pengguna, tanggal_mulai_sewa, dan tanggal_selesai_sewa wajib diisi'
      });
    }

    // Convert deposit to number if provided
    const depositValue = deposit !== undefined && deposit !== null ? parseFloat(deposit) : null;

    // Update unit sewa dengan penyewa baru
    // harga_sewa tidak diupdate karena sudah diset saat membuat kamar (harga_sewa_harian, harga_sewa_mingguan, dll)
    const [updateResult] = await pool.query(`
      UPDATE unit_sewa
      SET id_pengguna = ?,
          tanggal_mulai_sewa = ?,
          tanggal_selesai_sewa = ?,
          deposit = COALESCE(?, deposit, 0),
          status_sewa = 'aktif'
      WHERE id_unit_sewa = ?
    `, [id_pengguna, tanggal_mulai_sewa, tanggal_selesai_sewa, depositValue, id]);

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ error: 'Unit sewa not found' });
    }

    // Get updated data
    const [updatedRows] = await pool.query(
      'SELECT * FROM unit_sewa WHERE id_unit_sewa = ?',
      [id]
    );

    res.json({
      message: 'Penyewa berhasil di-assign ke unit',
      data: updatedRows[0]
    });
  } catch (error) {
    console.error('Error assigning penyewa:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Remove penyewa from unit (unassign)
const removePenyewa = async (req, res) => {
  try {
    const { id } = req.params; // id unit_sewa

    // Update unit sewa untuk mengosongkan penyewa
    const [updateResult] = await pool.query(`
      UPDATE unit_sewa
      SET id_pengguna = NULL,
          tanggal_mulai_sewa = NULL,
          tanggal_selesai_sewa = NULL,
          status_sewa = 'belum_disewa'
      WHERE id_unit_sewa = ?
    `, [id]);

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ error: 'Unit sewa not found' });
    }

    // Get updated data
    const [updatedRows] = await pool.query(
      'SELECT * FROM unit_sewa WHERE id_unit_sewa = ?',
      [id]
    );

    res.json({
      message: 'Penyewa berhasil dihapus dari unit',
      data: updatedRows[0]
    });
  } catch (error) {
    console.error('Error removing penyewa:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Delete unit sewa (kamar)
const deleteUnitSewa = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const { id } = req.params; // id unit_sewa

    // Get unit info untuk update status unit_properti
    const [sewaInfo] = await connection.query(
      'SELECT id_unit FROM unit_sewa WHERE id_unit_sewa = ?',
      [id]
    );

    if (sewaInfo.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Unit sewa not found' });
    }

    // Delete unit sewa
    await connection.query(
      'DELETE FROM unit_sewa WHERE id_unit_sewa = ?',
      [id]
    );

    // Update status unit_properti menjadi tidak terisi
    if (sewaInfo[0].id_unit) {
      await connection.query(
        'UPDATE unit_properti SET status_isi = 0 WHERE id_unit = ?',
        [sewaInfo[0].id_unit]
      );
    }

    await connection.commit();
    res.json({
      message: 'Kamar berhasil dihapus',
      data: { id_unit_sewa: id }
    });
  } catch (error) {
    await connection.rollback();
    console.error('Error deleting unit sewa:', error);
    res.status(500).json({ error: 'Internal server error' });
  } finally {
    connection.release();
  }
};


// CREATE KAMAR KOS (Simplified - Langsung dari pendaftaran_kos)
const createKamarKos = async (req, res) => {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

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

    // Validasi
    if (!id_pendaftaran || !nama_unit) {
      return res.status(400).json({ error: 'id_pendaftaran dan nama_unit wajib diisi' });
    }

    // Cek kos exists
    const [kosCheck] = await connection.query(
      'SELECT * FROM pendaftaran_kos WHERE id_pendaftaran = ?',
      [id_pendaftaran]
    );

    if (kosCheck.length === 0) {
      return res.status(404).json({ error: 'Kos tidak ditemukan' });
    }

    const kos = kosCheck[0];

    // 1. Cek atau buat properti untuk kos ini
    const [propertiResult] = await connection.query(
      'SELECT id_properti FROM properti WHERE nama_properti LIKE ? AND id_pemilik = ?',
      [`%${kos.nama_kos}%`, kos.id_pemilik]
    );

    let propertiId;
    if (propertiResult.length === 0) {
      // Buat properti baru
      const [newProperti] = await connection.query(
        `INSERT INTO properti (nama_properti, alamat, lokasi_properti, id_pemilik, deskripsi) 
         VALUES (?, ?, ?, ?, ?)`,
        [
          kos.nama_kos,
          kos.alamat_lengkap,
          `${kos.kota}, ${kos.provinsi}`,
          kos.id_pemilik,
          kos.catatan || `Properti ${kos.nama_kos}`
        ]
      );
      propertiId = newProperti.insertId;
    } else {
      propertiId = propertiResult[0].id_properti;
    }

    // Parse harga sewa - gunakan harga_sewa_harian/mingguan/bulanan/tahunan jika tersedia
    const hargaSewaHarianValue = harga_sewa_harian ? parseInt(String(harga_sewa_harian).replace(/[^\d]/g, '')) : null;
    const hargaSewaMingguanValue = harga_sewa_mingguan ? parseInt(String(harga_sewa_mingguan).replace(/[^\d]/g, '')) : null;
    const hargaSewaBulananValue = harga_sewa_bulanan ? parseInt(String(harga_sewa_bulanan).replace(/[^\d]/g, '')) : null;
    const hargaSewaTahunanValue = harga_sewa_tahunan ? parseInt(String(harga_sewa_tahunan).replace(/[^\d]/g, '')) : null;
    // Fallback ke harga_sewa jika 4 harga sewa tidak ada (untuk backward compatibility)
    const hargaSewaValue = harga_sewa ? parseFloat(String(harga_sewa).replace(/[^\d]/g, '')) : (hargaSewaBulananValue || 0);

    // 2. Buat unit_properti (menggunakan kolom yang benar sesuai struktur tabel)
    // Menggunakan nomor_kamar dari request body jika ada, jika tidak ambil dari nama_unit
    const nomorKamar = nomor_kamar || nama_unit.match(/\d+/)?.[0] || null;
    const [unitPropertiResult] = await connection.query(
      `INSERT INTO unit_properti 
       (id_properti, nomor_kamar, nama_unit, lantai, status_isi, status_buka, kapasitas_orang, harga_sewa, harga_sewa_harian, harga_sewa_mingguan, harga_sewa_bulanan, harga_sewa_tahunan, fasilitas_khusus) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        propertiId,
        nomorKamar,
        nama_unit,
        lantai || 1,
        0, // belum terisi (0 = false)
        1, // buka untuk sewa (1 = true)
        kapasitas_orang || 1,
        hargaSewaValue,
        hargaSewaHarianValue,
        hargaSewaMingguanValue,
        hargaSewaBulananValue,
        hargaSewaTahunanValue,
        fasilitas_khusus || null // menggunakan fasilitas_khusus dari request body
      ]
    );

    const unitId = unitPropertiResult.insertId;

    // 3. Buat unit_sewa (tanpa penyewa dulu)
    const [unitSewaResult] = await connection.query(
      `INSERT INTO unit_sewa 
       (id_unit, id_pengguna, tanggal_mulai_sewa, tanggal_selesai_sewa, harga_sewa, status_sewa, durasi, id_pendaftaran) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        unitId,
        null, // belum ada penyewa
        null,
        null,
        hargaSewaValue,
        'belum_disewa',
        'bulanan',
        id_pendaftaran
      ]
    );
    await connection.commit();

    // Get inserted data
    const [insertedRows] = await pool.query(
      'SELECT * FROM unit_sewa WHERE id_unit_sewa = ?',
      [unitSewaResult.insertId]
    );

    res.status(201).json({
      message: 'Kamar berhasil dibuat',
      data: insertedRows[0]
    });

  } catch (error) {
    await connection.rollback();
    console.error('Error creating kamar kos:', error);
    res.status(500).json({
      error: 'Internal server error',
      details: error.message
    });
  } finally {
    connection.release();
  }
};

module.exports = {
  getAllUnitSewa,
  getUnitSewaByOwner,
  getUnitSewaByKos,
  getUnitSewaById,
  getUnitSewaByStatus,
  createUnitSewa,
  updateUnitSewa,
  assignPenyewa,
  removePenyewa,
  deleteUnitSewa,
  createKamarKos
};

