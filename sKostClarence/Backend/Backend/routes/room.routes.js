// routes/room.routes.js
const express = require('express');
const router = express.Router();
const roomController = require('../controllers/room.controller');
const { authenticateToken } = require('../middleware/auth.middleware');

router.get('/', authenticateToken, roomController.getMyRooms);
router.get('/:id', authenticateToken, roomController.getMyRoomById);

module.exports = router;

