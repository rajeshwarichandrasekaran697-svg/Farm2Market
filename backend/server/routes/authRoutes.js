const express = require("express");
const router = express.Router();
const User = require("../models/User");
const jwt = require("jsonwebtoken");

/* =========================
   SEND OTP
========================= */

router.post("/send-otp", async (req, res) => {
  try {
    const { phone, email, role } = req.body;

    // Phone or Email required
    if (!phone && !email) {
      return res.status(400).json({
        message: "Phone or Email required",
      });
    }

    // Find existing user
    let user = await User.findOne({
      $or: [{ phone }, { email }],
    });

    // Create new user if not found
    if (!user) {
      user = new User({
        phone,
        email,
        role,
      });
    } else {
      // Update role
      user.role = role;
    }

    // Generate 6 digit OTP
    const otp = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    // Save OTP and expiry time
    user.otp = otp;
    user.otpExpiry = Date.now() + 5 * 60 * 1000;

    await user.save();

    // For testing
    console.log("OTP:", otp);

    res.json({
      success: true,
      otp,
      message: "OTP sent",
    });
  } catch (err) {
    console.log("SEND OTP ERROR:", err);

    res.status(500).json({
      message: "Error sending OTP",
    });
  }
});

/* =========================
   VERIFY OTP
========================= */

router.post("/verify-otp", async (req, res) => {
  try {
    const { phone, email, otp } = req.body;

    // Find user
    const user = await User.findOne({
      $or: [{ phone }, { email }],
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Check OTP exists
    if (!user.otp) {
      return res.status(400).json({
        message: "OTP not found or already used",
      });
    }

    // Check OTP expiry
    if (user.otpExpiry < Date.now()) {
      return res.status(400).json({
        message: "OTP expired",
      });
    }

    // Check entered OTP
    if (user.otp !== otp.toString()) {
      return res.status(400).json({
        message: "Invalid OTP",
      });
    }

    // Clear OTP after successful verification
    user.otp = null;
    user.otpExpiry = null;

    await user.save();

    // Create JWT token
    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      process.env.JWT_SECRET || "secret",
      {
        expiresIn: "7d",
      }
    );

    // Send response
    res.json({
      success: true,
      message: "OTP verified successfully",
      token,
      user,
    });
  } catch (err) {
    console.log("VERIFY OTP ERROR:", err);

    res.status(500).json({
      message: "Error verifying OTP",
    });
  }
});

/* =========================
   EXPORT ROUTER
========================= */

module.exports = router;