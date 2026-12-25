const mongoose = require("mongoose");

const rowErrorSchema = new mongoose.Schema(
  {
    row: { type: Number, required: true },
    sku: { type: String, default: "" },
    title: { type: String, default: "" },
    status: { type: String, enum: ["skipped", "failed"], required: true },
    reasons: { type: [String], default: [] },
  },
  { _id: false }
);

const importLogSchema = new mongoose.Schema({
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Admin",
    required: false,
  },
  adminEmail: {
    type: String,
    default: "admin",
  },
  adminName: {
    type: String,
    default: "Admin",
  },
  filename: {
    type: String,
    required: true,
    trim: true,
  },
  fileType: {
    type: String,
    enum: ["xlsx", "csv", "json"],
    required: true,
  },
  mode: {
    type: String,
    enum: ["create", "update", "upsert"],
    default: "upsert",
  },
  validOnly: {
    type: Boolean,
    default: true,
  },
  totalRows: { type: Number, default: 0 },
  createdCount: { type: Number, default: 0 },
  updatedCount: { type: Number, default: 0 },
  skippedCount: { type: Number, default: 0 },
  failedCount: { type: Number, default: 0 },
  rowErrors: { type: [rowErrorSchema], default: [] },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("ImportLog", importLogSchema);
