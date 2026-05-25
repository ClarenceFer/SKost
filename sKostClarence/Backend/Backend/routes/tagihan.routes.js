// routes/tagihan.routes.js
const express = require('express');
const router = express.Router();
const tagihanController = require('../controllers/tagihan.controller');

router.get('/', tagihanController.getAllTagihan);
router.get('/:id', tagihanController.getTagihanById);
router.post('/', tagihanController.createTagihan);
router.patch('/:id/status', tagihanController.updateTagihanStatus);

module.exports = router;

