// backend/routes/authRoutes.js
const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const Otp = require('../models/Otp');
const { sendLoginOtpEmail } = require('../utils/sendEmail');
const userAuth = require('../middlewares/userAuth');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const router = express.Router();

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp)).digest('hex');
}

function timingSafeHexEqual(a, b) {
  try {
    const bufA = Buffer.from(String(a), 'hex');
    const bufB = Buffer.from(String(b), 'hex');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

function generateNumericOtp() {
  return crypto.randomInt(100000, 1000000).toString();
}

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 login/signup requests per window
  message: { message: 'Too many attempts from this IP, please try again after 15 minutes' }
});

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 60 * 60 * 1000, // 1 hour
  path: "/"
};

// helper to generate JWT
function generateToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });
}

// POST /api/auth/signup
router.post('/signup', authLimiter, async (req, res) => {
  try {
    const { name, email, password, acceptedTerms, termsVersion, marketingConsent } = req.body || {};

    if (!name || typeof name !== 'string' || !email || typeof email !== 'string' || !password || typeof password !== 'string') {
      return res
        .status(400)
        .json({ message: 'Name, email and password are required' });
    }

    if (acceptedTerms !== true) {
      return res
        .status(400)
        .json({ message: 'You must accept the Terms of Service and Privacy Policy to create an account' });
    }

    if (password.length < 8 || password.length > 72) {
      return res
        .status(400)
        .json({ message: 'Password must be between 8 and 72 characters' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return res
        .status(409)
        .json({ message: 'Email is already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim().slice(0, 120),
      email: cleanEmail,
      passwordHash,
      phone: "",
      acceptedTerms: true,
      acceptedTermsAt: new Date(),
      termsVersion: typeof termsVersion === 'string' ? termsVersion.slice(0, 20) : "v1.0",
      marketingConsent: marketingConsent === true,
      marketingConsentAt: marketingConsent === true ? new Date() : null,
      vouchers: []
    });

    const token = generateToken(user._id);

    res.cookie('token', token, COOKIE_OPTIONS);

    res.status(201).json({
      message: 'User created successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (err) {
    console.error('Signup error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/auth/login
router.post('/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = generateToken(user._id);

    res.cookie('token', token, COOKIE_OPTIONS);

    res.json({
      message: 'Login successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/* =====================================================
   EMAIL OTP LOGIN ROUTES
===================================================== */

const otpSendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Max 5 OTP requests per IP per 15 minutes
  message: { message: 'Too many OTP requests from this IP. Please try again after 15 minutes.' }
});

const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Max 10 verification attempts per IP per 15 minutes
  message: { message: 'Too many OTP verification attempts. Please try again after 15 minutes.' }
});

// POST /api/auth/send-login-otp
router.post('/send-login-otp', otpSendLimiter, async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email address is required' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: cleanEmail });

    if (!user) {
      return res.status(404).json({ message: 'No account found with this email address. Please sign up first.' });
    }

    // 60-second cooldown check to prevent email flooding
    const recentOtp = await Otp.findOne({
      email: cleanEmail,
      createdAt: { $gt: new Date(Date.now() - 60 * 1000) } // Sent within last 60 seconds
    });

    if (recentOtp) {
      return res.status(429).json({ message: 'Please wait 60 seconds before requesting another OTP.' });
    }

    // Generate cryptographically secure 6-digit OTP and store SHA-256 hash
    const otpCode = generateNumericOtp();

    // Clear previous OTPs for this email and save hashed OTP
    await Otp.deleteMany({ email: cleanEmail });
    await Otp.create({ email: cleanEmail, otp: hashOtp(otpCode) });

    // Send email
    await sendLoginOtpEmail({
      to: cleanEmail,
      name: user.name,
      otp: otpCode,
    });

    res.json({ message: 'A 6-digit OTP has been sent to your email address.' });
  } catch (err) {
    console.error('Send OTP error:', err);
    res.status(500).json({ message: 'Failed to send OTP. Please try again.' });
  }
});

// POST /api/auth/verify-login-otp
router.post('/verify-login-otp', otpVerifyLimiter, async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP are required' });
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanOtp = otp.toString().trim();

    // Verify hashed OTP record using constant-time comparison
    const otpRecord = await Otp.findOne({ email: cleanEmail });
    const submittedHash = hashOtp(cleanOtp);
    if (!otpRecord || !timingSafeHexEqual(otpRecord.otp, submittedHash)) {
      return res.status(400).json({ message: 'Invalid or expired OTP passcode. Please try again.' });
    }

    // Delete used OTP
    await Otp.deleteMany({ email: cleanEmail });

    // Fetch user
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Issue token
    const token = generateToken(user._id);
    res.cookie('token', token, COOKIE_OPTIONS);

    res.json({
      message: 'Login successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
      },
    });
  } catch (err) {
    console.error('Verify OTP error:', err);
    res.status(500).json({ message: 'Failed to verify OTP. Please try again.' });
  }
});

// POST /api/auth/google-login
router.post('/google-login', authLimiter, async (req, res) => {
  try {
    const { credential } = req.body || {};
    if (!credential || typeof credential !== 'string') {
      return res.status(400).json({ message: 'Google authentication credential token is required' });
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      console.error('Google Sign-In rejected: GOOGLE_CLIENT_ID is not configured.');
      return res.status(503).json({ message: 'Google Sign-In is temporarily unavailable' });
    }

    let payload = null;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch (e) {
      return res.status(401).json({ message: 'Invalid or expired Google credential' });
    }

    if (!payload || !payload.email || payload.email_verified !== true) {
      return res.status(401).json({ message: 'Google account email is missing or not verified' });
    }

    const { email, name, picture } = payload;
    const cleanEmail = email.toLowerCase().trim();

    let user = await User.findOne({ email: cleanEmail });

    if (!user) {
      const randomPassword = crypto.randomBytes(32).toString('hex');
      const passwordHash = await bcrypt.hash(randomPassword, 12);
      user = await User.create({
        name: (name || cleanEmail.split('@')[0]).slice(0, 120),
        email: cleanEmail,
        passwordHash,
        profileImage: picture || '',
        phone: '',
        acceptedTerms: true,
        acceptedTermsAt: new Date(),
        termsVersion: 'v1.0',
        marketingConsent: false,
        vouchers: [],
      });
    } else if (picture && !user.profileImage) {
      user.profileImage = picture;
      await user.save();
    }

    const token = generateToken(user._id);
    res.cookie('token', token, COOKIE_OPTIONS);

    return res.json({
      message: 'Google login successful',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        profileImage: user.profileImage || picture || '',
      },
    });
  } catch (err) {
    console.error('Google login route error:', err.message);
    return res.status(500).json({ message: 'Failed to complete Google Sign-In' });
  }
});

/* =====================================================
   HELPER: EVALUATE & GRANT REWARD VOUCHERS
===================================================== */
const Order = require("../models/Order");

async function evaluateAndGrantVouchers(userId) {
  try {
    const user = await User.findById(userId);
    if (!user) return;

    let updated = false;

    // Get all valid non-cancelled orders for user
    const validOrders = await Order.find({
      userId,
      status: { $ne: "Cancelled" },
    });

    // 1️⃣ RULE A: Single order > ₹5,000 -> 15% OFF Coupon (Capping ₹400)
    for (const order of validOrders) {
      const orderAmount = order.payableAmount || order.total || 0;
      if (orderAmount >= 5000) {
        const alreadyGranted = user.vouchers.some(
          (v) =>
            v.generatedFrom?.orderId === (order.orderId || order._id.toString())
        );

        if (!alreadyGranted) {
          user.vouchers.push({
            code: `VIP15-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
            title: "15% OFF VIP Reward",
            description: "15% OFF up to ₹400 on purchase for order > ₹5,000",
            amount: 400,
            discountPercent: 15,
            maxDiscount: 400,
            type: "discount",
            generatedFrom: {
              orderId: order.orderId || order._id.toString(),
              reason: "single_order_5000",
              orderDate: order.createdAt,
            },
            expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days
            isUsed: false,
            createdAt: new Date(),
          });
          updated = true;
        }
      }
    }

    // 2️⃣ RULE B: Cumulative spend > ₹12,000 -> ₹300 GIFT Voucher
    const totalLifetimeSpend = validOrders.reduce(
      (sum, o) => sum + (o.payableAmount || o.total || 0),
      0
    );

    if (totalLifetimeSpend >= 12000) {
      const alreadyGrantedCumulative = user.vouchers.some(
        (v) => v.generatedFrom?.reason === "cumulative_12000"
      );

      if (!alreadyGrantedCumulative) {
        user.vouchers.push({
          code: `GIFT300-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
          title: "₹300 Product Gift Reward",
          description: "Flat ₹300 credit / product reward for milestone > ₹12,000 total spend",
          amount: 300,
          discountPercent: 0,
          maxDiscount: 300,
          type: "gift",
          generatedFrom: {
            reason: "cumulative_12000",
          },
          expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
          isUsed: false,
          createdAt: new Date(),
        });
        updated = true;
      }
    }

    if (updated) {
      await user.save();
    }
  } catch (err) {
    console.error("Error evaluating vouchers:", err);
  }
}

/* =====================================================
   ✅ GET USER VOUCHERS
===================================================== */
router.get("/vouchers", userAuth, async (req, res) => {
  try {
    // Dynamically evaluate orders & grant earned reward vouchers
    await evaluateAndGrantVouchers(req.user.id);

    const user = await User.findById(req.user.id).select("vouchers");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Filter active vouchers (not used and not expired)
    const activeVouchers = user.vouchers.filter(
      (v) => !v.isUsed && new Date(v.expiresAt) > new Date()
    );

    res.json(activeVouchers);
  } catch (err) {
    console.error("Error fetching vouchers:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* =====================================================
   GET USER PROFILE (Optional)
===================================================== */
router.get("/me", userAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash -vouchers');
    
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    
    res.json(user);
  } catch (err) {
    console.error("Error fetching user:", err);
    res.status(500).json({ message: "Server error" });
  }
});
/* =====================================================
   UPDATE USER PROFILE
===================================================== */
router.put("/me", userAuth, async (req, res) => {
  try {
    const { name, phone, password } = req.body;
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (name && name.trim()) user.name = name.trim();
    if (phone !== undefined) user.phone = phone.trim();

    if (password && typeof password === 'string' && password.trim()) {
      const cleanPass = password.trim();
      if (cleanPass.length < 8 || cleanPass.length > 72) {
        return res.status(400).json({ message: "Password must be between 8 and 72 characters" });
      }
      user.passwordHash = await bcrypt.hash(cleanPass, 12);
    }

    await user.save();

    res.json({
      message: "Profile updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone || "",
      },
    });
  } catch (err) {
    console.error("Error updating user profile:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* =====================================================
   WISHLIST ROUTES (PERSISTENT CROSS-DEVICE)
===================================================== */
// GET /api/auth/wishlist
router.get("/wishlist", userAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate("wishlist");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({ wishlist: user.wishlist || [] });
  } catch (err) {
    console.error("Error fetching wishlist:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/auth/wishlist/toggle
router.post("/wishlist/toggle", userAuth, async (req, res) => {
  try {
    const { productId } = req.body;
    if (!productId) {
      return res.status(400).json({ message: "Product ID is required" });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (!user.wishlist) user.wishlist = [];

    const index = user.wishlist.findIndex((id) => id.toString() === productId.toString());
    let added = false;

    if (index > -1) {
      user.wishlist.splice(index, 1);
    } else {
      user.wishlist.push(productId);
      added = true;
    }

    await user.save();

    res.json({
      success: true,
      inWishlist: added,
      wishlist: user.wishlist,
    });
  } catch (err) {
    console.error("Error toggling wishlist:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/auth/wishlist/sync
router.post("/wishlist/sync", userAuth, async (req, res) => {
  try {
    const { productIds } = req.body;
    if (!Array.isArray(productIds)) {
      return res.status(400).json({ message: "productIds must be an array" });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (!user.wishlist) user.wishlist = [];

    const currentIds = user.wishlist.map((id) => id.toString());
    for (const pid of productIds) {
      if (pid && !currentIds.includes(pid.toString())) {
        user.wishlist.push(pid);
        currentIds.push(pid.toString());
      }
    }

    await user.save();
    res.json({ success: true, wishlist: user.wishlist });
  } catch (err) {
    console.error("Error syncing wishlist:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/auth/export-data (DPDP Act 2023 Data Access / Portability)
router.get("/export-data", userAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("-passwordHash")
      .populate("wishlist", "title brand price category");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const orders = await Order.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .lean();

    res.setHeader("Content-Disposition", 'attachment; filename="ionyx-my-data.json"');
    res.json({
      exportedAt: new Date().toISOString(),
      profile: user,
      orders,
    });
  } catch (err) {
    console.error("Export data error:", err.message);
    res.status(500).json({ message: "Failed to export data" });
  }
});

// DELETE /api/auth/me (DPDP Act 2023 Erasure — anonymizes PII while retaining tax/order ledger)
router.delete("/me", userAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const anonId = crypto.randomBytes(8).toString("hex");
    user.name = "Deleted User";
    user.email = `deleted_${anonId}@deleted.invalid`;
    user.phone = "";
    user.passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 12);
    user.wishlist = [];
    user.vouchers = [];
    user.marketingConsent = false;
    user.deletedAt = new Date();
    await user.save();

    // Anonymize personal identifiers on past orders while preserving invoice/tax totals
    await Order.updateMany(
      { userId: req.user.id },
      {
        $set: {
          "billing.fullName": "Deleted User",
          "billing.name": "Deleted User",
          "billing.email": `deleted_${anonId}@deleted.invalid`,
          "billing.phone": "",
          "billing.address": "Redacted",
          "billing.addressLine1": "Redacted",
          "billing.addressLine2": "",
        },
      }
    );

    res.clearCookie("token", {
      httpOnly: COOKIE_OPTIONS.httpOnly,
      secure: COOKIE_OPTIONS.secure,
      sameSite: COOKIE_OPTIONS.sameSite,
      path: "/",
    });

    res.json({ message: "Your account and personal data have been erased." });
  } catch (err) {
    console.error("Delete account error:", err.message);
    res.status(500).json({ message: "Failed to delete account" });
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  res.clearCookie('token', {
    httpOnly: COOKIE_OPTIONS.httpOnly,
    secure: COOKIE_OPTIONS.secure,
    sameSite: COOKIE_OPTIONS.sameSite,
    path: '/',
  });
  res.json({ message: 'Logout successful' });
});

module.exports = router;