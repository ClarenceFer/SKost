const express = require('express');
const router = express.Router();
const unitPropertiController = require('../controllers/unitProperti.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

router.get('/milik', authenticateToken, unitPropertiController.getUnitsByPemilik);
router.post('/', authenticateToken, unitPropertiController.createUnitProperti);

module.exports = router;

