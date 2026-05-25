const express = require('express');
const router = express.Router();
const tenagaKosController = require('../controllers/tenagaKos.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

router.get('/kos/:id_pendaftaran', authenticateToken, tenagaKosController.getTenagaByKos);
router.post('/', authenticateToken, tenagaKosController.addTenagaKos);
router.delete('/:id', authenticateToken, tenagaKosController.deleteTenagaKos);
router.get('/my-status', authenticateToken, tenagaKosController.getMyStatus);
// Debug endpoint - remove in production
router.get('/debug/my-assignments', authenticateToken, tenagaKosController.debugMyAssignments);

module.exports = router;


