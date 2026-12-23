const express = require("express");
const Product = require("../models/Product");
const Order = require("../models/Order");
const User = require("../models/User");
const authMiddleware = require("../middlewares/auth");

const router = express.Router();

// POST /api/reviews/:productId - Add review for a verified purchased product
router.post("/:productId", authMiddleware, async (req, res) => {
  try {
    const { productId } = req.params;
    const { rating, comment, orderId } = req.body || {};
    const userId = req.userId;

    const numRating = Number(rating);
    if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({
        message: "Rating is required and must be an integer between 1 and 5",
      });
    }

    if (!orderId || typeof orderId !== "string") {
      return res.status(400).json({
        message: "Order ID is required",
      });
    }

    const orderQuery = orderId.match(/^[0-9a-fA-F]{24}$/)
      ? { $or: [{ orderId }, { _id: orderId }], userId }
      : { orderId, userId };
    const order = await Order.findOne(orderQuery);
    if (!order) {
      return res.status(403).json({
        message: "You can only review products from your own orders",
      });
    }
    const containsProduct = (order.items || []).some(
      (item) => String(item.productId) === String(productId)
    );
    if (!containsProduct) {
      return res.status(403).json({
        message: "This product is not part of the specified order",
      });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const user = await User.findById(userId).select("name");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const existingReview = product.reviews.find(
      (review) =>
        review.userId.toString() === userId && review.orderId === orderId
    );
    if (existingReview) {
      return res.status(400).json({
        message: "You have already reviewed this product from this order",
      });
    }

    const cleanComment =
      typeof comment === "string" ? comment.trim().slice(0, 1000) : "";

    product.reviews.push({
      userId,
      userName: user.name,
      rating: numRating,
      comment: cleanComment,
      orderId,
    });

    const totalRating = product.reviews.reduce((sum, r) => sum + r.rating, 0);
    product.averageRating = parseFloat(
      (totalRating / product.reviews.length).toFixed(1)
    );
    product.reviewCount = product.reviews.length;

    await product.save();

    res.status(201).json({
      message: "Review submitted successfully",
      review: {
        rating: numRating,
        comment: cleanComment,
        userName: user.name,
        createdAt: new Date(),
      },
    });
  } catch (error) {
    console.error("Review submission error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/reviews/product/:productId - Get reviews for a product
router.get("/product/:productId", async (req, res) => {
  try {
    const { productId } = req.params;
    const product = await Product.findById(productId).select(
      "reviews averageRating reviewCount title"
    );

    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({
      reviews: product.reviews,
      averageRating: product.averageRating,
      reviewCount: product.reviewCount,
      productTitle: product.title,
    });
  } catch (error) {
    console.error("Get reviews error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/reviews/user - Get user's reviews
router.get("/user", authMiddleware, async (req, res) => {
  try {
    const userId = req.userId;
    const products = await Product.find({ "reviews.userId": userId }).select(
      "title images reviews averageRating"
    );

    const userReviews = [];
    products.forEach((product) => {
      product.reviews.forEach((review) => {
        if (review.userId.toString() === userId) {
          userReviews.push({
            productId: product._id,
            productTitle: product.title,
            productImage: product.images[0] || null,
            rating: review.rating,
            comment: review.comment,
            orderId: review.orderId,
            createdAt: review.createdAt,
          });
        }
      });
    });

    userReviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ reviews: userReviews });
  } catch (error) {
    console.error("Get user reviews error:", error.message);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
