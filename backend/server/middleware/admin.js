const User = require("../models/User");

module.exports = async function (req, res, next) {
  try {
    // Check authentication
    if (!req.user || !req.user.id || req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Admin access only",
      });
    }

    // Verify actual database account
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User account not found",
      });
    }

    // Support new roles array and old role field
    const roles = user.roles?.length
      ? user.roles
      : user.role
        ? [user.role]
        : [];

    if (!roles.includes("admin")) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized as an admin",
      });
    }

    next();
  } catch (error) {
    console.log("ADMIN MIDDLEWARE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Admin authorization failed",
    });
  }
};
