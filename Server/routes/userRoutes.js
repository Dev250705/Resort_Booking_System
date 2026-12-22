const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const nodemailer = require("nodemailer");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const OTP = require("../models/otp");
const { getJwtSecret } = require("../middleware/authMiddleware");

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
  connectionTimeout: 30000,
  greetingTimeout: 30000,
  socketTimeout: 30000,
});

transporter.verify((error, success) => {
  if (error) {
    console.log("SMTP ERROR:", error);
  } else {
    console.log("SMTP READY");
  }
});

const BRAND_NAME = "H Resort";
const CLIENT_URL =
  process.env.CLIENT_URL || "https://resort-booking-system-five.vercel.app";

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

const generateOtp = () => String(crypto.randomInt(100000, 1000000));

const buildEmailLayout = ({ title, preheader, bodyHtml, footerNote }) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f1ec;font-family:Arial,Helvetica,sans-serif;color:#1f1a14;">
  <span style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}</span>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f4f1ec;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;background-color:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e6dfd4;">
          <tr>
            <td style="background-color:#120d08;padding:24px 32px;text-align:center;border-bottom:2px solid #d4af7f;">
              <div style="font-size:24px;letter-spacing:4px;color:#d4af7f;font-weight:700;">H RESORT</div>
              <div style="font-size:11px;letter-spacing:2px;color:#c9bfb2;margin-top:4px;text-transform:uppercase;">Luxury Stay &amp; Bookings</div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#faf8f4;border-top:1px solid #eee7dc;text-align:center;font-size:12px;color:#7a7064;line-height:1.5;">
              ${footerNote}<br />
              &copy; ${new Date().getFullYear()} ${BRAND_NAME}. All rights reserved.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

const sendOtpEmail = async ({ to, otp, isResend = false }) => {
  const fromAddress = process.env.EMAIL_USER;
  const heading = isResend
    ? "Your new verification code"
    : "Verify your email address";
  const subject = isResend
    ? `${otp} is your new ${BRAND_NAME} verification code`
    : `${otp} is your ${BRAND_NAME} verification code`;

  const text = [
    `Hello,`,
    ``,
    `Thank you for choosing ${BRAND_NAME}.`,
    `Your 6-digit email verification code is: ${otp}`,
    ``,
    `This code expires in 5 minutes.`,
    `If you did not request this code, you can safely ignore this email.`,
    ``,
    `Regards,`,
    `${BRAND_NAME} Team`,
  ].join("\n");

  const html = buildEmailLayout({
    title: heading,
    preheader: `Your ${BRAND_NAME} verification code is ${otp}. Valid for 5 minutes.`,
    bodyHtml: `
      <h1 style="margin:0 0 12px;font-size:22px;color:#120d08;font-weight:600;">${heading}</h1>
      <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#4a4035;">
        Use the 6-digit code below to verify your email address for <strong>${BRAND_NAME}</strong>.
      </p>
      <div style="text-align:center;margin:0 0 24px;">
        <div style="display:inline-block;padding:14px 28px;border-radius:10px;background-color:#faf6ef;border:1px solid #d4af7f;font-size:32px;font-weight:700;letter-spacing:8px;color:#120d08;">
          ${otp}
        </div>
      </div>
      <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#5c5145;">
        This code will expire in <strong>5 minutes</strong>.
      </p>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#7a7064;">
        For your security, do not share this code with anyone.
      </p>
    `,
    footerNote: `If you did not sign up for ${BRAND_NAME}, you can safely ignore this email.`,
  });

  await transporter.sendMail({
    from: `"${BRAND_NAME}" <${fromAddress}>`,
    replyTo: fromAddress,
    to,
    subject,
    text,
    html,
  });
};

