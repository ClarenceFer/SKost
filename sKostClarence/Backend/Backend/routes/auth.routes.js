// routes/auth.routes.js
const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

router.post("/firebase-login", authController.firebaseLogin);
router.put("/lengkapi-profil", authenticateToken, authController.lengkapiProfil);

// POST /api/auth/login
router.post('/login', authController.login);

// POST /api/auth/register
router.post('/register', authController.register);

// GET /api/auth/me (Protected)
router.get('/me', authenticateToken, authController.getMe);

// 🔥 Magic Login: verifikasi link login
router.get('/login/verify', authController.verifyLoginLink);

module.exports = router;
