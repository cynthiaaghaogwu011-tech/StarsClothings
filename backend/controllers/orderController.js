const crypto = require("crypto");
const Order = require("../models/order");
const Product = require("../models/product.js");
const { getDeliveryFee } = require("../config/deliveryFees");

// Random, so two customers ordering at the same moment can't get the same number
const generateOrderNumber = () =>
  "SC-" + crypto.randomBytes(3).toString("hex").toUpperCase();

const createOrder = async (req, res) => {
  try {
    const { fullName, email, phone, address, items, location, deliveryNote } =
      req.body;

    const isText = (v) => typeof v === "string";
    if (![fullName, email, phone, address].every(isText)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid customer details" });
    }
    const name = fullName.trim();
    const mail = email.trim();
    const tel = phone.trim().replace(/[\s-()]/g, "");
    const addr = address.trim();

    if (!name || !mail || !tel || !addr) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Please fill in all customer details",
        });
    }
    if (name.length < 3 || name.length > 100) {
      return res
        .status(400)
        .json({ success: false, message: "Please enter a valid full name" });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) || mail.length > 100) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Please enter a valid email address",
        });
    }
    if (!/^\+?\d{7,15}$/.test(tel)) {
      return res
        .status(400)
        .json({
          success: false,
          message:
            "Please enter a valid phone number (you can include your country code, e.g. +234...)",
        });
    }
    if (addr.length < 10 || addr.length > 300) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Please enter a valid delivery address",
        });
    }
    let note = "";
    if (
      deliveryNote !== undefined &&
      deliveryNote !== null &&
      deliveryNote !== ""
    ) {
      if (typeof deliveryNote !== "string") {
        return res
          .status(400)
          .json({ success: false, message: "Invalid delivery note" });
      }
      note = deliveryNote.trim();
      if (note.length > 300) {
        return res
          .status(400)
          .json({
            success: false,
            message: "Delivery note is too long (maximum 300 characters)",
          });
      }
    }
    const deliveryFee = getDeliveryFee(location);
    if (deliveryFee === null) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Please choose a valid delivery location",
        });
    }
    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      return res
        .status(400)
        .json({ success: false, message: "Your cart is empty" });
    }
    const orderItems = [];
    let subtotal = 0;

    for (const item of items) {
      if (!item || typeof item !== "object") {
        return res
          .status(400)
          .json({ success: false, message: "Invalid cart item" });
      }
      const quantity = Number(item.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid quantity" });
      }

      // Everything except the id, size, color and quantity comes from the database
      const product = await Product.findById(item.productId);
      if (!product || !product.isAvailable) {
        return res
          .status(400)
          .json({
            success: false,
            message: "A product in your cart is no longer available",
          });
      }
      if (!item.size || !product.sizes.includes(item.size)) {
        return res
          .status(400)
          .json({
            success: false,
            message: `Please choose a valid size for ${product.name}`,
          });
      }
      if (
        item.color !== undefined &&
        item.color !== null &&
        item.color !== ""
      ) {
        const colors = (product.colors || []).map((c) => String(c).trim());
        if (typeof item.color !== "string" || !colors.includes(item.color)) {
          return res
            .status(400)
            .json({
              success: false,
              message: `Invalid color for ${product.name}`,
            });
        }
      }

      orderItems.push({
        productId: product._id,
        name: product.name,
        price: product.price,
        image: product.images[0],
        size: item.size,
        color: item.color,
        quantity,
      });
      subtotal += product.price * quantity;
    }

    const order = await Order.create({
      fullName: name,
      email: mail,
      phone: tel,
      address: addr,
      deliveryNote: note,
      items: orderItems,
      subtotal,
      deliveryFee,
      location,
      totalAmount: subtotal + deliveryFee,
      orderNumber: generateOrderNumber(),
    });

    res.status(201).json({ success: true, data: order });
  } catch (error) {
    if (error.name === "CastError" || error.name === "ValidationError") {
      return res
        .status(400)
        .json({
          success: false,
          message: "Invalid or missing information provided",
        });
    }
    console.error("CREATE ORDER ERROR:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// GET /api/orders?page=1&limit=20&paymentStatus=paid (admin only)
const getOrders = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      100,
    );
    const filter = {};
    if (["paid", "unpaid", "failed"].includes(req.query.paymentStatus)) {
      filter.paymentStatus = req.query.paymentStatus;
    }
    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Order.countDocuments(filter),
    ]);
    res.status(200).json({
      success: true,
      data: orders,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// GET /api/orders/stats (admin only)
const getOrderStats = async (req, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [pendingCount, completedToday, revenueResult] = await Promise.all([
      Order.countDocuments({ paymentStatus: "paid", status: "pending" }),
      Order.countDocuments({
        status: "delivered",
        updatedAt: { $gte: startOfToday },
      }),
      Order.aggregate([
        { $match: { paymentStatus: "paid", paidAt: { $gte: sevenDaysAgo } } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } },
      ]),
    ]);

    res.status(200).json({
      success: true,
      data: {
        pendingCount,
        completedToday,
        revenueLast7Days: revenueResult.length ? revenueResult[0].total : 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// GET /api/orders/:id (admin only)
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }
    res.status(200).json({ success: true, data: order });
  } catch (error) {
    if (error.name === "CastError") {
      return res
        .status(400)
        .json({
          success: false,
          message: "Invalid or missing information provided",
        });
    }
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// PUT /api/orders/:id (admin only - update status)
const updateOrderStatus = async (req, res) => {
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true, runValidators: true },
    );
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }
    res.status(200).json({ success: true, data: order });
  } catch (error) {
    if (error.name === "CastError" || error.name === "ValidationError") {
      return res
        .status(400)
        .json({
          success: false,
          message: "Invalid or missing information provided",
        });
    }
    res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = {
  createOrder,
  getOrders,
  getOrderStats,
  getOrderById,
  updateOrderStatus,
};
