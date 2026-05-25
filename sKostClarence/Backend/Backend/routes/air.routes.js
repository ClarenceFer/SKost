// routes/air.routes.js
const express = require('express');
const router = express.Router();
const airController = require('../controllers/air.controller');

router.get('/', airController.getAllAir);
router.get('/properti/:id_properti', airController.getAirByProperti);
router.get('/unit-sewa/:id_unit_sewa', airController.getAirByUnitSewa);
router.post('/', airController.createAir);
router.put('/:id', airController.updateAir);
router.delete('/:id', airController.deleteAir);

module.exports = router;

