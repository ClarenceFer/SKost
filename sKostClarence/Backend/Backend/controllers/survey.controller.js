const pool = require('../config/database');

// Get all surveys
exports.getSurveys = async (req, res) => {
  try {
    const { id_pendaftaran } = req.params;
    
    // MySQL menggunakan ? sebagai placeholder, bukan $1
    const [result] = await pool.query(`
      SELECT s.*
      FROM survey_buku_tamu s
      WHERE s.id_pendaftaran = ?
      ORDER BY s.waktu_kunjungan DESC
    `, [id_pendaftaran]);

    // MySQL mengembalikan array langsung, bukan result.rows
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Error getSurveys:', error);
    res.status(500).json({ error: error.message });
  }
};

// Create survey
exports.createSurvey = async (req, res) => {
  try {
    const { id_pendaftaran, nama_tamu, waktu_kunjungan, keterangan, follow_up } = req.body;
    
    // MySQL tidak mendukung RETURNING *, jadi kita perlu SELECT terpisah
    const [insertResult] = await pool.query(`
      INSERT INTO survey_buku_tamu (id_pendaftaran, nama_tamu, waktu_kunjungan, keterangan, follow_up)
      VALUES (?, ?, ?, ?, ?)
    `, [id_pendaftaran, nama_tamu, waktu_kunjungan, keterangan, follow_up || null]);

    // Ambil data yang baru saja di-insert
    const newId = insertResult.insertId;
    const [newSurvey] = await pool.query(
      `SELECT * FROM survey_buku_tamu WHERE id_survey = ?`,
      [newId]
    );

    res.json({ success: true, data: newSurvey[0] });
  } catch (error) {
    console.error('Error createSurvey:', error);
    res.status(500).json({ error: error.message });
  }
};

// Update survey
exports.updateSurvey = async (req, res) => {
  try {
    const { id_survey } = req.params;
    const { nama_tamu, waktu_kunjungan, keterangan, follow_up } = req.body;
    
    // MySQL tidak mendukung RETURNING *, jadi kita perlu SELECT terpisah
    const [updateResult] = await pool.query(`
      UPDATE survey_buku_tamu 
      SET nama_tamu = ?, waktu_kunjungan = ?, keterangan = ?, follow_up = ?
      WHERE id_survey = ?
    `, [nama_tamu, waktu_kunjungan, keterangan, follow_up || null, id_survey]);

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ error: 'Survey tidak ditemukan' });
    }

    // Ambil data yang baru saja di-update
    const [updatedSurvey] = await pool.query(
      `SELECT * FROM survey_buku_tamu WHERE id_survey = ?`,
      [id_survey]
    );

    res.json({ success: true, data: updatedSurvey[0] });
  } catch (error) {
    console.error('Error updateSurvey:', error);
    res.status(500).json({ error: error.message });
  }
};

// Delete survey
exports.deleteSurvey = async (req, res) => {
  try {
    // MySQL menggunakan ? sebagai placeholder, bukan $1
    const [result] = await pool.query(
      `DELETE FROM survey_buku_tamu WHERE id_survey = ?`,
      [req.params.id_survey]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Survey tidak ditemukan' });
    }

    res.json({ success: true, message: 'Deleted' });
  } catch (error) {
    console.error('Error deleteSurvey:', error);
    res.status(500).json({ error: error.message });
  }
};

// Update follow up only
exports.updateFollowUp = async (req, res) => {
  try {
    const { id_survey } = req.params;
    const { follow_up } = req.body;
    
    const [updateResult] = await pool.query(`
      UPDATE survey_buku_tamu 
      SET follow_up = ?
      WHERE id_survey = ?
    `, [follow_up || null, id_survey]);

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ error: 'Survey tidak ditemukan' });
    }

    // Ambil data yang baru saja di-update
    const [updatedSurvey] = await pool.query(
      `SELECT * FROM survey_buku_tamu WHERE id_survey = ?`,
      [id_survey]
    );

    res.json({ success: true, data: updatedSurvey[0] });
  } catch (error) {
    console.error('Error updateFollowUp:', error);
    res.status(500).json({ error: error.message });
  }
};