const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  productName: {
    type: String,
    required: true
  },

  price: {
    type: Number,
    required: true
  },

  buyerPhone: {
    type: String,
    required: true
  },

  quantity: {
    type: Number,
    default: 1
  },

  status: {
    type: String,
    default: "Order Placed"
  },

  deliveryDate: Date,

  deliveryTime: String,

  paymentMethod: String,

  // ✅ IMPORTANT (for map + address display)
  buyerAddress: {
    type: String,
    default: "Chennai"
  },

  // ✅ for fake/live tracking
  currentLocation: {
    lat: Number,
    lng: Number
  }

}, { timestamps: true });

module.exports = mongoose.model("Order", orderSchema);