const express = require("express");
const router = express.Router();
const User = require("../models/User");
const jwt = require("jsonwebtoken");

/* ================= FIND USER ================= */

const findUser = async (phone, email) => {
  const conditions = [];

  if (phone) conditions.push({ phone: phone.trim() });
  if (email) conditions.push({ email: email.trim().toLowerCase() });

  if (!conditions.length) return null;

  return User.findOne({ $or: conditions });
};

const getUserRoles = (user) => {
  if (user.roles && user.roles.length > 0) {
    return user.roles;
  }

  return user.role ? [user.role] : [];
};

/* ================= SEND OTP ================= */

router.post("/send-otp", async (req, res) => {
  try {
    let { phone, email, role, mode } = req.body;

    phone = phone?.trim();
    email = email?.trim().toLowerCase();

    if (!phone && !email) {
      return res.status(400).json({
        success: false,
        message: "Enter phone number or email.",
      });
    }

    if (phone && phone.length !== 10) {
      return res.status(400).json({
        success: false,
        message: "Enter valid 10-digit phone number.",
      });
    }

    if (!["register", "login"].includes(mode)) {
      return res.status(400).json({
        success: false,
        message: "Invalid mode.",
      });
    }

    if (!["buyer", "farmer", "admin"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role.",
      });
    }

    // Admin self-registration prohibited
    if (mode === "register" && role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin registration is not allowed.",
      });
    }

    let user = await findUser(phone, email);

    // Login account must exist
    if (mode === "login" && !user) {
      return res.status(404).json({
        success: false,
        message: "Account not found. Please register first.",
      });
    }

    // Prevent linking two different accounts
    if (phone && email) {
      const phoneUser = await User.findOne({ phone });
      const emailUser = await User.findOne({ email });

      if (
        phoneUser &&
        emailUser &&
        phoneUser._id.toString() !== emailUser._id.toString()
      ) {
        return res.status(409).json({
          success: false,
          message: "Phone and email belong to different accounts.",
        });
      }
    }

    // Registration
    if (mode === "register") {
      if (!user) {
        user = new User({
          phone: phone || undefined,
          email: email || undefined,
          roles: [role],
        });
      } else {
        const existingRoles = getUserRoles(user);

        if (!existingRoles.includes(role)) {
          user.roles = [...existingRoles, role];
        } else {
          user.roles = existingRoles;
        }
      }
    }

    // Login role authorization
    if (mode === "login") {
      const existingRoles = getUserRoles(user);

      if (!existingRoles.includes(role)) {
        return res.status(403).json({
          success: false,
          message: `This account is not registered as ${role}.`,
        });
      }

      user.roles = existingRoles;
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    user.otp = otp;
    user.otpExpiry = new Date(Date.now() + 5 * 60 * 1000);

    await user.save();

    console.log("Farm2Market OTP:", otp);

    res.json({
      success: true,
      message: "OTP generated successfully.",
      ...(process.env.OTP_DEBUG === "true" && { otp }),
    });
  } catch (err) {
    console.log("SEND OTP ERROR:", err);

    res.status(500).json({
      success: false,
      message: "Error sending OTP.",
    });
  }
});

/* ================= VERIFY OTP ================= */

router.post("/verify-otp", async (req, res) => {
  try {
    let { phone, email, otp, role } = req.body;

    phone = phone?.trim();
    email = email?.trim().toLowerCase();

    if ((!phone && !email) || !otp || !role) {
      return res.status(400).json({
        success: false,
        message: "Phone/email, OTP and role required.",
      });
    }

    if (!["buyer", "farmer", "admin"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role.",
      });
    }

    const user = await findUser(phone, email);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Account not found.",
      });
    }

    // OTP validation
    if (!user.otp || !user.otpExpiry) {
      return res.status(400).json({
        success: false,
        message: "OTP not found or already used.",
      });
    }

    if (new Date(user.otpExpiry).getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: "OTP expired. Request a new OTP.",
      });
    }

    if (user.otp !== String(otp)) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP.",
      });
    }

    const existingRoles = getUserRoles(user);

    // Check authorized role
    if (!existingRoles.includes(role)) {
      return res.status(403).json({
        success: false,
        message: `You are not authorized as ${role}.`,
      });
    }

    // Clear OTP
    user.otp = null;
    user.otpExpiry = null;
    user.roles = existingRoles;

    await user.save();

    // JWT secret check
    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing");

      return res.status(500).json({
        success: false,
        message: "Server authentication configuration error.",
      });
    }

    const token = jwt.sign(
      {
        id: user._id,
        role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      },
    );

    res.json({
      success: true,
      message: "OTP verified successfully.",
      token,
      user: {
        _id: user._id,
        phone: user.phone,
        email: user.email,
        role,
        roles: existingRoles,
      },
    });
  } catch (err) {
    console.log("VERIFY OTP ERROR:", err);

    res.status(500).json({
      success: false,
      message: "Error verifying OTP.",
    });
  }
});

module.exports = router;
