const express = require("express");
const router = express.Router();
const Razorpay = require("razorpay");
const crypto = require("crypto");
const mongoose = require("mongoose");

const Order = require("../models/Order");
const Product = require("../models/product");
const User = require("../models/User");
const auth = require("../middleware/auth");

const KEY_ID = process.env.RAZORPAY_KEY_ID;
const KEY_SECRET = process.env.RAZORPAY_SECRET;

const razorpay =
  KEY_ID && KEY_SECRET
    ? new Razorpay({
        key_id: KEY_ID,
        key_secret: KEY_SECRET,
      })
    : null;

// ================= CREATE PAYMENT ORDER =================

router.post("/create-order", auth, async (req, res) => {
  let reservedProduct = null;
  let reservedQuantity = 0;

  try {
    if (req.user.role !== "buyer") {
      return res.status(403).json({
        success: false,
        message: "Buyer access only",
      });
    }

    if (!razorpay) {
      return res.status(500).json({
        success: false,
        message: "Payment gateway configuration missing",
      });
    }

    const { productId } = req.body;
    const quantity = Number(req.body.quantity || 1);

    if (
      !mongoose.Types.ObjectId.isValid(productId) ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid product or quantity",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user || !user.phone) {
      return res.status(400).json({
        success: false,
        message: "Registered buyer phone number not found",
      });
    }

    // Reserve stock atomically
    const product = await Product.findOneAndUpdate(
      {
        _id: productId,
        quantity: { $gte: quantity },
      },
      {
        $inc: { quantity: -quantity },
      },
      { new: true },
    );

    if (!product) {
      return res.status(400).json({
        success: false,
        message: "Product not found or insufficient stock",
      });
    }

    reservedProduct = product;
    reservedQuantity = quantity;

    const totalAmount = Number(product.price) * quantity;

    if (
      !Number.isFinite(totalAmount) ||
      totalAmount <= 0 ||
      !Number.isSafeInteger(Math.round(totalAmount * 100))
    ) {
      throw new Error("Invalid product amount");
    }

    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(totalAmount * 100),
      currency: "INR",
      receipt: `farm_${Date.now()}`,
    });

    const order = await Order.create({
      userId: user._id,
      buyerId: user._id,
      buyerPhone: user.phone,
      buyer: user.phone,
      productId: product._id,
      productName: product.name,
      price: product.price,
      amount: totalAmount,
      quantity,
      paymentMethod: "Razorpay",
      paymentStatus: "pending",
      razorpayOrderId: razorpayOrder.id,
      status: "Order Placed",
      buyerAddress: req.body.buyerAddress || "Chennai",
    });

    if (req.io) {
      req.io.emit("productUpdated", product);
    }

    res.json({
      success: true,
      orderId: order._id,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      key: KEY_ID,
      productName: product.name,
    });
  } catch (err) {
    console.log("CREATE PAYMENT ERROR:", err);

    // Restore reserved stock if order creation failed
    if (reservedProduct && reservedQuantity > 0) {
      await Product.findByIdAndUpdate(reservedProduct._id, {
        $inc: { quantity: reservedQuantity },
      }).catch(console.error);
    }

    res.status(500).json({
      success: false,
      message: "Payment order creation failed",
    });
  }
});

// ================= VERIFY PAYMENT =================

router.post("/verify-payment", auth, async (req, res) => {
  try {
    if (!KEY_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Payment gateway configuration missing",
      });
    }

    if (req.user.role !== "buyer") {
      return res.status(403).json({
        success: false,
        message: "Buyer access only",
      });
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId,
    } = req.body;

    if (
      !orderId ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment verification details missing",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // Verify ownership
    if (!order.buyerId || order.buyerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "You cannot verify another user's payment",
      });
    }

    // Verify Razorpay order ID belongs to this order
    if (order.razorpayOrderId !== razorpay_order_id) {
      return res.status(400).json({
        success: false,
        message: "Razorpay order mismatch",
      });
    }

    if (order.paymentStatus === "paid") {
      return res.json({
        success: true,
        message: "Payment already verified",
      });
    }

    if (order.paymentStatus !== "pending") {
      return res.status(400).json({
        success: false,
        message: "Payment cannot be verified",
      });
    }

    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac("sha256", KEY_SECRET)
      .update(body)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "hex");
    const receivedBuffer = Buffer.from(razorpay_signature, "hex");

    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature",
      });
    }

    // Atomically mark payment as paid once
    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: orderId,
        buyerId: req.user.id,
        paymentStatus: "pending",
        razorpayOrderId: razorpay_order_id,
      },
      {
        $set: {
          paymentStatus: "paid",
          deliveryStatus: "Paid",
          paymentId: razorpay_payment_id,
        },
      },
      { new: true },
    );

    if (!updatedOrder) {
      const latestOrder = await Order.findById(orderId);

      if (latestOrder?.paymentStatus === "paid") {
        return res.json({
          success: true,
          message: "Payment already verified",
        });
      }

      return res.status(409).json({
        success: false,
        message: "Payment verification already processed",
      });
    }

    if (req.io) {
      req.io.emit("orderNotification");
    }

    res.json({
      success: true,
      message: "Payment verified successfully",
      order: updatedOrder,
    });
  } catch (err) {
    console.log("VERIFY PAYMENT ERROR:", err);

    res.status(500).json({
      success: false,
      message: "Payment verification failed",
    });
  }
});

module.exports = router;
