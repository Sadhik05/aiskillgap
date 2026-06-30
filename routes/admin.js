const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { verifyToken, isSuperAdmin } = require('../middleware/auth');

router.use(verifyToken, isSuperAdmin);

// Companies
router.post('/companies', adminController.createCompany);
router.get('/companies', adminController.getCompanies);
router.put('/companies/:id/status', adminController.updateCompanyStatus);

// HRs
router.post('/hrs', adminController.createHR);
router.get('/hrs', adminController.getHRs);
router.put('/hrs/:id/status', adminController.updateHRStatus);

// Dashboard Stats
router.get('/stats', adminController.getStats);

module.exports = router;
