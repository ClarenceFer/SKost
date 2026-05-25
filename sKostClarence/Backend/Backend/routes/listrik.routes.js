// routes/listrik.routes.js
const express = require('express');
const router = express.Router();
const listrikController = require('../controllers/listrik.controller');

router.get('/', listrikController.getAllListrik);
router.get('/properti/:id_properti', listrikController.getListrikByProperti);
router.get('/unit-sewa/:id_unit_sewa', listrikController.getListrikByUnitSewa);
router.post('/', listrikController.createListrik);
router.put('/:id', listrikController.updateListrik);
router.delete('/:id', listrikController.deleteListrik);

module.exports = router;

