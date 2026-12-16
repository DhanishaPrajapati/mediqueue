const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const upload = require('../middleware/uploadMiddleware');
const { protect } = require('../middleware/authMiddleware');

router.post('/upload', upload.single('reportFile'), reportController.uploadReport);
router.get('/samples', reportController.getSampleReports);
router.get('/my-reports', protect, reportController.getPatientReports);

module.exports = router;