const sendResetPasswordEmail = async ({ to, resetLink }) => {
  const fromAddress = process.env.EMAIL_USER;
  const subject = `Reset your ${BRAND_NAME} password`;

  const text = [
    `Hello,`,
    ``,
    `We received a request to reset your ${BRAND_NAME} password.`,
    `Open this link to set a new password (expires in 5 minutes):`,
    resetLink,
    ``,
    `If you did not request a password reset, you can safely ignore this email.`,
    ``,
    `Regards,`,
    `${BRAND_NAME} Team`,
  ].join("\n");

  const html = buildEmailLayout({
    title: "Reset your password",
    preheader: `Reset your ${BRAND_NAME} password. Link valid for 5 minutes.`,
    bodyHtml: `
      <h1 style="margin:0 0 12px;font-size:22px;color:#120d08;font-weight:600;">Reset your password</h1>
      <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#4a4035;">
        We received a request to reset the password for your <strong>${BRAND_NAME}</strong> account. Click the button below to choose a new password.
      </p>
      <div style="text-align:center;margin:0 0 24px;">
        <a href="${resetLink}" style="display:inline-block;padding:13px 28px;background-color:#c69c6d;color:#120d08;text-decoration:none;border-radius:8px;font-size:14px;font-weight:700;">
          Reset Password
        </a>
      </div>
      <p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#5c5145;">
        This link will expire in <strong>5 minutes</strong>.
      </p>
      <p style="margin:0;font-size:12px;line-height:1.5;color:#7a7064;word-break:break-all;">
        If the button does not work, copy and paste this link into your browser:<br />
        <a href="${resetLink}" style="color:#9e7442;">${resetLink}</a>
      </p>
    `,
    footerNote: `If you did not request a password reset, you can safely ignore this email.`,
  });

  await transporter.sendMail({
    from: `"${BRAND_NAME}" <${fromAddress}>`,
    replyTo: fromAddress,
    to,
    subject,
    text,
    html,
  });
};

router.post("/register", async (req, res) => {
  try {
    const { name, password, phone } = req.body;
    const email = normalizeEmail(req.body.email);

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      name,
      email,
      password: hashedPassword,
      phone,
      role: "user",
      isVerified: false,
    });

    await newUser.save();

    const otp = generateOtp();

    await OTP.deleteMany({ email });

    await OTP.create({
      email,
      otp,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    await sendOtpEmail({ to: email, otp, isResend: false });

    res.json({ message: "OTP sent" });
  } catch (err) {
    console.error("REGISTER ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});

router.post("/verify-otp", async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);
    const otp = String(req.body.otp || "").trim();

    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    const record = await OTP.findOne({ email, otp });

    if (!record) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    if (record.expiresAt < new Date()) {
      return res.status(400).json({ message: "OTP expired" });
    }

    await User.updateOne({ email }, { isVerified: true });
    await OTP.deleteMany({ email });

    res.json({ message: "Verified successfully" });
  } catch (err) {
    console.error("VERIFY OTP ERROR:", err);
    res.status(500).json({ message: "Error verifying OTP" });
  }
});

router.post("/resend-otp", async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(400).json({ message: "User not found" });
    }

    if (user.isVerified) {
      return res.status(400).json({ message: "Already verified" });
    }

    const otp = generateOtp();

    await OTP.deleteMany({ email });

    await OTP.create({
      email,
      otp,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    await sendOtpEmail({ to: email, otp, isResend: true });

    res.json({ message: "OTP resent" });
  } catch (err) {
    console.error("RESEND OTP ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (!user.isVerified) {
      return res.status(400).json({
        message: "Please verify OTP first",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const secret = getJwtSecret();
    if (!secret) {
      return res.status(500).json({
        message: "Server misconfiguration: JWT_SECRET is not set",
      });
    }

    const token = jwt.sign(
      { id: user._id.toString(), role: user.role },
      secret,
      { expiresIn: "7d" },
    );

    res.json({
      message: "Login successful",
      token,
      user,
    });
  } catch {
    res.status(500).json({ message: "Error logging in" });
  }
});

router.post("/forgot-password", async (req, res) => {
  try {
    const email = normalizeEmail(req.body.email);

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "Email not found" });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const requestId = crypto.randomBytes(24).toString("hex");

    user.resetToken = token;
    user.resetTokenExpiry = new Date(Date.now() + 5 * 60 * 1000);
    user.resetRequestId = requestId;
    user.resetStatus = "pending";
    user.resetCompletedAt = undefined;
    await user.save();

    const resetLink = `${CLIENT_URL}/reset-password?token=${token}`;
    await sendResetPasswordEmail({ to: user.email, resetLink });

    res.json({
      message: "Reset link sent",
      requestId,
    });
  } catch (err) {
    console.error("FORGOT PASSWORD ERROR:", err);
    res.status(500).json({ message: err.message });
  }
});

router.get("/forgot-password/status/:requestId", async (req, res) => {
  try {
    const requestId = String(req.params.requestId || "").trim();
    if (!requestId) {
      return res.status(400).json({ status: "invalid" });
    }

    const user = await User.findOne({ resetRequestId: requestId }).select(
      "email resetStatus resetTokenExpiry resetCompletedAt",
    );

    if (!user) {
      return res.json({ status: "invalid" });
    }

    if (user.resetStatus === "completed") {
      // Keep completed status readable briefly, then expire tracking id
      const ageMs = user.resetCompletedAt
        ? Date.now() - new Date(user.resetCompletedAt).getTime()
        : 0;
      if (ageMs > 10 * 60 * 1000) {
        return res.json({ status: "expired" });
      }
      return res.json({ status: "completed", email: user.email });
    }

    if (
      !user.resetTokenExpiry ||
      new Date(user.resetTokenExpiry).getTime() < Date.now()
    ) {
      return res.json({ status: "expired" });
    }

    return res.json({ status: "pending" });
  } catch (err) {
    console.error("RESET STATUS ERROR:", err);
    return res.status(500).json({ status: "error" });
  }
});

router.post("/reset-password", async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    const user = await User.findOne({
      resetToken: token,
      resetTokenExpiry: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired token" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    user.password = hashedPassword;
    user.resetToken = undefined;
    user.resetTokenExpiry = undefined;
    user.resetStatus = "completed";
    user.resetCompletedAt = new Date();

    await user.save();

    res.json({ message: "Password reset successful" });
  } catch {
    res.status(500).json({ message: "Error resetting password" });
  }
});

const { authMiddleware } = require("../middleware/authMiddleware");

// Update Profile route
router.put("/update-profile", authMiddleware, async (req, res) => {
  try {
    const { name, phone } = req.body;
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (name) user.name = name;
    if (phone) user.phone = phone;

    await user.save();

    res.json({ message: "Profile updated successfully", user });
  } catch (err) {
    console.error("Error updating profile:", err);
    res.status(500).json({ message: "Error updating profile" });
  }
});

// Update Password route
router.put("/update-password", authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Incorrect current password" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;

    await user.save();

    res.json({ message: "Password updated successfully" });
  } catch (err) {
    console.error("Error updating password:", err);
    res.status(500).json({ message: "Error updating password" });
  }
});

