// backend/routes/adminBulkProductRoutes.js
const express = require("express");
const multer = require("multer");
const Product = require("../models/Product");
const ImportLog = require("../models/ImportLog");
const adminAuth = require("../middlewares/adminAuth");
const {
  MAX_FILE_SIZE_BYTES,
  PRODUCT_FIELD_DEFS,
  KNOWN_CATEGORIES,
  parseUploadedFile,
  validateMappedRows,
  buildExcelTemplateBuffer,
  buildCsvTemplateString,
  sanitizeText,
} = require("../utils/bulkProductPipeline");

const router = express.Router();

// Dedicated JSON limit for bulk validate/import batches (keeps global API limit at 100kb)
router.use(express.json({ limit: "5mb" }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
});

async function loadExistingSkuMap(rows, mapping) {
  const skuHeader = Object.entries(mapping || {}).find(
    ([, target]) => target === "sku"
  )?.[0];
  if (!skuHeader) return new Map();

  const skus = [];
  for (const r of rows) {
    const val = sanitizeText(r[skuHeader]);
    if (val) skus.push(val);
  }
  const uniqueSkus = Array.from(new Set(skus));
  if (uniqueSkus.length === 0) return new Map();

  // Case-insensitive match via exact regex or direct lookup
  const docs = await Product.find({
    sku: { $in: uniqueSkus },
  })
    .select("_id sku title price")
    .lean();

  const map = new Map();
  for (const doc of docs) {
    if (doc.sku) {
      map.set(doc.sku.toLowerCase(), doc);
    }
  }
  return map;
}

// GET /api/admin/products/bulk/meta — schema fields & known categories for UI
router.get("/meta", adminAuth, (req, res) => {
  res.json({
    fields: PRODUCT_FIELD_DEFS,
    knownCategories: KNOWN_CATEGORIES,
    maxFileSizeBytes: MAX_FILE_SIZE_BYTES,
    maxRows: 1000,
  });
});

// GET /api/admin/products/bulk/template?format=xlsx|csv
router.get("/template", adminAuth, async (req, res) => {
  try {
    const format = String(req.query.format || "xlsx").toLowerCase();
    if (format === "csv") {
      const csv = buildCsvTemplateString();
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="ionyx-products-template.csv"'
      );
      return res.send(csv);
    }

    const buffer = await buildExcelTemplateBuffer();
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="ionyx-products-template.xlsx"'
    );
    return res.send(buffer);
  } catch (err) {
    console.error("BULK TEMPLATE ERROR:", err.message);
    res.status(500).json({ message: "Failed to generate template" });
  }
});

// POST /api/admin/products/bulk/parse — magic-byte validate + parse .xlsx/.csv/.json
router.post("/parse", adminAuth, (req, res) => {
  upload.single("file")(req, res, async (multerErr) => {
    if (multerErr) {
      const msg =
        multerErr.code === "LIMIT_FILE_SIZE"
          ? "File exceeds maximum size limit of 5 MB."
          : multerErr.message || "File upload failed.";
      return res.status(400).json({ message: msg });
    }

    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ message: "Please select a file to upload." });
    }

    try {
      const parsed = await parseUploadedFile(
        req.file.buffer,
        req.file.originalname
      );
      return res.json({
        ...parsed,
        fields: PRODUCT_FIELD_DEFS,
        knownCategories: KNOWN_CATEGORIES,
      });
    } catch (err) {
      return res.status(400).json({ message: err.message || "Failed to parse file" });
    }
  });
});

// POST /api/admin/products/bulk/validate — dry-run preview against DB (writes NOTHING)
router.post("/validate", adminAuth, async (req, res) => {
  try {
    const { rows, mapping, mode = "upsert" } = req.body || {};
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ message: "No rows provided for validation." });
    }
    if (rows.length > 1000) {
      return res.status(400).json({ message: "Maximum 1,000 rows allowed per import." });
    }

    const existingSkuMap = await loadExistingSkuMap(rows, mapping);
    const report = validateMappedRows({
      rows,
      mapping,
      mode,
      existingSkuMap,
    });

    return res.json(report);
  } catch (err) {
    console.error("BULK VALIDATE ERROR:", err.message);
    return res.status(500).json({ message: "Failed to validate rows" });
  }
});

