const router = require("express").Router();

const auth = require("../middleware/auth");
const adminMiddleware = require("../middleware/admin");

const User = require("../models/User");
const Product = require("../models/product");
const Order = require("../models/Order");

/* =========================
   ADMIN DASHBOARD STATS
========================= */

router.get("/stats", auth, adminMiddleware, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();

    // Support both new roles array and old role field
    const totalFarmers = await User.countDocuments({
      $or: [{ roles: "farmer" }, { role: "farmer" }],
    });

    const totalBuyers = await User.countDocuments({
      $or: [{ roles: "buyer" }, { role: "buyer" }],
    });

    const totalProducts = await Product.countDocuments();

    const totalOrders = await Order.countDocuments();

    const paidOrders = await Order.find({
      paymentStatus: "Paid",
    });

    const totalEarnings = paidOrders.reduce(
      (total, order) => total + (Number(order.amount) || 0),
      0,
    );

    res.json({
      success: true,
      totalUsers,
      totalFarmers,
      totalBuyers,
      totalProducts,
      totalOrders,
      totalEarnings,
    });
  } catch (err) {
    console.log("ADMIN STATS ERROR:", err);

    res.status(500).json({
      success: false,
      message: "Failed to load admin dashboard statistics",
    });
  }
});

module.exports = router;
