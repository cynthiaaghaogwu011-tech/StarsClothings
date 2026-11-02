const express = require('express');
const router = express.Router();
const {registerAdmin, loginAdmin} = require('../controllers/adminController.js');
const protectAdmin = require('../middleware/authMiddleware.js');
const { loginLimiter } = require('../middleware/rateLimiter.js');

router.post('/register', protectAdmin, registerAdmin);
router.post('/login', loginLimiter, loginAdmin);
module.exports = router;