// POST /api/admin/products/bulk/import — chunked execution (<= 100 rows per call)
router.post("/import", adminAuth, async (req, res) => {
  try {
    const {
      rows,
      mapping,
      mode = "upsert",
      validOnly = true,
      rowOffset = 0,
    } = req.body || {};

    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ message: "No rows provided for import." });
    }
    if (rows.length > 100) {
      return res.status(400).json({ message: "Batch size cannot exceed 100 rows." });
    }

    const existingSkuMap = await loadExistingSkuMap(rows, mapping);
    const validation = validateMappedRows({
      rows,
      mapping,
      mode,
      existingSkuMap,
    });

    const results = [];
    let createdCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;

    for (const item of validation.rows) {
      const displayRow = item.row + Number(rowOffset || 0);

      if (item.status === "error") {
        if (validOnly) {
          skippedCount++;
          results.push({
            row: displayRow,
            sku: item.sku,
            title: item.title,
            outcome: "skipped",
            reasons: item.errors,
          });
        } else {
          failedCount++;
          results.push({
            row: displayRow,
            sku: item.sku,
            title: item.title,
            outcome: "failed",
            reasons: item.errors,
          });
        }
        continue;
      }

      try {
        if (item.action === "update" && item.sku) {
          const existing = existingSkuMap.get(item.sku.toLowerCase());
          const updateFields = { ...item.normalized };
          delete updateFields.sku;

          if (Object.keys(updateFields).length === 0) {
            skippedCount++;
            results.push({
              row: displayRow,
              sku: item.sku,
              title: item.title,
              outcome: "skipped",
              reasons: ["No non-empty fields to update"],
            });
            continue;
          }

          await Product.findByIdAndUpdate(
            existing._id,
            { $set: updateFields },
            { new: true, runValidators: true }
          );
          updatedCount++;
          results.push({
            row: displayRow,
            sku: item.sku,
            title: item.title,
            outcome: "updated",
            reasons: item.warnings,
          });
        } else if (item.action === "create") {
          await Product.create(item.normalized);
          createdCount++;
          results.push({
            row: displayRow,
            sku: item.sku,
            title: item.title,
            outcome: "created",
            reasons: item.warnings,
          });
        } else {
          skippedCount++;
          results.push({
            row: displayRow,
            sku: item.sku,
            title: item.title,
            outcome: "skipped",
            reasons: item.reasons,
          });
        }
      } catch (dbErr) {
        failedCount++;
        const reason =
          dbErr?.code === 11000
            ? `Duplicate SKU "${item.sku}" in database`
            : dbErr?.message || "Database write failed";
        results.push({
          row: displayRow,
          sku: item.sku,
          title: item.title,
          outcome: "failed",
          reasons: [reason],
        });
      }
    }

    return res.json({
      counts: {
        created: createdCount,
        updated: updatedCount,
        skipped: skippedCount,
        failed: failedCount,
      },
      results,
    });
  } catch (err) {
    console.error("BULK IMPORT ERROR:", err.message);
    return res.status(500).json({ message: "Bulk import batch failed" });
  }
});

// POST /api/admin/products/bulk/logs — save final import log summary
router.post("/logs", adminAuth, async (req, res) => {
  try {
    const {
      filename = "import",
      fileType = "csv",
      mode = "upsert",
      validOnly = true,
      totalRows = 0,
      createdCount = 0,
      updatedCount = 0,
      skippedCount = 0,
      failedCount = 0,
      rowErrors = [],
    } = req.body || {};

    const safeErrors = Array.isArray(rowErrors)
      ? rowErrors.slice(0, 500).map((e) => ({
          row: Number(e.row) || 0,
          sku: sanitizeText(e.sku),
          title: sanitizeText(e.title),
          status: e.status === "failed" ? "failed" : "skipped",
          reasons: Array.isArray(e.reasons)
            ? e.reasons.map((r) => sanitizeText(r)).filter(Boolean)
            : [],
        }))
      : [];

    const log = await ImportLog.create({
      adminId: req.admin?.adminId || req.admin?.id || undefined,
      adminEmail: sanitizeText(req.admin?.email || "admin"),
      adminName: sanitizeText(req.admin?.name || req.admin?.email || "Admin"),
      filename: sanitizeText(filename),
      fileType: ["xlsx", "csv", "json"].includes(fileType) ? fileType : "csv",
      mode: ["create", "update", "upsert"].includes(mode) ? mode : "upsert",
      validOnly: Boolean(validOnly),
      totalRows: Number(totalRows) || 0,
      createdCount: Number(createdCount) || 0,
      updatedCount: Number(updatedCount) || 0,
      skippedCount: Number(skippedCount) || 0,
      failedCount: Number(failedCount) || 0,
      rowErrors: safeErrors,
    });

    return res.status(201).json(log);
  } catch (err) {
    console.error("BULK LOG SAVE ERROR:", err.message);
    return res.status(500).json({ message: "Failed to save import log" });
  }
});

// GET /api/admin/products/bulk/logs — list recent import history
router.get("/logs", adminAuth, async (req, res) => {
  try {
    const logs = await ImportLog.find()
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    return res.json(logs);
  } catch (err) {
    console.error("BULK LOG LIST ERROR:", err.message);
    return res.status(500).json({ message: "Failed to load import logs" });
  }
});

module.exports = router;
