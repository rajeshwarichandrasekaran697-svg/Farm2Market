const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    phone: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },

    email: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
    },

    // One account can have multiple roles
    roles: {
      type: [
        {
          type: String,
          enum: ["buyer", "farmer", "admin"],
        },
      ],
      default: [],
    },

    // Keep old field temporarily for existing database records
    role: {
      type: String,
      enum: ["buyer", "farmer", "admin"],
    },

    otp: String,
    otpExpiry: Date,
  },
  {
    timestamps: true,
  },
);

// Migrate old single-role records when they are saved
userSchema.pre("save", function (next) {
  if ((!this.roles || this.roles.length === 0) && this.role) {
    this.roles = [this.role];
  }

  next();
});

module.exports = mongoose.model("User", userSchema);
