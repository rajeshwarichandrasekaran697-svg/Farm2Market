const express = require("express");
const router = express.Router();
const Razorpay = require("razorpay");
const crypto = require("crypto");

const Order = require("../models/Order");
const Product = require("../models/product");

/* ================= RAZORPAY CONFIG ================= */

const RAZORPAY_KEY_ID = "rzp_test_xxxxx";
const RAZORPAY_SECRET = "xxxxxxxx";

const razorpay = new Razorpay({
  key_id: RAZORPAY_KEY_ID,
  key_secret: RAZORPAY_SECRET,
});

/* ================= CREATE ORDER ================= */

router.post("/create-order", async (req, res) => {
  try {

    const { productId, buyer } = req.body;

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.quantity <= 0) {
      return res.status(400).json({ message: "Out of stock" });
    }

    const order = new Order({
      productId,
      productName: product.name,
      buyer,
      amount: product.price,
      paymentStatus: "pending",
    });

    await order.save();

    const razorpayOrder = await razorpay.orders.create({
      amount: product.price * 100,
      currency: "INR",
      receipt: order._id.toString(),
    });

    res.json({
      success: true,
      orderId: order._id,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      key: RAZORPAY_KEY_ID,
      productName: product.name
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Order creation failed" });
  }
});

/* ================= VERIFY PAYMENT ================= */

router.post("/verify-payment", async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId,
    } = req.body;

    const body =
      razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac("sha256", RAZORPAY_SECRET)
      .update(body)
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({ success: false });
    }

    const order = await Order.findById(orderId);

    if (!order)
      return res.status(404).json({ message: "Order not found" });

    if (order.paymentStatus === "paid") {
      return res.json({ success: true });
    }

    /* ✅ PAYMENT SUCCESS */
    order.paymentStatus = "paid";
    order.deliveryStatus = "Paid";
    order.paymentId = razorpay_payment_id;

    await order.save();

    /* ✅ REDUCE STOCK */
    const product = await Product.findById(order.productId);

    if (product && product.quantity > 0) {
      product.quantity -= 1;
      await product.save();
    }

    /* ✅ WHATSAPP LOG */
    console.log(`
📲 WhatsApp Message Sent:
Order ${order._id}
Buyer: ${order.buyer}
Product: ${order.productName}
Amount: ₹${order.amount}
Status: Paid ✅
`);

    res.json({ success: true });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Verification failed" });
  }
});

module.exports = router;