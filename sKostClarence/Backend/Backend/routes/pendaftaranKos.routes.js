// routes/pendaftaranKos.routes.js
const express = require('express');
const router = express.Router();
const pendaftaranKosController = require('../controllers/pendaftaranKos.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

router.get('/my-kos', authenticateToken, pendaftaranKosController.getMyPendaftaranKos);
router.get('/', pendaftaranKosController.getAllPendaftaranKos);
router.get('/:id', pendaftaranKosController.getPendaftaranKosById);
router.post('/', authenticateToken, pendaftaranKosController.createPendaftaranKos);
// Endpoint untuk Supabase auth
router.post('/otp', pendaftaranKosController.createPendaftaranKosWithSupabase);
router.put('/:id/verifikasi', pendaftaranKosController.updateVerifikasi);

module.exports = router;

