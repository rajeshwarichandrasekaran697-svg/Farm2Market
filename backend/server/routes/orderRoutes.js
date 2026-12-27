const express = require("express");
const router = express.Router();

const Order = require("../models/Order");
const Product = require("../models/product");

/* ================= BUY ================= */
router.post("/buy", async (req, res) => {
  try {
    let { productId, quantity, paymentMethod, buyerPhone, buyerAddress } = req.body;

    quantity = quantity || 1;

    const product = await Product.findById(productId);

    if (!product)
      return res.status(404).json({ message: "Product not found" });

    if (product.quantity < quantity)
      return res.status(400).json({ message: "Out of stock" });

    // reduce stock
    product.quantity -= quantity;
    await product.save();

    // delivery date
    const deliveryDate = new Date();
    deliveryDate.setDate(deliveryDate.getDate() + 2);

    // ✅ FIXED delivery time
    const deliveryTime = "10:00 AM - 6:00 PM";

    const order = new Order({
      productName: product.name,
      price: product.price,
      quantity,
      status: "Order Placed",
      deliveryDate,
      deliveryTime,
      paymentMethod,
      buyerPhone: String(buyerPhone),
      buyerAddress: buyerAddress || "Chennai"
    });

    await order.save();

    // 🔔 notify admin
    req.io.emit("orderNotification");

    res.json({
      success: true,
      orderId: order._id,
      deliveryDate,
      deliveryTime
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Order failed" });
  }
});

/* ================= ALL ORDERS ================= */
router.get("/all", async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error fetching orders" });
  }
});

/* ================= SINGLE ORDER ================= */
router.get("/:id", async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: "Error fetching order" });
  }
});

/* ================= UPDATE STATUS ================= */
router.post("/status/:id", async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order)
      return res.status(404).json({ message: "Order not found" });

    if (order.status === "Order Placed") order.status = "Shipped";
    else if (order.status === "Shipped") order.status = "Out for Delivery";
    else order.status = "Delivered";

    await order.save();

    req.io.emit("orderStatusUpdated");

    res.json({ success: true });

  } catch (err) {
    res.status(500).json({ message: "Error updating status" });
  }
});

/* ================= LOCATION UPDATE ================= */
router.post("/location/:id", async (req, res) => {
  try {
    const { lat, lng } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order)
      return res.status(404).json({ message: "Order not found" });

    order.currentLocation = { lat, lng };
    await order.save();

    // 🔴 send live update
    req.io.emit("locationUpdate", {
      orderId: order._id,
      lat,
      lng
    });

    res.json({ success: true });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Location update failed" });
  }
});

module.exports = router;