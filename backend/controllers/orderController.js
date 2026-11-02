const crypto = require('crypto');
const Order = require('../models/order');
const Product = require('../models/product');

// Random, so two customers ordering at the same moment can't get the same number
const generateOrderNumber = () =>
    "SC-" + crypto.randomBytes(3).toString("hex").toUpperCase();

const createOrder = async (req, res) => {
    try {
        const { fullName, email, phone, address, items } = req.body;

        if (!fullName || !email || !phone || !address) {
            return res.status(400).json({ success: false, message: "Please fill in all customer details" });
        }
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ success: false, message: "Your cart is empty" });
        }

        const orderItems = [];
        let totalAmount = 0;

        for (const item of items) {
            const quantity = Number(item.quantity);
            if (!Number.isInteger(quantity) || quantity < 1) {
                return res.status(400).json({ success: false, message: "Invalid quantity" });
            }

            // Everything except the id, size, color and quantity comes from the database
            const product = await Product.findById(item.productId);
            if (!product || !product.isAvailable) {
                return res.status(400).json({ success: false, message: "A product in your cart is no longer available" });
            }
            if (!item.size || !product.sizes.includes(item.size)) {
                return res.status(400).json({ success: false, message: `Please choose a valid size for ${product.name}` });
            }
            if (product.stock < quantity) {
                return res.status(400).json({ success: false, message: `Not enough stock for ${product.name}` });
            }

            orderItems.push({
                productId: product._id,
                name: product.name,
                price: product.price,
                image: product.images[0],
                size: item.size,
                color: item.color,
                quantity
            });
            totalAmount += product.price * quantity;
        }

        const order = await Order.create({
            fullName, email, phone, address,
            items: orderItems,
            totalAmount,
            orderNumber: generateOrderNumber()
        });

        res.status(201).json({ success: true, data: order });
    } catch (error) {
        if (error.name === "CastError" || error.name === "ValidationError") {
            return res.status(400).json({ success: false, message: "Invalid or missing information provided" });
        }
        console.error("CREATE ORDER ERROR:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};

// GET /api/orders (admin only)
const getOrders = async (req, res) => {
    try {
        const orders = await Order.find().sort({ createdAt: -1 });
        res.status(200).json({ success: true, data: orders });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// GET /api/orders/:id (admin only)
const getOrderById = async (req, res) => {
    try {
        const order = await Order.findById(req.params.id);
        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }
        res.status(200).json({ success: true, data: order });
    } catch (error) {
        if (error.name === 'CastError') {
            return res.status(400).json({ success: false, message: 'Invalid or missing information provided' });
        }
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// PUT /api/orders/:id (admin only - update status)
const updateOrderStatus = async (req, res) => {
    try {
        const order = await Order.findByIdAndUpdate(
            req.params.id,
            { status: req.body.status },
            { new: true, runValidators: true }
        );
        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }
        res.status(200).json({ success: true, data: order });
    } catch (error) {
        if (error.name === 'CastError' || error.name === 'ValidationError') {
            return res.status(400).json({ success: false, message: 'Invalid or missing information provided' });
        }
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

module.exports = {
    createOrder,
    getOrders,
    getOrderById, 
    updateOrderStatus 
};