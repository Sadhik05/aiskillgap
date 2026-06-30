const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendanceController');
const { verifyToken } = require('../middleware/auth');
const multer = require('multer');

const upload = multer(); // Memory storage for temporary attendance scan

router.post('/scan', verifyToken, upload.single('face'), attendanceController.markAttendance);

module.exports = router;
