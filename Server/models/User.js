const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      unique: true,
      required: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    phone: {
      type: String,
    },

    role: {
      type: String,
      default: "user",
    },

    isVerified: {
      type: Boolean,
      default: false,
    },

    resetToken: String,
    resetTokenExpiry: Date,
    resetRequestId: String,
    resetStatus: {
      type: String,
      enum: ["idle", "pending", "completed"],
      default: "idle",
    },
    resetCompletedAt: Date,

    wishlist: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "Resort"
    }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);