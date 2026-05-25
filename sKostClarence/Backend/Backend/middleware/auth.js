const jwt = require('jsonwebtoken');
const config = require('../config/auth.config.js');
const db = require('../models');
const User = db.User;

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await Pengguna.findOne({ where: { email, password } });
    if (!user) return res.status(401).json({ message: "Email atau password salah" });

    // langsung kirim data user, tanpa token
    res.json({
      id_pengguna: user.id_pengguna,
      nama_pengguna: user.nama_pengguna,
      email: user.email,
      role: user.role,
      nomor_telepon: user.nomor_telepon,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

const isAdmin = async (req, res, next) => {
  try {
    const user = await User.findByPk(req.userId);
    if (user.role === 'ROLE_ADMIN') return next();
    return res.status(403).send({ message: 'Require Admin Role!' });
  } catch (err) {
    return res.status(500).send({ message: 'Unable to validate user role!' });
  }
};
// Endpoint: POST /api/auth/check-email
router.post('/auth/check-email', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ 
        message: 'Email harus diisi' 
      });
    }

    // Cek apakah email ada di database
    const result = await db.query(
      'SELECT id_pengguna, nama_pengguna, email, nomor_telepon, supabase_user_id FROM pengguna WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        message: 'Email tidak terdaftar di sistem' 
      });
    }

    // Email ditemukan, return data user (tanpa password)
    res.status(200).json({
      message: 'Email ditemukan',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Check email error:', error);
    res.status(500).json({ 
      message: 'Terjadi kesalahan server' 
    });
  }
});

// Endpoint: POST /api/signup
router.post('/signup', async (req, res) => {
  try {
    const { supabase_user_id, nama_pengguna, email, nomor_telepon } = req.body;

    // Validasi input
    if (!supabase_user_id || !nama_pengguna || !email) {
      return res.status(400).json({ 
        message: 'Data tidak lengkap' 
      });
    }

    // Cek apakah email sudah terdaftar
    const existing = await db.query(
      'SELECT * FROM pengguna WHERE email = $1',
      [email]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ 
        message: 'Email sudah terdaftar' 
      });
    }

    // Insert user baru
    const result = await db.query(
      `INSERT INTO pengguna (supabase_user_id, nama_pengguna, email, nomor_telepon, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id_pengguna, nama_pengguna, email, nomor_telepon`,
      [supabase_user_id, nama_pengguna, email, nomor_telepon]
    );

    res.status(201).json({
      message: 'Pendaftaran berhasil',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ 
      message: 'Gagal mendaftar' 
    });
  }
});
module.exports = { verifyToken, isAdmin };
