// controllers/room.controller.js
const pool = require('../config/database');

// Get all rooms for authenticated user (penyewa)
const getMyRooms = async (req, res) => {
  try {
    console.log('getMyRooms called, req.user:', req.user);

    // Check if user is authenticated
    if (!req.user || !req.user.id_pengguna) {
      console.error('User not authenticated or missing id_pengguna. req.user:', req.user);
      return res.status(401).json({ error: 'Unauthorized: User not authenticated' });
    }

    const userId = req.user.id_pengguna;
    console.log('Fetching rooms for user ID:', userId);

    const result = await pool.query(`
        SELECT 
          us.*, 
          u.nama_unit,
          u.kapasitas_orang,
          u.id_tipe_unit,
          u.lantai,
          p.nama_properti,
          p.alamat,
          pg.nama_pengguna AS nama_penyewa,
          pg.email AS email_penyewa
        FROM unit_sewa us
        LEFT JOIN unit_properti u ON us.id_unit = u.id_unit
        LEFT JOIN properti p ON u.id_properti = p.id_properti

        LEFT JOIN pengguna pg ON us.id_pengguna = pg.id_pengguna
        WHERE us.id_pengguna = $1
        ORDER BY COALESCE(us.tanggal_mulai_sewa, us.tanggal_dibuat, '1970-01-01') DESC
`, [userId]);


    console.log(`Found ${result.rows.length} rooms for user ${userId}`);
    res.json(result.rows || []);
  } catch (error) {
    console.error('Error fetching rooms:', error.message);
    console.error('Error code:', error.code);
    console.error('Error details:', error);
    console.error('Stack trace:', error.stack);
    res.status(500).json({
      error: 'Internal server error',
      details: error.message,
      code: error.code
    });
  }
};

// Get room by ID for authenticated user
const getMyRoomById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id_pengguna;
    const result = await pool.query(`
      SELECT us.*, p.nama_pengguna as nama_penyewa, p.email as email_penyewa,
        p.nomor_telepon as telepon_penyewa
      FROM unit_sewa us
      LEFT JOIN pengguna p ON us.id_pengguna = p.id_pengguna
      WHERE us.id_unit_sewa = $1 AND us.id_pengguna = $2
    `, [id, userId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Room not found' });
    }
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching room:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getMyRooms,
  getMyRoomById
};

