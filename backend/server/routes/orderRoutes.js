const express = require("express");
const router = express.Router();

const Order = require("../models/Order");
const Product = require("../models/product");
const User = require("../models/User");

const auth = require("../middleware/auth");
const adminMiddleware = require("../middleware/admin");

/* ================= BUY ORDER ================= */

router.post("/buy", auth, async (req, res) => {
  try {
    let { productId, quantity, paymentMethod, buyerAddress } = req.body;

    quantity = Number(quantity) || 1;

    const user = await User.findById(req.user.id);

    if (!user || !user.phone) {
      return res.status(400).json({
        message: "Registered buyer phone number not found",
      });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.quantity < quantity) {
      return res.status(400).json({ message: "Out of stock" });
    }

    product.quantity -= quantity;
    await product.save();

    const deliveryDate = new Date();
    deliveryDate.setDate(deliveryDate.getDate() + 2);

    const order = await Order.create({
      buyerId: user._id,
      buyerPhone: user.phone,
      productName: product.name,
      price: product.price,
      quantity,
      status: "Order Placed",
      deliveryDate,
      deliveryTime: "10:00 AM - 6:00 PM",
      paymentMethod,
      buyerAddress: buyerAddress || "Chennai",
    });

    req.io.emit("orderNotification");

    res.json({
      success: true,
      orderId: order._id,
      deliveryDate,
      deliveryTime,
    });
  } catch (err) {
    console.log("BUY ERROR:", err);
    res.status(500).json({ message: "Order failed" });
  }
});

router.get("/my", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // New orders use buyerId.
    // Old orders without buyerId are matched using registered phone.
    const orders = await Order.find({
      $or: [
        { buyerId: user._id },
        {
          buyerId: { $exists: false },
          buyerPhone: user.phone,
        },
      ],
    }).sort({ createdAt: -1 });

    res.json(orders);
  } catch (err) {
    console.log("MY ORDERS ERROR:", err);
    res.status(500).json({ message: "Error fetching your orders" });
  }
});

/* ================= MY ORDERS / ALL ORDERS ================= */

router.get("/all", auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const roles = user.roles?.length
      ? user.roles
      : user.role
        ? [user.role]
        : [];

    // Only an authorized admin can see every order
    if (req.user.role === "admin" && roles.includes("admin")) {
      const orders = await Order.find().sort({
        createdAt: -1,
      });

      return res.json(orders);
    }

    // Buyers see their own orders only.
    // Phone fallback supports older orders without userId.
    const conditions = [{ userId: user._id }];

    if (user.phone) {
      conditions.push({
        userId: { $exists: false },
        buyerPhone: user.phone,
      });
    }

    const orders = await Order.find({
      $or: conditions,
    }).sort({
      createdAt: -1,
    });

    res.json(orders);
  } catch (err) {
    console.log("FETCH ORDERS ERROR:", err);

    res.status(500).json({
      message: "Error fetching orders",
    });
  }
});

/* ================= SINGLE ORDER ================= */

router.get("/:id", auth, async (req, res) => {
  try {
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

    const roles = user.roles?.length
      ? user.roles
      : user.role
        ? [user.role]
        : [];

    const isAdmin = req.user.role === "admin" && roles.includes("admin");

    const isOwner =
      order.userId && order.userId.toString() === user._id.toString();

    // Legacy orders without userId
    const isLegacyOwner =
      !order.userId && user.phone && order.buyerPhone === user.phone;

    if (!isAdmin && !isOwner && !isLegacyOwner) {
      return res.status(403).json({
        message: "You are not authorized to view this order",
      });
    }

    res.json(order);
  } catch (err) {
    res.status(500).json({
      message: "Error fetching order",
    });
  }
});

/* ================= UPDATE ORDER STATUS ================= */

router.post("/status/:id", auth, adminMiddleware, async (req, res) => {
  try {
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
    } else {
      order.status = "Delivered";
    }

    await order.save();

    req.io.emit("orderStatusUpdated");

    res.json({
      success: true,
      order,
    });
  } catch (err) {
    res.status(500).json({
      message: "Error updating status",
    });
  }
});

/* ================= LOCATION UPDATE ================= */

router.post("/location/:id", auth, adminMiddleware, async (req, res) => {
  try {
    const { lat, lng } = req.body;

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    order.currentLocation = { lat, lng };

    await order.save();

    req.io.emit("locationUpdate", {
      orderId: order._id,
      lat,
      lng,
    });

    res.json({
      success: true,
    });
  } catch (err) {
    console.log("LOCATION UPDATE ERROR:", err);

    res.status(500).json({
      message: "Location update failed",
    });
  }
});

module.exports = router;
