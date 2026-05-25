// controllers/auth.controller.js
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');

const JWT_SECRET = process.env.JWT_SECRET || 'skost-secret-key';

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validasi input
    if (!email || !password) {
      return res.status(400).json({ error: 'Email dan password harus diisi' });
    }

    const [rows] = await pool.query(
      'SELECT * FROM pengguna WHERE email = ?',
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Email atau password salah' });
    }

    const user = rows[0];

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Email atau password salah' });
    }

    const token = jwt.sign(
      {
        id_pengguna: user.id_pengguna,
        email: user.email,
        role: user.role
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id_pengguna: user.id_pengguna,
        nama_pengguna: user.nama_pengguna,
        email: user.email,
        role: user.role,
        foto_profile: user.foto_profile
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const register = async (req, res) => {
  try {
    const { nama_pengguna, email, password, nomor_telepon, role = 'penyewa' } = req.body;

    // Validasi input
    if (!nama_pengguna || !email || !password) {
      return res.status(400).json({ error: 'Nama, email, dan password harus diisi' });
    }

    // Validasi format email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Format email tidak valid' });
    }

    // Validasi panjang password
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password minimal 6 karakter' });
    }

    const [exists] = await pool.query(
      'SELECT * FROM pengguna WHERE email = ?',
      [email]
    );

    if (exists.length > 0) {
      return res.status(400).json({ error: 'Email sudah terdaftar' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const insertQuery = `
      INSERT INTO pengguna (nama_pengguna, email, password, nomor_telepon, role)
      VALUES (?, ?, ?, ?, ?)
    `;

    const [result] = await pool.query(insertQuery, [
      nama_pengguna,
      email,
      hashedPassword,
      nomor_telepon,
      role
    ]);

    const token = jwt.sign(
      {
        id_pengguna: result.insertId,
        email,
        role
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      token,
      user: {
        id_pengguna: result.insertId,
        nama_pengguna,
        email,
        role
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getMe = async (req, res) => {
  try {
    const query = `
      SELECT id_pengguna, nama_pengguna, email, role, nomor_telepon, foto_profile, tanggal_daftar
      FROM pengguna 
      WHERE id_pengguna = ?
    `;

    const [rows] = await pool.query(query, [req.user.id_pengguna]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'User tidak ditemukan' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const firebaseLogin = async (req, res) => {
  try {
    const { firebase_uid, email } = req.body;

    // Validasi input
    if (!firebase_uid || !email) {
      return res.status(400).json({ error: 'Firebase UID dan email harus diisi' });
    }

    let [rows] = await pool.query(
      "SELECT * FROM pengguna WHERE firebase_uid = ?", 
      [firebase_uid]
    );

    if (rows.length === 0) {
      // Buat user baru dengan Firebase
      await pool.query(
        "INSERT INTO pengguna (firebase_uid, email, role) VALUES (?, ?, 'penyewa')", 
        [firebase_uid, email]
      );
      
      [rows] = await pool.query(
        "SELECT * FROM pengguna WHERE firebase_uid = ?", 
        [firebase_uid]
      );
    }

    const user = rows[0];
    const token = jwt.sign(
      { 
        id_pengguna: user.id_pengguna,
        email: user.email,
        role: user.role
      }, 
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id_pengguna: user.id_pengguna,
        nama_pengguna: user.nama_pengguna,
        email: user.email,
        role: user.role,
        nomor_telepon: user.nomor_telepon
      }
    });
  } catch (error) {
    console.error('Firebase login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const lengkapiProfil = async (req, res) => {
  try {
    const { nama_pengguna, nomor_telepon } = req.body;
    const id_pengguna = req.user.id_pengguna;

    // Validasi input
    if (!nama_pengguna || !nomor_telepon) {
      return res.status(400).json({ error: 'Nama dan nomor telepon harus diisi' });
    }

    await pool.query(
      "UPDATE pengguna SET nama_pengguna = ?, nomor_telepon = ? WHERE id_pengguna = ?", 
      [nama_pengguna, nomor_telepon, id_pengguna]
    );

    // Ambil data user yang sudah diupdate
    const [rows] = await pool.query(
      "SELECT id_pengguna, nama_pengguna, email, role, nomor_telepon, foto_profile FROM pengguna WHERE id_pengguna = ?",
      [id_pengguna]
    );

    res.json({ 
      message: "Profil berhasil diperbarui",
      user: rows[0]
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const verifyLoginLink = async (req, res) => {
  try {
    const { token } = req.query;
    
    if (!token) {
      return res.status(400).send("Token missing");
    }

    // Verifikasi token link
    const decoded = jwt.verify(token, JWT_SECRET);

    const [rows] = await pool.query(
      "SELECT * FROM pengguna WHERE email = ?",
      [decoded.email]
    );

    if (rows.length === 0) {
      return res.status(404).send("User not found");
    }

    const user = rows[0];

    // Buat JWT session
    const sessionToken = jwt.sign(
      { 
        id_pengguna: user.id_pengguna, 
        email: user.email,
        role: user.role
      },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    // Simpan session ke cookie
    res.cookie("authToken", sessionToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000 // 7 hari
    });

    // Redirect ke dashboard
    const redirectUrl = process.env.FRONTEND_URL || "https://clarencefe.smartkos.com";
    return res.redirect(`${redirectUrl}/dashboard`);

  } catch (err) {
    console.error('Verify login link error:', err);
    const redirectUrl = process.env.FRONTEND_URL || "https://clarencefe.smartkos.com";
    return res.redirect(`${redirectUrl}/login?error=invalid-or-expired`);
  }
};

module.exports = {
  login,
  register,
  getMe,
  firebaseLogin,
  lengkapiProfil,
  verifyLoginLink
};