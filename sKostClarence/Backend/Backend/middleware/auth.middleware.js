// middleware/auth.middleware.js
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'skost-secret-key';

// Middleware untuk verifikasi token JWT
const authenticateToken = (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      // Skip logging for health check and root path
      if (req.path !== '/' && req.path !== '/api/health' && !req.path.includes('favicon')) {
        console.error('No token provided for:', req.path);
      }
      return res.status(401).json({ error: 'Token tidak ditemukan' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
      if (err) {
        console.error('Token verification failed:', err.message);
        return res.status(403).json({ error: 'Token tidak valid' });
      }
      console.log('Token verified for user:', user.id_pengguna, 'role:', user.role);
      req.user = user;
      next();
    });
  } catch (error) {
    console.error('Error in authenticateToken middleware:', error);
    return res.status(500).json({ error: 'Internal server error in authentication' });
  }
};

// Middleware untuk memastikan user adalah admin
const requireAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    return res.status(403).json({ error: 'Akses ditolak. Hanya admin yang dapat mengakses.' });
  }
};

// Middleware untuk memastikan user adalah pemilik
const requirePemilik = (req, res, next) => {
  if (req.user && (req.user.role === 'pemilik' || req.user.role === 'admin')) {
    next();
  } else {
    return res.status(403).json({ error: 'Akses ditolak. Hanya pemilik yang dapat mengakses.' });
  }
};

module.exports = {
  authenticateToken,
  requireAdmin,
  requirePemilik
};

