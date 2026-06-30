const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

router.post('/login', authController.login);

router.get('/companies', authController.getPublicCompanies);
router.post('/employee/register', authController.employeeRegister);
router.post('/employee/login', authController.employeeLogin);

module.exports = router;
