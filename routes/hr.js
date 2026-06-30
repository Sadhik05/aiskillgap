const express = require('express');
const router = express.Router();
const hrController = require('../controllers/hrController');
const { verifyToken, isHR } = require('../middleware/auth');
const upload = require('../middleware/upload');
const multer = require('multer');
const uploadMemory = multer({ storage: multer.memoryStorage() });

router.use(verifyToken, isHR);

// Employee endpoints
router.get('/employees/template', hrController.downloadExcelTemplate);
router.post('/employees/bulk', uploadMemory.single('file'), hrController.bulkUploadEmployees);
router.post('/employees', upload.array('faces', 5), hrController.registerEmployee);
router.get('/employees', hrController.getEmployees);
router.delete('/employees/:id', hrController.deleteEmployee);

// Attendance endpoints
router.get('/attendance', hrController.getAttendance);
router.get('/attendance/export', hrController.exportAttendance);

module.exports = router;
