const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctorController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/profile', protect, doctorController.getMyProfile);
router.get('/appointments/today', protect, doctorController.getTodayAppointments);
router.get('/queue/live', protect, doctorController.getDoctorQueue);
router.post('/queue/call-next', protect, doctorController.callNextPatient);
router.post('/queue/complete', protect, doctorController.markPatientCompleted);
router.post('/queue/skip', protect, doctorController.markPatientSkipped);
router.put('/status', protect, doctorController.updateDoctorStatus);

module.exports = router;
