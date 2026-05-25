// models/unitSewaModel.js
const db = require('./config/database');

const UnitSewa = {
  // Get all unit sewa
  findAll: async (filters = {}) => {
    try {
      let query = `
        SELECT us.*,
               up.nama_unit,
               up.lantai,
               p.nama_properti,
               p.alamat,
               pg.nama_pengguna,
               pg.email,
               pg.nomor_telepon
        FROM unit_sewa us
        JOIN unit_properti up ON us.id_unit = up.id_unit
        JOIN properti p ON up.id_properti = p.id_properti
        JOIN pengguna pg ON us.id_pengguna = pg.id_pengguna
      `;
      const values = [];
      const conditions = [];

      if (filters.id_pengguna) {
        conditions.push(`us.id_pengguna = $${values.length + 1}`);
        values.push(filters.id_pengguna);
      }

      if (filters.status_sewa) {
        conditions.push(`us.status_sewa = $${values.length + 1}`);
        values.push(filters.status_sewa);
      }

      if (filters.id_properti) {
        conditions.push(`up.id_properti = $${values.length + 1}`);
        values.push(filters.id_properti);
      }

      if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
      }

      query += ' ORDER BY us.tanggal_dibuat DESC';

      const result = await db.query(query, values);
      return result.rows;
    } catch (error) {
      throw error;
    }
  },

  // Get unit sewa by ID
  findById: async (id) => {
    try {
      const result = await db.query(
        `SELECT us.*,
                up.nama_unit,
                up.lantai,
                up.kapasitas_orang,
                p.nama_properti,
                p.alamat,
                p.lokasi_properti,
                pg.nama_pengguna,
                pg.email,
                pg.nomor_telepon
         FROM unit_sewa us
         JOIN unit_properti up ON us.id_unit = up.id_unit
         JOIN properti p ON up.id_properti = p.id_properti
         JOIN pengguna pg ON us.id_pengguna = pg.id_pengguna
         WHERE us.id_unit_sewa = $1`,
        [id]
      );
      return result.rows[0];
    } catch (error) {
      throw error;
    }
  },

  // Create unit sewa
  create: async (data) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const { id_unit, id_pengguna, tanggal_mulai_sewa, tanggal_selesai_sewa, harga_sewa, durasi } = data;

      // Cek apakah unit tersedia
      const unitCheck = await client.query(
        'SELECT status_isi, status_buka FROM unit_properti WHERE id_unit = $1',
        [id_unit]
      );

      if (!unitCheck.rows[0]) {
        throw new Error('Unit tidak ditemukan');
      }

      if (unitCheck.rows[0].status_isi) {
        throw new Error('Unit sudah terisi');
      }

      if (!unitCheck.rows[0].status_buka) {
        throw new Error('Unit tidak tersedia untuk disewa');
      }

      // Cek overlap tanggal sewa
      const overlapCheck = await client.query(
        `SELECT * FROM unit_sewa 
         WHERE id_unit = $1 
         AND status_sewa = 'aktif'
         AND (
           (tanggal_mulai_sewa <= $2 AND tanggal_selesai_sewa >= $2)
           OR (tanggal_mulai_sewa <= $3 AND tanggal_selesai_sewa >= $3)
           OR (tanggal_mulai_sewa >= $2 AND tanggal_selesai_sewa <= $3)
         )`,
        [id_unit, tanggal_mulai_sewa, tanggal_selesai_sewa]
      );

      if (overlapCheck.rows.length > 0) {
        throw new Error('Unit sudah disewa pada periode tersebut');
      }

      // Insert unit sewa
      const result = await client.query(
        `INSERT INTO unit_sewa (id_unit, id_pengguna, tanggal_mulai_sewa, tanggal_selesai_sewa, harga_sewa, durasi)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [id_unit, id_pengguna, tanggal_mulai_sewa, tanggal_selesai_sewa, harga_sewa, durasi]
      );

      // Update status unit
      await client.query(
        'UPDATE unit_properti SET status_isi = true WHERE id_unit = $1',
        [id_unit]
      );

      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // Update status sewa
  updateStatus: async (id, status_sewa) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      const result = await client.query(
        `UPDATE unit_sewa 
         SET status_sewa = $1
         WHERE id_unit_sewa = $2
         RETURNING *`,
        [status_sewa, id]
      );

      if (result.rows.length === 0) {
        throw new Error('Unit sewa tidak ditemukan');
      }

      // Jika status selesai atau dibatalkan, update status unit
      if (status_sewa === 'selesai' || status_sewa === 'dibatalkan') {
        await client.query(
          'UPDATE unit_properti SET status_isi = false WHERE id_unit = $1',
          [result.rows[0].id_unit]
        );
      }

      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // Delete unit sewa
  delete: async (id) => {
    const client = await db.connect();
    try {
      await client.query('BEGIN');

      // Get unit info
      const sewaInfo = await client.query(
        'SELECT id_unit FROM unit_sewa WHERE id_unit_sewa = $1',
        [id]
      );

      if (sewaInfo.rows.length === 0) {
        throw new Error('Unit sewa tidak ditemukan');
      }

      // Delete sewa
      await client.query(
        'DELETE FROM unit_sewa WHERE id_unit_sewa = $1',
        [id]
      );

      // Update status unit
      await client.query(
        'UPDATE unit_properti SET status_isi = false WHERE id_unit = $1',
        [sewaInfo.rows[0].id_unit]
      );

      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // Get sewa by user
  findByUser: async (id_pengguna) => {
    try {
      const result = await db.query(
        `SELECT us.*,
                up.nama_unit,
                up.lantai,
                p.nama_properti,
                p.alamat,
                p.lokasi_properti
         FROM unit_sewa us
         JOIN unit_properti up ON us.id_unit = up.id_unit
         JOIN properti p ON up.id_properti = p.id_properti
         WHERE us.id_pengguna = $1
         ORDER BY us.tanggal_dibuat DESC`,
        [id_pengguna]
      );
      return result.rows;
    } catch (error) {
      throw error;
    }
  }
};

module.exports = UnitSewa;