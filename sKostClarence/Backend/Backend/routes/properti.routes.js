const express = require('express');
const router = express.Router();
const propertiController = require('../controllers/properti.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

router.get('/milik', authenticateToken, propertiController.getPropertiByPemilik);

module.exports = router;

