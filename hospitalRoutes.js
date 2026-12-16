const express = require('express');
const router = express.Router();
const hospitalController = require('../controllers/hospitalController');

router.get('/', hospitalController.getHospitals);
router.get('/departments', hospitalController.getDepartments);
router.get('/doctors/search', hospitalController.searchDoctors);
router.get('/doctors/:id', hospitalController.getDoctorById);

module.exports = router;
