const express = require("express");
const crypto = require("crypto");
const Razorpay = require("razorpay");
const userAuth = require("../middlewares/userAuth");
const Order = require("../models/Order");
const { computeOrderTotals } = require("../utils/orderPricing");

const router = express.Router();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

function timingSafeHexEqual(a, b) {
  try {
    const bufA = Buffer.from(String(a), "hex");
    const bufB = Buffer.from(String(b), "hex");
    return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

/**
 * CREATE RAZORPAY ORDER (AUTH REQUIRED, SERVER-COMPUTED AMOUNT)
 * POST /api/payments/create-order
 */
router.post("/create-order", userAuth, async (req, res) => {
  try {
    const { items, couponCode, voucherCode } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Order items are required to calculate payment amount server-side.",
      });
    }

    const pricing = await computeOrderTotals({
      items,
      paymentMethod: "razorpay",
      couponCode: couponCode || "",
      voucherCode: voucherCode || "",
      userId: req.user.id,
    });

    const order = await razorpay.orders.create({
      amount: Math.round(pricing.payableAmount * 100), // INR -> paise
      currency: "INR",
      receipt: `rcpt_${crypto.randomBytes(6).toString("hex")}`,
    });

    res.json(order);
  } catch (err) {
    if (err.status === 400) {
      return res.status(400).json({ message: err.message });
    }
    console.error("Razorpay create order error:", err.message);
    res.status(500).json({ message: "Failed to create payment order" });
  }
});

/**
 * VERIFY PAYMENT (AUTH REQUIRED, TIMING-SAFE HMAC)
 * POST /api/payments/verify
 */
router.post("/verify", userAuth, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body || {};

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({ success: false, message: "Missing payment verification fields" });
    }

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    if (!timingSafeHexEqual(expectedSignature, razorpay_signature)) {
      return res.status(400).json({ success: false });
    }

    res.json({ success: true });
  } catch (err) {
    console.error("Razorpay verify error:", err.message);
    res.status(500).json({ success: false });
  }
});

/**
 * RAZORPAY WEBHOOK (SIGNATURE VERIFIED AGAINST RAW BODY)
 * POST /api/payments/webhook
 */
router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    try {
      const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
      if (!webhookSecret) {
        console.error("[RAZORPAY WEBHOOK] RAZORPAY_WEBHOOK_SECRET not configured");
        return res.status(503).json({ received: false });
      }

      const signature = req.headers["x-razorpay-signature"];
      const rawBody = Buffer.isBuffer(req.body)
        ? req.body
        : Buffer.from(JSON.stringify(req.body || {}));

      const expected = crypto
        .createHmac("sha256", webhookSecret)
        .update(rawBody)
        .digest("hex");

      if (!signature || !timingSafeHexEqual(expected, signature)) {
        return res.status(400).json({ received: false, message: "Invalid signature" });
      }

      const event = JSON.parse(rawBody.toString("utf8"));
      const paymentEntity = event?.payload?.payment?.entity;
      const razorpayOrderId = paymentEntity?.order_id;

      if (razorpayOrderId) {
        if (event.event === "payment.captured") {
          await Order.findOneAndUpdate(
            { "payment.razorpayOrderId": razorpayOrderId },
            {
              $set: {
                "payment.status": "paid",
                "payment.razorpayPaymentId": paymentEntity.id,
              },
            }
          );
        } else if (event.event === "payment.failed") {
          await Order.findOneAndUpdate(
            { "payment.razorpayOrderId": razorpayOrderId },
            { $set: { "payment.status": "failed" } }
          );
        }
      }

      return res.json({ received: true });
    } catch (err) {
      console.error("Razorpay webhook error:", err.message);
      return res.status(400).json({ received: false });
    }
  }
);

module.exports = router;
