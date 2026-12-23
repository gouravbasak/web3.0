const Product = require("../models/Product");
const Coupon = require("../models/Coupon");
const User = require("../models/User");

const FREE_SHIPPING_THRESHOLD = 9999;
const FLAT_SHIPPING_FEE = 99;

function resolveUnitPrice(product, item) {
  const variantPricing = Array.isArray(product.variantPricing)
    ? product.variantPricing
    : [];

  if (variantPricing.length > 0 && item.sku) {
    const matchBySku = variantPricing.find(
      (vp) => String(vp.sku || "").trim() === String(item.sku).trim()
    );
    if (matchBySku && Number.isFinite(Number(matchBySku.price))) {
      return Number(matchBySku.price);
    }
  }

  if (variantPricing.length > 0 && item.size) {
    const sizeTokens = String(item.size)
      .split("/")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const matchBySize = variantPricing.find((vp) => {
      const comb = (vp.combination || []).map((v) =>
        String(v || "").trim().toLowerCase()
      );
      return (
        comb.length === sizeTokens.length &&
        comb.every((val, idx) => val === sizeTokens[idx])
      );
    });
    if (matchBySize && Number.isFinite(Number(matchBySize.price))) {
      return Number(matchBySize.price);
    }
  }

  return Number(product.price);
}

/**
 * Authoritative server-side calculation of order items, subtotal, shipping,
 * coupon/voucher discounts, prepaid discount, and final payable amount.
 */
async function computeOrderTotals({
  items,
  paymentMethod = "cod",
  couponCode = "",
  voucherCode = "",
  userId = null,
}) {
  if (!Array.isArray(items) || items.length === 0) {
    const err = new Error("Invalid order items");
    err.status = 400;
    throw err;
  }

  const normalizedItems = [];
  let subtotal = 0;

  for (const raw of items) {
    const qty = Number(raw?.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
      const err = new Error("Item quantity must be an integer between 1 and 99");
      err.status = 400;
      throw err;
    }

    if (!raw?.productId) {
      const err = new Error("Missing productId in order item");
      err.status = 400;
      throw err;
    }

    const product = await Product.findById(raw.productId).lean();
    if (!product || product.status === "unavailable") {
      const err = new Error(`Product unavailable: ${raw.productId}`);
      err.status = 400;
      throw err;
    }

    const unitPrice = resolveUnitPrice(product, raw);
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      const err = new Error(`Invalid price for product: ${product.title}`);
      err.status = 400;
      throw err;
    }

    subtotal += unitPrice * qty;
    normalizedItems.push({
      productId: product._id,
      qty,
      size: typeof raw.size === "string" ? raw.size.slice(0, 100) : null,
      title: product.title,
      price: unitPrice,
      image: product.images?.[0] || "",
    });
  }

  const shipping = subtotal > FREE_SHIPPING_THRESHOLD ? 0 : FLAT_SHIPPING_FEE;
  const totalBeforeDiscount = subtotal + shipping;

  let couponDiscount = 0;
  let validCoupon = null;

  if (couponCode && typeof couponCode === "string" && couponCode.trim()) {
    const cleanCode = couponCode.trim().toUpperCase();
    const coupon = await Coupon.findOne({ code: cleanCode });
    const now = new Date();
    const isWithinDates =
      (!coupon?.validFrom || now >= new Date(coupon.validFrom)) &&
      (!coupon?.validUntil || now <= new Date(coupon.validUntil));
    const withinLimit =
      coupon?.usageLimit === null ||
      coupon?.usageLimit === undefined ||
      coupon.usedCount < coupon.usageLimit;

    if (
      coupon &&
      coupon.isActive &&
      isWithinDates &&
      withinLimit &&
      subtotal >= (coupon.minOrderAmount || 0)
    ) {
      if (coupon.discountType === "percentage") {
        couponDiscount = (subtotal * coupon.discountValue) / 100;
        if (coupon.maxDiscountAmount && couponDiscount > coupon.maxDiscountAmount) {
          couponDiscount = coupon.maxDiscountAmount;
        }
      } else {
        couponDiscount = Math.min(coupon.discountValue, subtotal);
      }
      couponDiscount = Math.round(couponDiscount * 100) / 100;
      validCoupon = coupon;
    }
  }

  let voucherDiscount = 0;
  let matchedVoucher = null;

  if (voucherCode && typeof voucherCode === "string" && userId) {
    const user = await User.findById(userId).select("vouchers");
    if (user && Array.isArray(user.vouchers)) {
      const cleanVoucher = voucherCode.trim().toUpperCase();
      const v = user.vouchers.find(
        (x) =>
          String(x.code || "").toUpperCase() === cleanVoucher &&
          !x.isUsed &&
          (!x.expiresAt || new Date(x.expiresAt) > new Date())
      );
      if (v) {
        if (v.type === "discount" && v.discountPercent > 0) {
          voucherDiscount = (subtotal * v.discountPercent) / 100;
          if (v.maxDiscount && voucherDiscount > v.maxDiscount) {
            voucherDiscount = v.maxDiscount;
          }
        } else {
          voucherDiscount = Number(v.amount || 0);
        }
        voucherDiscount = Math.round(voucherDiscount * 100) / 100;
        matchedVoucher = v;
      }
    }
  }

  const totalAfterDiscounts = Math.max(
    0,
    totalBeforeDiscount - couponDiscount - voucherDiscount
  );

  const isPrepaid = paymentMethod === "razorpay" || paymentMethod === "online";
  const prepaidDiscount = isPrepaid
    ? Math.round(totalAfterDiscounts * 0.05 * 100) / 100
    : 0;
  const payableAmount = Math.max(
    1,
    Math.round(totalAfterDiscounts - prepaidDiscount)
  );

  return {
    normalizedItems,
    subtotal,
    shipping,
    couponDiscount,
    voucherDiscount,
    prepaidDiscount,
    payableAmount,
    validCoupon,
    matchedVoucher,
  };
}

module.exports = {
  FREE_SHIPPING_THRESHOLD,
  FLAT_SHIPPING_FEE,
  computeOrderTotals,
};
