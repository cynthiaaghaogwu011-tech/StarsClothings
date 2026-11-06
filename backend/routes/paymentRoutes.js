const express = require("express");
const { initializePayment, verifyPayment, paystackWebhook } = require("../controllers/paymentController");

const router = express.Router();

router.post("/initialize", initializePayment);
router.get("/verify/:reference", verifyPayment);
router.post("/webhook", paystackWebhook);

module.exports = router;