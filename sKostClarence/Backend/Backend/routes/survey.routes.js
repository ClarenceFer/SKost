// routes/survey.routes.js
const express = require('express');
const router = express.Router();
// const { authenticateToken } = require('../middleware/auth.middleware'); // ❌ HAPUS INI
const surveyController = require('../controllers/survey.controller');

// Routing TANPA middleware (sama seperti route lain yang jalan)
router.get('/kos/:id_pendaftaran', surveyController.getSurveys);
router.post('/', surveyController.createSurvey);
router.put('/:id_survey', surveyController.updateSurvey);
router.patch('/:id_survey/follow-up', surveyController.updateFollowUp);
router.delete('/:id_survey', surveyController.deleteSurvey);

module.exports = router;