const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    // Link order to logged-in account
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      index: true,
    },

    productName: {
      type: String,
      required: true,
    },

    price: {
      type: Number,
      required: true,
    },

    buyerPhone: {
      type: String,
      required: true,
    },

    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
      index: true,
    },

    quantity: {
      type: Number,
      default: 1,
    },

    status: {
      type: String,
      default: "Order Placed",
    },

    deliveryDate: Date,

    deliveryTime: String,

    paymentMethod: String,

    buyerAddress: {
      type: String,
      default: "Chennai",
    },

    currentLocation: {
      lat: Number,
      lng: Number,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Order", orderSchema);
