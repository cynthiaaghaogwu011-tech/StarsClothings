const express = require('express');
const router = express.Router();
const { createOrder, getOrders, getOrderStats, getOrderById, updateOrderStatus } = require('../controllers/orderController');
const protectAdmin = require('../middleware/authMiddleware')
const { orderLimiter } = require('../middleware/rateLimiter.js');

router.post('/', orderLimiter, createOrder); // public - customer checkout
router.get('/', protectAdmin, getOrders);
router.get('/stats', protectAdmin, getOrderStats);
router.get('/:id', protectAdmin, getOrderById);
router.put('/:id', protectAdmin, updateOrderStatus);

module.exports = router;