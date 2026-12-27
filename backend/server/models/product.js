const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  name: String,
  price: Number,
  quantity: {
    type: Number,
    default: 0
  },
  images: [String],

  // 🔥 ADD THIS
  videos: [String],

  quote: String

}, { timestamps: true });

module.exports =
  mongoose.models.Product ||
  mongoose.model("Product", productSchema);