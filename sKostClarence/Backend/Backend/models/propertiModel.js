// models/propertiModel.js
const db = require('./config/database');

const Properti = {
  // Get all properti
  findAll: async (filters = {}) => {
    try {
      let query = `
        SELECT p.*, 
               COUNT(DISTINCT up.id_unit) as total_unit,
               COUNT(DISTINCT CASE WHEN up.status_isi = true THEN up.id_unit END) as unit_terisi
        FROM properti p
        LEFT JOIN unit_properti up ON p.id_properti = up.id_properti
      `;
      const values = [];
      const conditions = [];

      if (filters.nama_properti) {
        conditions.push(`p.nama_properti ILIKE $${values.length + 1}`);
        values.push(`%${filters.nama_properti}%`);
      }

      if (filters.lokasi_properti) {
        conditions.push(`p.lokasi_properti ILIKE $${values.length + 1}`);
        values.push(`%${filters.lokasi_properti}%`);
      }

      if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
      }

      query += ' GROUP BY p.id_properti ORDER BY p.tanggal_dibuat DESC';

      const result = await db.query(query, values);
      return result.rows;
    } catch (error) {
      throw error;
    }
  },

  // Get properti by ID
  findById: async (id) => {
    try {
      const result = await db.query(
        `SELECT p.*, 
                COUNT(DISTINCT up.id_unit) as total_unit,
                COUNT(DISTINCT CASE WHEN up.status_isi = true THEN up.id_unit END) as unit_terisi
         FROM properti p
         LEFT JOIN unit_properti up ON p.id_properti = up.id_properti
         WHERE p.id_properti = $1
         GROUP BY p.id_properti`,
        [id]
      );
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  },

  // Create properti
  create: async (data) => {
    try {
      const { nama_properti, alamat, lokasi_properti, deskripsi } = data;
      const result = await db.query(
        `INSERT INTO properti (nama_properti, alamat, lokasi_properti, deskripsi)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [nama_properti, alamat, lokasi_properti, deskripsi]
      );
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  },

  // Update properti
  update: async (id, data) => {
    try {
      const { nama_properti, alamat, lokasi_properti, deskripsi } = data;
      const result = await db.query(
        `UPDATE properti 
         SET nama_properti = $1, alamat = $2, lokasi_properti = $3, deskripsi = $4
         WHERE id_properti = $5
         RETURNING *`,
        [nama_properti, alamat, lokasi_properti, deskripsi, id]
      );
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  },

  // Delete properti
  delete: async (id) => {
    try {
      const result = await db.query(
        'DELETE FROM properti WHERE id_properti = $1',
        [id]
      );
      return result.rowCount > 0;
    } catch (error) {
      throw error;
    }
  },

  // Get units by properti
  getUnits: async (id_properti) => {
    try {
      const result = await db.query(
        `SELECT up.*,
                us.id_pengguna,
                us.tanggal_mulai_sewa,
                us.tanggal_selesai_sewa,
                us.harga_sewa,
                us.status_sewa
         FROM unit_properti up
         LEFT JOIN unit_sewa us ON up.id_unit = us.id_unit AND us.status_sewa = 'aktif'
         WHERE up.id_properti = $1
         ORDER BY up.lantai, up.nama_unit`,
        [id_properti]
      );
      return result.rows;
    } catch (error) {
      throw error;
    }
  }
};

module.exports = Properti;