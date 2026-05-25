// routes/admin.routes.js
const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { authenticateToken, requireAdmin } = require('../middleware/auth.middleware');

router.get('/unit-sewa', authenticateToken, requireAdmin, adminController.getAllUnitSewa);
router.post('/unit-sewa', authenticateToken, requireAdmin, adminController.createUnitSewa);
router.put('/unit-sewa/:id/status', authenticateToken, requireAdmin, adminController.updateUnitSewaStatus);

module.exports = router;

