const crypto = require("crypto");
const Order = require("../models/order");
const Product = require("../models/product.js");

const PAYSTACK_BASE = "https://api.paystack.co";
const REUSE_MINUTES = 30;
const secretKey = () => process.env.PAYSTACK_SECRET_KEY;

// Reference looks like "SC-A1B2C3-ab12cd". The order number is the first two parts.
const orderNumberFromReference = (reference) =>
    String(reference).split("-").slice(0, 2).join("-");

const isValidReference = (ref) =>
    typeof ref === "string" && /^[A-Za-z0-9=.-]{5,100}$/.test(ref);

// Marks the order paid only if Paystack's data matches what we expect.
const confirmPayment = async (tx) => {
    if (!tx || tx.status !== "success") return null;

    const order = await Order.findOne({ orderNumber: orderNumberFromReference(tx.reference) });
    if (!order) return null;

    const expectedKobo = Math.round(order.totalAmount * 100);
    if (tx.amount !== expectedKobo || tx.currency !== "NGN") {
        console.error("PAYMENT AMOUNT MISMATCH:", order.orderNumber, tx.amount, expectedKobo);
        return null;
    }

    // Atomic update so the webhook and the verify route can't both do it
    const updated = await Order.findOneAndUpdate(
        { _id: order._id, paymentStatus: { $ne: "paid" } },
        { paymentStatus: "paid", paidAt: new Date(), paymentReference: tx.reference },
        { new: true }
    );
    if (updated) {
        for (const item of updated.items) {
            const r = await Product.updateOne(
                { _id: item.productId, stock: { $gte: item.quantity } },
                { $inc: { stock: -item.quantity } }
            );
            if (r.modifiedCount === 0) {
                console.error("STOCK PROBLEM after payment:", updated.orderNumber, item.name);
            }
        }
    }
    return updated || order; // already paid by the other route
};

// POST /api/payments/initialize   body: { orderNumber }
const initializePayment = async (req, res) => {
    try {
        const { orderNumber } = req.body;
        if (typeof orderNumber !== "string" || !orderNumber.trim()) {
            return res.status(400).json({ success: false, message: "Order number is required" });
        }

        const order = await Order.findOne({ orderNumber: orderNumber.trim() });
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }
        if (order.paymentStatus === "paid") {
            return res.status(400).json({ success: false, message: "This order is already paid" });
        }
        if (
            order.paymentStatus === "unpaid" &&
            order.paymentUrl &&
            order.paymentReference &&
            order.paymentInitializedAt &&
            Date.now() - order.paymentInitializedAt.getTime() < REUSE_MINUTES * 60 * 1000
        ) {
            return res.status(200).json({
            success: true,
            authorization_url: order.paymentUrl,
            reference: order.paymentReference
        });
    }
        // New reference for every attempt, so a retry after an abandoned payment works
        const reference = `${order.orderNumber}-${crypto.randomBytes(3).toString("hex")}`;

        const response = await fetch(`${PAYSTACK_BASE}/transaction/initialize`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${secretKey()}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: order.email,
                amount: Math.round(order.totalAmount * 100), // Paystack uses kobo
                currency: "NGN",
                reference,
                callback_url: `${process.env.FRONTEND_URL}/success.html`
            })
        });
        const result = await response.json();

        if (!response.ok || !result.status) {
            console.error("PAYSTACK INITIALIZE ERROR:", result);
            return res.status(502).json({ success: false, message: "Could not start payment. Please try again." });
        }

        await Order.updateOne(
            { _id: order._id, paymentStatus: { $ne: "paid" } },
            {
                paymentReference: reference,
                paymentStatus: "unpaid",
                paymentUrl: result.data.authorization_url,
                paymentInitializedAt: new Date()
            }
        );
        res.status(200).json({
            success: true,
            authorization_url: result.data.authorization_url,
            reference
        });
    } catch (error) {
        console.error("INITIALIZE PAYMENT ERROR:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};

// GET /api/payments/verify/:reference
const verifyPayment = async (req, res) => {
    try {
        const { reference } = req.params;
        if (!isValidReference(reference)) {
            return res.status(400).json({ success: false, message: "Invalid reference" });
        }

        const order = await Order.findOne({ orderNumber: orderNumberFromReference(reference) });
        if (!order) {
            return res.status(404).json({ success: false, message: "Order not found" });
        }
        if (order.paymentStatus === "paid") {
            return res.status(200).json({ success: true, paymentStatus: "paid", orderNumber: order.orderNumber });
        }

        const response = await fetch(
            `${PAYSTACK_BASE}/transaction/verify/${encodeURIComponent(reference)}`,
            { headers: { Authorization: `Bearer ${secretKey()}` } }
        );
        const result = await response.json();

        if (!response.ok || !result.status) {
            return res.status(200).json({ success: false, paymentStatus: order.paymentStatus, orderNumber: order.orderNumber });
        }

        const paidOrder = await confirmPayment(result.data);
        if (paidOrder) {
            return res.status(200).json({ success: true, paymentStatus: "paid", orderNumber: paidOrder.orderNumber });
        }

        if (result.data.status === "failed") {
            await Order.updateOne({ _id: order._id, paymentStatus: { $ne: "paid" } }, { paymentStatus: "failed" });
        }
        res.status(200).json({ success: false, paymentStatus: order.paymentStatus, orderNumber: order.orderNumber });
    } catch (error) {
        console.error("VERIFY PAYMENT ERROR:", error);
        res.status(500).json({ success: false, message: "Server error" });
    }
};

// POST /api/payments/webhook   (Paystack calls this, not your frontend)
const paystackWebhook = async (req, res) => {
    try {
        const signature = req.headers["x-paystack-signature"];
        if (!signature || !Buffer.isBuffer(req.body)) {
            return res.sendStatus(400);
        }

        const expected = crypto.createHmac("sha512", secretKey()).update(req.body).digest("hex");
        const a = Buffer.from(signature);
        const b = Buffer.from(expected);
        if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
            return res.sendStatus(401);
        }

        const event = JSON.parse(req.body.toString("utf8"));
        if (event.event === "charge.success") {
            await confirmPayment(event.data);
        }
        res.sendStatus(200);
    } catch (error) {
        console.error("WEBHOOK ERROR:", error);
        res.sendStatus(500); // Paystack will retry
    }
};

module.exports = { initializePayment, verifyPayment, paystackWebhook };