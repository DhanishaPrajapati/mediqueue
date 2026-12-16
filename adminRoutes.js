const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/stats', protect, adminController.getHospitalStats);
router.get('/queues', protect, adminController.getAllQueues);
router.post('/queues/add-patient', protect, adminController.addPatientToQueue);
router.post('/queues/remove-patient', protect, adminController.removePatientFromQueue);
router.put('/queues/wait-time-config', protect, adminController.updateEstimatedWaitTime);

module.exports = router;
