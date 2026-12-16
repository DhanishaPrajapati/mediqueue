const express = require('express');
const router = express.Router();
const queueController = require('../controllers/queueController');
const { protect } = require('../middleware/authMiddleware');

router.get('/doctor/:doctorId', queueController.getLiveQueueForDoctor);
router.post('/doctor/:doctorId/simulate-advance', queueController.simulateQueueAdvance);
router.get('/status/:appointmentId', protect, queueController.getMyQueueStatus);

module.exports = router;
