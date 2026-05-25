const express = require('express');
const router = express.Router();
const pelanggaranController = require('../controllers/pelanggaran.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

router.get('/', authenticateToken,pelanggaranController.getAllPelanggaran);
router.post('/',authenticateToken, pelanggaranController.createPelanggaran);
router.patch('/:id/status',authenticateToken, pelanggaranController.updatePelanggaranStatus);

module.exports = router;

