const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();

const Order = require("../models/Order");
const Product = require("../models/product");
const User = require("../models/User");

const auth = require("../middleware/auth");
const adminMiddleware = require("../middleware/admin");

// ================= HELPER =================

const getUserRoles = (user) => {
  return user.roles?.length ? user.roles : user.role ? [user.role] : [];
};

// ================= BUY ORDER =================

router.post("/buy", auth, async (req, res) => {
  try {
    if (req.user.role !== "buyer") {
      return res.status(403).json({
        success: false,
        message: "Buyer access only",
      });
    }

    const { productId, paymentMethod, buyerAddress } = req.body;
    const quantity = Number(req.body.quantity);

    if (
      !mongoose.Types.ObjectId.isValid(productId) ||
      !Number.isInteger(quantity) ||
      quantity <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid product and quantity required",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user || !user.phone) {
      return res.status(400).json({
        success: false,
        message: "Registered buyer phone number not found",
      });
    }

    if (!["cash", "card", "upi", "qr"].includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment method",
      });
    }

    // Atomically reserve stock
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

    try {
      const deliveryDate = new Date();
      deliveryDate.setDate(deliveryDate.getDate() + 2);

      const order = await Order.create({
        userId: user._id,
        buyerId: user._id,
        productId: product._id,
        productName: product.name,
        price: Number(product.price),
        amount: Number(product.price) * quantity,
        buyerPhone: user.phone,
        buyer: user.phone,
        quantity,
        status: "Order Placed",
        deliveryDate,
        deliveryTime: "10:00 AM - 6:00 PM",
        paymentMethod,
        paymentStatus: "pending",
        buyerAddress: buyerAddress || "Chennai",
      });

      if (req.io) {
        req.io.emit("orderNotification");
        req.io.emit("newOrder");
        req.io.emit("productUpdated", product);
      }

      return res.json({
        success: true,
        orderId: order._id,
        deliveryDate,
        deliveryTime: order.deliveryTime,
      });
    } catch (orderError) {
      await Product.findByIdAndUpdate(product._id, {
        $inc: { quantity },
      });

      throw orderError;
    }
  } catch (err) {
    console.log("BUY ERROR:", err);

    res.status(500).json({
      success: false,
      message: "Order failed",
    });
  }
});

// ================= MY ORDERS - BUYER =================

router.get("/my", auth, async (req, res) => {
  try {
    if (req.user.role !== "buyer") {
      return res.status(403).json({
        success: false,
        message: "Buyer access only",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const conditions = [{ buyerId: user._id }, { userId: user._id }];

    if (user.phone) {
      conditions.push({
        buyerId: { $exists: false },
        userId: { $exists: false },
        buyerPhone: user.phone,
      });
    }

    const orders = await Order.find({
      $or: conditions,
    }).sort({ createdAt: -1 });

    res.json(orders);
  } catch (err) {
    console.log("MY ORDERS ERROR:", err);

    res.status(500).json({
      success: false,
      message: "Error fetching your orders",
    });
  }
});

// ================= ALL ORDERS =================

router.get("/all", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // ADMIN: All orders
    if (req.user.role === "admin") {
      const roles = getUserRoles(user);

      if (!roles.includes("admin")) {
        return res.status(403).json({
          success: false,
          message: "Admin access only",
        });
      }

      const orders = await Order.find().sort({
        createdAt: -1,
      });

      return res.json(orders);
    }

    // FARMER: Orders for own products only
    if (req.user.role === "farmer") {
      const farmerProducts = await Product.find({
        farmerId: user._id,
      }).select("_id");

      const productIds = farmerProducts.map((product) => product._id);

      const orders = await Order.find({
        productId: { $in: productIds },
      }).sort({
        createdAt: -1,
      });

      return res.json(orders);
    }

    // BUYER: Own orders only
    if (req.user.role === "buyer") {
      const conditions = [{ buyerId: user._id }, { userId: user._id }];

      if (user.phone) {
        conditions.push({
          buyerId: { $exists: false },
          userId: { $exists: false },
          buyerPhone: user.phone,
        });
      }

      const orders = await Order.find({
        $or: conditions,
      }).sort({
        createdAt: -1,
      });

      return res.json(orders);
    }

    return res.status(403).json({
      success: false,
      message: "Access denied",
    });
  } catch (err) {
    console.log("FETCH ORDERS ERROR:", err);

    res.status(500).json({
      success: false,
      message: "Error fetching orders",
    });
  }
});

// ================= SINGLE ORDER =================

router.get("/:id", auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid order ID",
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const roles = getUserRoles(user);

    const isAdmin = req.user.role === "admin" && roles.includes("admin");

    const isBuyer =
      (order.buyerId && order.buyerId.toString() === user._id.toString()) ||
      (order.userId && order.userId.toString() === user._id.toString());

    const isLegacyBuyer =
      !order.buyerId &&
      !order.userId &&
      user.phone &&
      order.buyerPhone === user.phone;

    let isFarmer = false;

    if (req.user.role === "farmer" && order.productId) {
      const product = await Product.findOne({
        _id: order.productId,
        farmerId: user._id,
      });

      isFarmer = !!product;
    }

    if (!isAdmin && !isBuyer && !isLegacyBuyer && !isFarmer) {
      return res.status(403).json({
        message: "You are not authorized to view this order",
      });
    }

    res.json(order);
  } catch (err) {
    console.log("SINGLE ORDER ERROR:", err);

    res.status(500).json({
      message: "Error fetching order",
    });
  }
});

// ================= UPDATE ORDER STATUS =================

router.post("/status/:id", auth, adminMiddleware, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid order ID",
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    if (order.status === "Order Placed") {
      order.status = "Shipped";
    } else if (order.status === "Shipped") {
      order.status = "Out for Delivery";
    } else if (order.status === "Out for Delivery") {
      order.status = "Delivered";
    } else {
      return res.status(400).json({
        message: "Order already delivered or invalid status",
      });
    }

    await order.save();

    if (req.io) {
      req.io.emit("orderStatusUpdated");
    }

    res.json({
      success: true,
      order,
    });
  } catch (err) {
    console.log("STATUS UPDATE ERROR:", err);

    res.status(500).json({
      message: "Error updating status",
    });
  }
});

// ================= LOCATION UPDATE =================

router.post("/location/:id", auth, adminMiddleware, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: "Invalid order ID",
      });
    }

    const lat = Number(req.body.lat);
    const lng = Number(req.body.lng);

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid location coordinates",
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    order.currentLocation = { lat, lng };

    await order.save();

    if (req.io) {
      req.io.emit("locationUpdate", {
        orderId: order._id,
        lat,
        lng,
      });
    }

    res.json({
      success: true,
    });
  } catch (err) {
    console.log("LOCATION UPDATE ERROR:", err);

    res.status(500).json({
      success: false,
      message: "Location update failed",
    });
  }
});

module.exports = router;
