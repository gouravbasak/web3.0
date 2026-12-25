// routes/adminProductRoutes.js
const express = require("express");
const Product = require("../models/Product");
const adminAuth = require("../middlewares/adminAuth");

const router = express.Router();

const ALLOWED_PRODUCT_FIELDS = [
  "sku",
  "title",
  "description",
  "price",
  "actualCost",
  "mrp",
  "brand",
  "category",
  "countryOfOrigin",
  "netQuantity",
  "manufacturer",
  "hsnCode",
  "images",
  "stock",
  "soldCount",
  "status",
  "isFeatured",
  "variants",
  "variantPricing",
];

function sanitizeProductPayload(body) {
  const payload = {};
  if (!body || typeof body !== "object") return payload;

  for (const field of ALLOWED_PRODUCT_FIELDS) {
    if (body[field] !== undefined) {
      payload[field] = body[field];
    }
  }

  for (const numField of ["price", "actualCost", "mrp", "stock"]) {
    if (payload[numField] !== undefined) {
      const n = Number(payload[numField]);
      if (!Number.isFinite(n) || n < 0) {
        throw new Error(`Invalid numeric value for ${numField}`);
      }
      payload[numField] = n;
    }
  }

  if (payload.status !== undefined && !["available", "unavailable"].includes(payload.status)) {
    throw new Error("Invalid product status");
  }

  if (payload.isFeatured !== undefined) {
    payload.isFeatured = Boolean(payload.isFeatured);
  }

  return payload;
}

// GET ALL PRODUCTS (ADMIN)
router.get("/", adminAuth, async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    console.error("ADMIN GET PRODUCTS ERROR:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// GET SINGLE PRODUCT (ADMIN)
router.get("/:id", adminAuth, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (err) {
    console.error("ADMIN GET PRODUCT ERROR:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// CREATE PRODUCT (ADMIN)
router.post("/", adminAuth, async (req, res) => {
  try {
    const payload = sanitizeProductPayload(req.body);
    const product = await Product.create(payload);
    res.json(product);
  } catch (err) {
    if (err.message?.startsWith("Invalid ")) {
      return res.status(400).json({ message: err.message });
    }
    console.error("ADMIN CREATE PRODUCT ERROR:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// UPDATE PRODUCT (ADMIN)
router.put("/:id", adminAuth, async (req, res) => {
  try {
    // Atomic stock adjust (guarded against going negative)
    if (req.body && typeof req.body.$incStock !== "undefined") {
      const incVal = Number(req.body.$incStock);
      if (!Number.isInteger(incVal)) {
        return res.status(400).json({ message: "$incStock must be an integer" });
      }

      const query = incVal < 0
        ? { _id: req.params.id, stock: { $gte: Math.abs(incVal) } }
        : { _id: req.params.id };

      const updated = await Product.findOneAndUpdate(
        query,
        { $inc: { stock: incVal } },
        { new: true }
      );

      if (!updated) {
        return res.status(400).json({ message: "Product not found or insufficient stock" });
      }
      return res.json(updated);
    }

    const payload = sanitizeProductPayload(req.body);
    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: payload },
      { new: true }
    );

    if (!updated) return res.status(404).json({ message: "Product not found" });
    res.json(updated);
  } catch (err) {
    if (err.message?.startsWith("Invalid ")) {
      return res.status(400).json({ message: err.message });
    }
    console.error("ADMIN UPDATE PRODUCT ERROR:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// TOGGLE FEATURED / AD STATUS (ADMIN)
router.patch("/:id/toggle-featured", adminAuth, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    product.isFeatured = !product.isFeatured;
    await product.save();

    res.json({ ok: true, isFeatured: product.isFeatured, product });
  } catch (err) {
    console.error("ADMIN TOGGLE FEATURED ERROR:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE PRODUCT (ADMIN)
router.delete("/:id", adminAuth, async (req, res) => {
  try {
    const deleted = await Product.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Product not found" });
    res.json({ ok: true });
  } catch (err) {
    console.error("ADMIN DELETE PRODUCT ERROR:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
