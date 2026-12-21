const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const orderItemSchema = new Schema({
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true },
    image: { type: String },
    size: { type: String, required: true },
    color: { type: String },
    quantity: { type: Number, required: true, min: 1 }
}, { _id: false });

const orderSchema = new Schema({
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    items: { type: [orderItemSchema], required: true },
    totalAmount: { type: Number, required: true },
    subtotal: { type: Number },
    deliveryFee: { type: Number },
    location: { type: String },
    deliveryNote: { type: String, trim: true, maxlength: 300 },
    status: {
        type: String,
        enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'],
        default: 'pending'
    },
    paymentStatus: {
        type: String,
        enum: ['unpaid', 'paid', 'failed'],
        default: 'unpaid'
    },
    paymentReference: { type: String },
    paymentUrl: { type: String },
    paymentInitializedAt: { type: Date },
    paidAt: { type: Date },
    orderNumber: { type: String, required: true, unique: true }
}, { timestamps: true });

orderSchema.index({ createdAt: -1 });
module.exports = mongoose.model('Order', orderSchema);