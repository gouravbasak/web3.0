// routes/orderRoutes.js
const express = require("express");
const crypto = require("crypto");
const rateLimit = require("express-rate-limit");
const router = express.Router();
const Order = require("../models/Order");
const Product = require("../models/Product");
const Coupon = require("../models/Coupon");
const userAuth = require("../middlewares/userAuth");
const adminAuth = require("../middlewares/adminAuth");
const { computeOrderTotals } = require("../utils/orderPricing");

function verifyRazorpaySignature(orderId, paymentId, signature) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !orderId || !paymentId || !signature) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  try {
    const bufA = Buffer.from(expected, "hex");
    const bufB = Buffer.from(String(signature), "hex");
    return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}
const {
  sendOrderCreatedEmail,
  sendOrderCancelledEmail,
  sendLowStockAlertEmail,
  sendOrderStatusUpdateEmail,
} = require("../utils/sendEmail");

const trackLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { message: "Too many tracking requests. Please try again later." },
});

/**
 * Helper: try to decrement stock for items one-by-one using a conditional atomic update.
 */
async function decrementStock(items) {
  const updated = [];
  const lowStockAlerts = [];
  try {
    for (const it of items) {
      const prod = await Product.findOneAndUpdate(
        { _id: it.productId, stock: { $gte: it.qty } },
        { $inc: { stock: -it.qty } },
        { new: true }
      );

      if (!prod) {
        for (const u of updated) {
          await Product.findByIdAndUpdate(u.id, { $inc: { stock: u.qty } });
        }
        return {
          ok: false,
          message: `Insufficient stock for product ${it.productId}`,
        };
      }

      updated.push({ id: it.productId, qty: it.qty });

      // Check if product stock dropped below 3 units after this order
      if (typeof prod.stock === "number" && prod.stock < 3) {
        lowStockAlerts.push({
          id: prod._id.toString(),
          title: prod.title,
          remainingStock: prod.stock,
        });
      }
    }

    return { ok: true, updated, lowStockAlerts };
  } catch (err) {
    for (const u of updated) {
      try {
        await Product.findByIdAndUpdate(u.id, { $inc: { stock: u.qty } });
      } catch (e) {
        console.error("Rollback error", e);
      }
    }
    return { ok: false, message: "Stock update failed", error: err };
  }
}

