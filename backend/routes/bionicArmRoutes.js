const express = require('express');
const router = express.Router();
const { getBionicArmDashboard } = require('../controllers/bionicArmController');

router.get('/dashboard', getBionicArmDashboard);

module.exports = router;
