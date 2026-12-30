const express = require("express");
const router = express.Router();
const User = require("../models/User");
const jwt = require("jsonwebtoken");

/* =========================
   HELPER: FIND USER
========================= */

const findUser = async (phone, email) => {
  const conditions = [];

  if (phone) conditions.push({ phone: phone.trim() });
  if (email) conditions.push({ email: email.trim().toLowerCase() });

  if (conditions.length === 0) return null;

  return User.findOne({ $or: conditions });
};

const getUserRoles = (user) => {
  if (user.roles && user.roles.length > 0) {
    return user.roles;
  }

  // Support older database records
  return user.role ? [user.role] : [];
};

/* =========================
   SEND OTP
   mode = register / login
========================= */

router.post("/send-otp", async (req, res) => {
  try {
    let { phone, email, role, mode } = req.body;

    phone = phone?.trim();
    email = email?.trim().toLowerCase();

    if (!phone && !email) {
      return res.status(400).json({
        success: false,
        message: "Please enter your phone number or email.",
      });
    }

    if (!["register", "login"].includes(mode)) {
      return res.status(400).json({
        success: false,
        message: "Please select register or login.",
      });
    }

    if (!["buyer", "farmer", "admin"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role selected.",
      });
    }

    // Admin cannot be self-registered
    if (mode === "register" && role === "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin accounts must be authorized separately.",
      });
    }

    // Find account
    let user = await findUser(phone, email);

    // LOGIN: Account must already exist
    if (mode === "login" && !user) {
      return res.status(404).json({
        success: false,
        message: "Please register and continue the service.",
      });
    }

    // Prevent phone/email from accidentally linking two accounts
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
          message: "Phone number and email belong to different accounts.",
        });
      }
    }

    // REGISTER: Create account or add buyer/farmer role
    if (mode === "register") {
      if (!user) {
        user = new User({
          phone: phone || undefined,
          email: email || undefined,
          roles: [role],
        });
      } else {
        // Do not attach a different identity to an existing account
        if (phone && user.phone && user.phone !== phone) {
          return res.status(409).json({
            success: false,
            message: "This account is linked to another phone number.",
          });
        }

        if (email && user.email && user.email !== email) {
          return res.status(409).json({
            success: false,
            message: "This account is linked to another email.",
          });
        }

        const existingRoles = getUserRoles(user);

        if (!existingRoles.includes(role)) {
          user.roles = [...existingRoles, role];
        } else {
          user.roles = existingRoles;
        }
      }
    }

    // LOGIN: Selected role must already be authorized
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

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    user.otp = otp;
    user.otpExpiry = new Date(Date.now() + 5 * 60 * 1000);

    await user.save();

    // Backend console testing
    console.log("Farm2Market OTP:", otp);

    // Send OTP in response only when debug mode is enabled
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

/* =========================
   VERIFY OTP
========================= */

router.post("/verify-otp", async (req, res) => {
  try {
    let { phone, email, otp, role } = req.body;

    phone = phone?.trim();
    email = email?.trim().toLowerCase();

    if ((!phone && !email) || !otp || !role) {
      return res.status(400).json({
        success: false,
        message: "Phone/email, OTP and role are required.",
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
        message: "Please register and continue the service.",
      });
    }

    // Verify OTP
    if (!user.otp || !user.otpExpiry) {
      return res.status(400).json({
        success: false,
        message: "OTP not found or already used.",
      });
    }

    if (new Date(user.otpExpiry).getTime() < Date.now()) {
      return res.status(400).json({
        success: false,
        message: "OTP expired. Please request a new OTP.",
      });
    }

    if (user.otp !== String(otp)) {
      return res.status(400).json({
        success: false,
        message: "Invalid OTP.",
      });
    }

    const existingRoles = getUserRoles(user);

    // Verify selected role again before creating token
    if (!existingRoles.includes(role)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this role.",
      });
    }

    // Clear OTP after successful verification
    user.otp = null;
    user.otpExpiry = null;
    user.roles = existingRoles;

    await user.save();

    // JWT contains selected authorized role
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