/* =====================================================
   CREATE ORDER (USER)
===================================================== */
router.post("/", userAuth, async (req, res) => {
  try {
    const payload = req.body || {};

    if (!Array.isArray(payload.items) || payload.items.length === 0) {
      return res.status(400).json({ message: "Invalid order payload" });
    }

    const billingIn = payload.billing || {};
    if (!billingIn.fullName && !billingIn.name) {
      return res.status(400).json({ message: "Customer name is required" });
    }
    if (!billingIn.email || !billingIn.phone) {
      return res.status(400).json({ message: "Customer email and phone are required" });
    }

    const paymentIn = payload.payment || {};
    const method = paymentIn.method === "razorpay" ? "razorpay" : "cod";

    // 1️⃣ Verify Razorpay payment signature server-side BEFORE creating order or reserving stock
    let verifiedPayment = { method: "cod", status: "pending" };
    if (method === "razorpay") {
      const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = paymentIn;
      const sigOk = verifyRazorpaySignature(
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature
      );
      if (!sigOk) {
        return res.status(400).json({
          message: "Payment signature verification failed. Order not placed.",
        });
      }
      verifiedPayment = {
        method: "razorpay",
        status: "paid",
        razorpayOrderId,
        razorpayPaymentId,
      };
    }

    // 2️⃣ Compute authoritative prices, shipping, discounts & payable total from DB
    const voucherCode = payload.voucherCode || payload.appliedVoucher?.code || "";
    const pricing = await computeOrderTotals({
      items: payload.items,
      paymentMethod: method,
      couponCode: payload.couponCode || "",
      voucherCode,
      userId: req.user.id,
    });

    // 3️⃣ Decrement stock atomically
    const dec = await decrementStock(pricing.normalizedItems);
    if (!dec.ok) {
      return res.status(400).json({ message: dec.message });
    }

    const orderId =
      typeof payload.orderId === "string" && /^ORD-[A-Z0-9-]{4,32}$/i.test(payload.orderId.trim())
        ? payload.orderId.trim()
        : `ORD-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

    const sanitizedBilling = {
      fullName: String(billingIn.fullName || billingIn.name).trim().slice(0, 120),
      name: String(billingIn.fullName || billingIn.name).trim().slice(0, 120),
      email: String(billingIn.email).trim().toLowerCase().slice(0, 160),
      phone: String(billingIn.phone).trim().slice(0, 30),
      address: String(billingIn.address || billingIn.addressLine1 || "").trim().slice(0, 300),
      city: String(billingIn.city || "").trim().slice(0, 80),
      state: String(billingIn.state || "").trim().slice(0, 80),
      pincode: String(billingIn.pincode || billingIn.zip || "").trim().slice(0, 20),
      country: String(billingIn.country || "India").trim().slice(0, 60),
      paymentMethod: method === "razorpay" ? "Prepaid" : "COD",
    };

    // 4️⃣ Create order with whitelisted fields & server-computed totals only
    const order = await Order.create({
      orderId,
      userId: req.user.id,
      billing: sanitizedBilling,
      items: pricing.normalizedItems,
      subtotal: pricing.subtotal,
      shipping: pricing.shipping,
      couponCode: pricing.validCoupon ? pricing.validCoupon.code : undefined,
      discount: pricing.couponDiscount + pricing.voucherDiscount + pricing.prepaidDiscount,
      total: pricing.payableAmount,
      payableAmount: pricing.payableAmount,
      payment: verifiedPayment,
      status: "Processing",
      statusHistory: [{ status: "Processing", at: new Date(), by: "system" }],
      createdAt: new Date(),
    });

    // 5️⃣ Increment soldCount for products
    for (const item of pricing.normalizedItems) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { soldCount: item.qty },
      });
    }

    // 6️⃣ Atomically increment coupon usage count if a valid coupon was applied
    if (pricing.validCoupon) {
      try {
        await Coupon.findOneAndUpdate(
          { _id: pricing.validCoupon._id },
          { $inc: { usedCount: 1 } }
        );
      } catch (couponErr) {
        console.error("Coupon usage update failed:", couponErr.message);
      }
    }

    // 7️⃣ Send confirmation email (NON-BLOCKING)
    try {
      await sendOrderCreatedEmail({
        to: sanitizedBilling.email,
        name: sanitizedBilling.fullName,
        orderId: order.orderId || order._id.toString(),
        total: order.payableAmount,
        items: order.items || [],
      });
    } catch (emailErr) {
      console.error("Email failed:", emailErr.message);
    }

    // 8️⃣ Send Automated Low-Inventory Alerts to Admin if stock < 3
    const alertEmail = (process.env.ADMIN_ALERT_EMAIL || process.env.ADMIN_EMAIL || "").trim();
    if (alertEmail && dec.lowStockAlerts && dec.lowStockAlerts.length > 0) {
      for (const alert of dec.lowStockAlerts) {
        try {
          await sendLowStockAlertEmail({
            to: alertEmail,
            productTitle: alert.title,
            productId: alert.id,
            remainingStock: alert.remainingStock,
          });
        } catch (alertErr) {
          console.error("Low stock alert email failed:", alertErr.message);
        }
      }
    }

    res.json({ success: true, order });
  } catch (err) {
    if (err.status === 400) {
      return res.status(400).json({ message: err.message });
    }
    console.error("Order creation error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

/* =====================================================
   ✅ GET MY ORDERS (USER PROFILE)
===================================================== */
router.get("/my", userAuth, async (req, res) => {
  try {
    const orders = await Order.find({
      userId: req.user.id,
    }).sort({ createdAt: -1 });

    res.json(orders);
  } catch (err) {
    console.error("My orders error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});
/* =====================================================
   PUBLIC ORDER TRACKING (RATE-LIMITED + CONTACT VERIFICATION)
===================================================== */
router.get("/track/:orderId", trackLimiter, async (req, res) => {
  try {
    const { orderId } = req.params;
    const contactRaw = String(req.query.contact || "").trim().toLowerCase();

    if (!orderId) {
      return res.status(400).json({ message: "Order ID is required" });
    }
    if (!contactRaw) {
      return res.status(400).json({
        message: "Please enter the order email address or last 4 digits of your phone number to verify ownership.",
      });
    }

    const query = orderId.trim();

    let order = await Order.findOne({ orderId: query });
    if (!order && query.match(/^[0-9a-fA-F]{24}$/)) {
      order = await Order.findById(query);
    }

    if (!order) {
      return res.status(404).json({ message: "No order found matching these details" });
    }

    const orderEmail = String(order.billing?.email || "").trim().toLowerCase();
    const orderPhoneDigits = String(order.billing?.phone || "").replace(/\D/g, "");
    const contactDigits = contactRaw.replace(/\D/g, "");

    const emailMatches = orderEmail && contactRaw === orderEmail;
    const phoneMatches =
      orderPhoneDigits.length >= 4 &&
      contactDigits.length >= 4 &&
      orderPhoneDigits.endsWith(contactDigits.slice(-4));

    if (!emailMatches && !phoneMatches) {
      return res.status(404).json({ message: "No order found matching these details" });
    }

    const rawName = order.billing?.fullName || order.billing?.name || "Customer";
    const maskedName = rawName.length > 2 ? `${rawName.slice(0, 2)}${"*".repeat(Math.min(5, rawName.length - 2))}` : rawName;
    const rawPin = String(order.billing?.pincode || "");
    const maskedPin = rawPin.length >= 4 ? `***${rawPin.slice(-3)}` : "";

    return res.json({
      success: true,
      order: {
        _id: order._id,
        orderId: order.orderId || order._id.toString(),
        status: order.status,
        createdAt: order.createdAt,
        total: order.total,
        payableAmount: order.payableAmount || order.total,
        items: (order.items || []).map((it) => ({
          productId: it.productId,
          qty: it.qty,
          size: it.size,
          title: it.title,
          price: it.price,
          image: it.image,
        })),
        statusHistory: order.statusHistory || [],
        billing: {
          name: maskedName,
          city: order.billing?.city || "",
          pincode: maskedPin,
          paymentMethod: order.billing?.paymentMethod || "Prepaid",
        },
        courierName: order.courierName || "",
        trackingNumber: order.trackingNumber || "",
        trackingUrl: order.trackingUrl || "",
      },
    });
  } catch (err) {
    console.error("Public track order error:", err.message);
    res.status(500).json({ message: "Server error tracking order" });
  }
});

/* =====================================================
   CANCEL ORDER (USER — ATOMIC TRANSITION)
===================================================== */
router.put("/:id/cancel", userAuth, async (req, res) => {
  try {
    const order = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.id,
        status: { $nin: ["Shipped", "Delivered", "Cancelled"] },
      },
      {
        $set: { status: "Cancelled" },
        $push: {
          statusHistory: {
            status: "Cancelled",
            at: new Date(),
            by: "user",
          },
        },
      },
      { new: true }
    );

    if (!order) {
      return res.status(400).json({ message: "Order not found, unauthorized, or cannot be cancelled" });
    }

    // 🔄 Restore stock & rollback soldCount (clamped safely)
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: {
          stock: item.qty,
          soldCount: -item.qty,
        },
      });
    }

    // 📧 SEND EMAIL (NON-BLOCKING)
    try {
      if (order.billing?.email) {
        await sendOrderCancelledEmail({
          to: order.billing.email,
          name: order.billing.name || order.billing.fullName,
          orderId: order.orderId,
          total: order.payableAmount || order.total,
        });
      }
    } catch (err) {
      console.error("Cancel email failed:", err.message);
    }

    res.json({ success: true, order });
  } catch (err) {
    console.error("Cancel order error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

/* =====================================================
   ADMIN: GET ALL ORDERS
===================================================== */
router.get("/", adminAuth, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    console.error("Order list error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

/* =====================================================
   ADMIN: GET SINGLE ORDER
===================================================== */
router.get("/:id", adminAuth, async (req, res) => {
  try {
    let order = null;
    if (req.params.id.match(/^[0-9a-fA-F]{24}$/)) {
      order = await Order.findById(req.params.id);
    }
    if (!order) {
      order = await Order.findOne({ orderId: req.params.id });
    }

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    res.json(order);
  } catch (err) {
    console.error("Order fetch error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

/* =====================================================
   ADMIN: UPDATE ORDER STATUS & SHIPMENT DETAILS
===================================================== */
router.put("/:id/status", adminAuth, async (req, res) => {
  try {
    const { status, courierName, trackingNumber, trackingUrl, note } = req.body;

    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    const previousStatus = order.status;

    if (status) {
      order.status = status;
    }

    if (courierName !== undefined) order.courierName = courierName;
    if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
    if (trackingUrl !== undefined) order.trackingUrl = trackingUrl;

    if (status === "Delivered" && previousStatus !== "Delivered") {
      order.deliveredAt = new Date();
    }

    order.statusHistory.push({
      status: status || previousStatus,
      at: new Date(),
      note: note || (courierName ? `Courier: ${courierName}${trackingNumber ? `, AWB: ${trackingNumber}` : ""}` : ""),
      by: "admin",
    });

    await order.save();

    // 🔔 SEND AUTOMATED EMAIL NOTIFICATION ON STATUS CHANGE (NON-BLOCKING)
    if (status && status !== previousStatus && order.billing?.email) {
      try {
        if (status === "Cancelled") {
          await sendOrderCancelledEmail({
            to: order.billing.email,
            name: order.billing.fullName || order.billing.name,
            orderId: order.orderId,
            total: order.payableAmount || order.total,
          });
        } else {
          await sendOrderStatusUpdateEmail({
            to: order.billing.email,
            name: order.billing.fullName || order.billing.name,
            orderId: order.orderId,
            status,
            courierName: order.courierName,
            trackingNumber: order.trackingNumber,
            trackingUrl: order.trackingUrl,
            total: order.payableAmount || order.total,
          });
        }
      } catch (emailErr) {
        console.error("Order status email failed:", emailErr);
      }
    }

    res.json(order);
  } catch (err) {
    console.error("Order status update error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;