// routes/unitSewa.routes.js
const express = require('express');
const router = express.Router();
const unitSewaController = require('../controllers/unitSewa.controller');

router.get('/', unitSewaController.getAllUnitSewa);
router.get('/status/:status', unitSewaController.getUnitSewaByStatus);
router.get('/owner/:id_pemilik', unitSewaController.getUnitSewaByOwner);
router.get('/kos/:id_pendaftaran', unitSewaController.getUnitSewaByKos);
router.get('/:id', unitSewaController.getUnitSewaById);
router.post('/', unitSewaController.createUnitSewa);
router.put('/:id', unitSewaController.updateUnitSewa);
router.delete('/:id', unitSewaController.deleteUnitSewa);
router.patch('/:id/assign', unitSewaController.assignPenyewa);
router.patch('/:id/remove-penyewa', unitSewaController.removePenyewa);
router.post('/kamar-kos', unitSewaController.createKamarKos);

module.exports = router;
