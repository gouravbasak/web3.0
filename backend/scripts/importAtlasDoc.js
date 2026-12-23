// Anonymized sample product seed script (no customer PII, ObjectIds, or tokenized URLs)
require("dotenv").config({ override: true });
const mongoose = require("mongoose");
const Product = require("../models/Product");

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/webs";

const sampleDoc = {
  title: "Power Bank (Sample)",
  description:
    "Sample solid-state Power Bank 20W PD + 15W Qi2 wireless magnetic charging with built-in stand and display.",
  price: 1700,
  actualCost: 1432,
  mrp: 3000,
  brand: "IONYX",
  category: "Powerbank",
  images: [],
  stock: 11,
  soldCount: 0,
  averageRating: 0,
  reviewCount: 0,
  reviews: [],
  status: "available",
  variants: [
    {
      name: "Capacity",
      values: ["5000", "10000", "15000"],
    },
  ],
  variantPricing: [
    { combination: ["5000"], price: 1700, stock: 12, sku: "SAMPLE-5000" },
    { combination: ["10000"], price: 2200, stock: 4, sku: "SAMPLE-10000" },
    { combination: ["15000"], price: 3200, stock: 4, sku: "SAMPLE-15000" },
  ],
};

async function importDoc() {
  if (process.env.NODE_ENV === "production") {
    console.error("Refusing to run sample import script in production.");
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGO_URI);
    console.log("Connected to MongoDB");

    await Product.findOneAndUpdate(
      { title: sampleDoc.title, brand: sampleDoc.brand },
      sampleDoc,
      { upsert: true, new: true }
    );
    const totalCount = await Product.countDocuments();
    console.log(`Sample product synced. Total products: ${totalCount}`);
    process.exit(0);
  } catch (err) {
    console.error("Import error:", err.message);
    process.exit(1);
  }
}

importDoc();
