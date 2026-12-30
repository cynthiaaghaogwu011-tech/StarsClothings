require('dns').setServers(['8.8.8.8', '1.1.1.1']);
require('dotenv').config();
const { Resend } = require("resend"); //Load resend tool from installed resend package.
const resend = new Resend(process.env.RESEND_API_KEY);
console.log("Resend API key loaded:", !!process.env.RESEND_API_KEY);
const express = require('express');
const cors = require('cors');
const allowedOrigins = [
  'http://localhost:5500',
  'http://127.0.0.1:5500',
  'https://glowing-cuchufli-4f0f97.netlify.app',
  'https://starsclothings.netlify.app',
  'https://starzclothings.com',
  'https://www.starzclothings.com'
];
const connectDB = require('./config/db');
const contactRoutes = require("./routes/contactRoutes");
const productRoutes = require('./routes/productRoutes');
const adminRoutes = require('./routes/adminRoutes.js');
const orderRoutes = require('./routes/orderRoutes');
const helmet = require("helmet"); //Helmet is a collection of middleware functions that help secure my Express application by settling various HTTP headers. 
const paymentRoutes = require("./routes/paymentRoutes");
const { orderLimiter, contactLimiter } = require("./middleware/rateLimiter.js");
const sitemapRoutes = require("./routes/sitemapRoutes");

const app = express();
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
})); 
// raw body for the webhook ONLY, before express.json()
app.use("/api/payments/webhook", express.raw({ type: "application/json" }));
app.use(express.json({ limit: "20kb"}));

// check this path matches my login route
app.post("/api/orders", orderLimiter);     
app.use("/api/payments/initialize", orderLimiter);
app.use("/api/payments/verify", orderLimiter);    
app.post("/api/contact", contactLimiter);

app.use("/api/payments", paymentRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/products', productRoutes);
app.use('/api/admin', adminRoutes);
app.use(["/api/orders", "/api/payments"], (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use("/", sitemapRoutes);
app.use('/api/orders', orderRoutes);
app.use((err, req, res, next) => {
    console.error("UNHANDLED ERROR:", err.message);
    const status = err.message === "Not allowed by CORS" ? 403 : 500;
    res.status(status).json({ success: false, message: "Request failed" });
});

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    await connectDB();
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
};
startServer();