// Get Profile route
router.get("/profile", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).select("-password");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ user });
  } catch (err) {
    console.error("Error fetching profile:", err);
    res.status(500).json({ message: "Error fetching profile" });
  }
});

router.get("/test", (req, res) => {
  res.json({
    emailUser: process.env.EMAIL_USER,
    emailPassExists: !!process.env.EMAIL_PASS,
  });
});

// Toggle Wishlist
router.post("/wishlist/toggle", authMiddleware, async (req, res) => {
  try {
    const { resortId } = req.body;
    const userId = req.user.id;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    const index = user.wishlist.indexOf(resortId);
    if (index > -1) {
      user.wishlist.splice(index, 1); // remove
    } else {
      user.wishlist.push(resortId); // add
    }

    await user.save();
    res.json({ message: "Wishlist updated", wishlist: user.wishlist });
  } catch (err) {
    console.error("Error toggling wishlist:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Get Wishlist
router.get("/wishlist", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).populate("wishlist");
    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ wishlist: user.wishlist });
  } catch (err) {
    console.error("Error fetching wishlist:", err);
    res.status(500).json({ message: "Server error" });
  }
});

const { adminMiddleware } = require("../middleware/adminMiddleware");

// Admin: Get all users
router.get("/admin/all", authMiddleware, adminMiddleware, async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    console.error("Error fetching users for admin:", err);
    res.status(500).json({ message: "Server error fetching users" });
  }
});

// Admin: Update user role
router.put(
  "/admin/:id/role",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const { role } = req.body;
      if (!["admin", "user"].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
      }
      await User.findByIdAndUpdate(req.params.id, { role });
      res.json({ message: "Role updated successfully" });
    } catch (err) {
      console.error("Error updating user role:", err);
      res.status(500).json({ message: "Server error updating role" });
    }
  },
);

module.exports = router;
