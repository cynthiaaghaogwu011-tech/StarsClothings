const rateLimit = require("express-rate-limit"); //Rate limiting is a technique used to control the amount of incoming requests to a server withnin a specific time frame.

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: { message: "Too many login attempts. Please try again after later." },
});

const orderLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,   // 15 minutes
    max: 20,                    // 20 order attempts per IP in that window
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many order attempts. Please try again later." }
});

module.exports = {
    loginLimiter,
    orderLimiter
};