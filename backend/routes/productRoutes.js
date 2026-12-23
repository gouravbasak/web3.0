const express = require("express");
const router = express.Router();
const Product = require("../models/Product");

router.get("/", async (req, res) => {
  try {
    const { search, sort } = req.query;

    // ✅ Always filter for available products only
    let filter = { status: "available" };
    let sortOption = { createdAt: -1 }; // default

    // 🔍 SEARCH & FILTERS (add search conditions to existing filter)
    if (req.query.isFeatured === "true") {
      filter.isFeatured = true;
    }

    if (search && typeof search === "string" && search.trim()) {
      const escaped = search.trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter = {
        ...filter,
        $or: [
          { title: { $regex: escaped, $options: "i" } },
          { brand: { $regex: escaped, $options: "i" } },
          { category: { $regex: escaped, $options: "i" } },
          { description: { $regex: escaped, $options: "i" } },
        ],
      };
    }


    // ↕️ PRICE SORT
    if (sort === "price_asc") {
      sortOption = { price: 1 };
    }

    if (sort === "price_desc") {
      sortOption = { price: -1 };
    }

    const products = await Product.find(filter)
      .sort(sortOption)
      .lean();

    res.json(products);
  } catch (err) {
    console.error("PUBLIC PRODUCTS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/**
 * GET /api/products/recent
 * Products added in last 7 days (only available ones)
 */
router.get("/recent", async (req, res) => {
  try {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const products = await Product.find({
      status: "available", // ✅ Only available products
      createdAt: { $gte: sevenDaysAgo },
    })
      .sort({ createdAt: -1 })
      .limit(8);

    res.json(products);
  } catch (err) {
    console.error("RECENT PRODUCTS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ✅ GET FEATURED AD PRODUCTS (only available ones)
router.get("/featured", async (req, res) => {
  try {
    const products = await Product.find({ 
      status: "available",
      isFeatured: true 
    })
      .sort({ updatedAt: -1 })
      .lean();

    res.json(products);
  } catch (err) {
    console.error("FEATURED PRODUCTS ERROR:", err);
    res.status(500).json({ message: "Failed to fetch featured ad products" });
  }
});

// ✅ GET BEST SELLERS (only available products)

router.get("/best-sellers", async (req, res) => {
  try {
    const products = await Product.find({ 
      status: "available",
      soldCount: { $gt: 10 } // Changed from 2 to 10
    })
      .sort({ soldCount: -1 })
      .limit(4);

    res.json(products);
  } catch (err) {
    console.error("Best sellers error:", err);
    res.status(500).json({ message: "Failed to fetch best sellers" });
  }
});
  
/**
 * GET /api/products/:id
 * Public single product (check if available)
 */
router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).lean();

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    // ✅ Check if product is available
    if (product.status === "unavailable") {
      return res.status(404).json({ message: "Product not available" });
    }

    res.json(product);
  } catch (err) {
    console.error("PUBLIC PRODUCT ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;