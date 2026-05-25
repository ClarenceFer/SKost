// DEPRECATED: File ini sudah tidak digunakan
// Semua endpoint stok-barang sudah dipindahkan ke OTP routes
// Gunakan endpoint berikut:
// - GET    /api/otp/stok-barang/kos/:id_pendaftaran
// - POST   /api/otp/stok-barang
// - PUT    /api/otp/stok-barang/:id
// - DELETE /api/otp/stok-barang/:id
//
// File ini dipertahankan untuk referensi atau bisa dihapus jika tidak diperlukan

const express = require('express');
const router = express.Router();
// const stokBarangController = require('../controllers/stokBarang.controller');
// const { authenticateToken } = require('../middleware/auth.middleware');

// router.get('/kos/:id_pendaftaran', authenticateToken, stokBarangController.getStokByKos);
// router.post('/', authenticateToken, stokBarangController.createStokBarang);
// router.put('/:id', authenticateToken, stokBarangController.updateStokBarang);
// router.delete('/:id', authenticateToken, stokBarangController.deleteStokBarang);

module.exports = router;


