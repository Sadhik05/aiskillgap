const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employeeController');
const { verifyToken } = require('../middleware/auth');
const upload = require('../middleware/upload');

// All employee routes require authentication
router.use(verifyToken);

router.get('/profile', employeeController.getProfile);
router.post('/face', upload.array('faces', 5), employeeController.setupFace);

module.exports = router;
