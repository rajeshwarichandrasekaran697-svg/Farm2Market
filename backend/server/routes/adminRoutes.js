const router = require("express").Router();

const auth = require("../middleware/auth");
const adminMiddleware = require("../middleware/admin");

const User = require("../models/User");
const Product = require("../models/product");
const Order = require("../models/Order");

/* DASHBOARD STATS */
router.get("/stats", auth, adminMiddleware, async (req, res) => {
  try {

    const totalUsers = await User.countDocuments();
    const totalFarmers = await User.countDocuments({ role: "farmer" });
    const totalProducts = await Product.countDocuments();
    const totalOrders = await Order.countDocuments();

    const paidOrders = await Order.find({ paymentStatus: "Paid" });

    let totalEarnings = 0;

    paidOrders.forEach(order => {
      totalEarnings += order.amount;
    });

    res.json({
      totalUsers,
      totalFarmers,
      totalProducts,
      totalOrders,
      totalEarnings
    });

  } catch (err) {
    res.status(500).json(err);
  }
});

module.exports = router;