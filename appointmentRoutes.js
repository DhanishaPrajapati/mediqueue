const express = require('express');
const router = express.Router();
const appointmentController = require('../controllers/appointmentController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', protect, appointmentController.createAppointment);
router.get('/my', protect, appointmentController.getMyAppointments);
router.post('/batch-book', protect, appointmentController.bookMultipleAppointments);
router.get('/:id', protect, appointmentController.getAppointmentById);
router.put('/:id/reschedule', protect, appointmentController.rescheduleAppointment);
router.delete('/:id/cancel', protect, appointmentController.cancelAppointment);

module.exports = router;
