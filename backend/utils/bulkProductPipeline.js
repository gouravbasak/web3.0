// backend/utils/bulkProductPipeline.js
const ExcelJS = require("exceljs");
const Papa = require("papaparse");

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_ROWS = 1000;

const KNOWN_CATEGORIES = [
  "Powerbank",
  "Cricket",
  "Football",
  "Badminton",
  "Footwear",
  "Fitness",
  "Tennis",
  "Mousepad",
];

// Real Product.js schema fields approved in Step 0
const PRODUCT_FIELD_DEFS = [
  { key: "sku", label: "SKU (Match Key)", required: false, type: "string" },
  { key: "title", label: "Title (Product Name)", required: true, type: "string" },
  { key: "description", label: "Description", required: true, type: "string" },
  { key: "price", label: "Price (₹)", required: true, type: "number" },
  { key: "mrp", label: "MRP (Compare-at Price)", required: false, type: "number" },
  { key: "actualCost", label: "Actual Cost", required: false, type: "number" },
  { key: "brand", label: "Brand", required: true, type: "string" },
  { key: "category", label: "Category", required: true, type: "string" },
  { key: "stock", label: "Stock", required: false, type: "integer" },
  { key: "soldCount", label: "Sold Count (>10 = Best Seller)", required: false, type: "integer" },
  { key: "images", label: "Images (| or ; separated)", required: false, type: "images" },
  { key: "status", label: "Status (available/unavailable)", required: false, type: "status" },
  { key: "isFeatured", label: "Is Featured (Hero Ad)", required: false, type: "boolean" },
  { key: "countryOfOrigin", label: "Country of Origin", required: false, type: "string" },
  { key: "netQuantity", label: "Net Quantity", required: false, type: "string" },
  { key: "manufacturer", label: "Manufacturer", required: false, type: "string" },
  { key: "hsnCode", label: "HSN Code", required: false, type: "string" },
];

const TEMPLATE_HEADERS = PRODUCT_FIELD_DEFS.map((f) => f.key);

const SAMPLE_ROWS = [
  {
    sku: "IONYX-PB-20K",
    title: "IONYX MagSafe 20000mAh Fast Power Bank",
    description: "65W PD magnetic wireless power bank with smart cut-off protection and fire-retardant shell.",
    price: 2999,
    mrp: 4499,
    actualCost: 1650,
    brand: "IONYX",
    category: "Powerbank",
    stock: 40,
    soldCount: 15,
    images: "https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=800|https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800",
    status: "available",
    isFeatured: true,
    countryOfOrigin: "India",
    netQuantity: "1 Unit",
    manufacturer: "IONYX Technologies",
    hsnCode: "85076000",
  },
  {
    sku: "IONYX-MP-RGB",
    title: "IONYX Extended Desk Mat Pro",
    description: "Ultra-smooth micro-woven gaming and studio mousepad with stitched mocha edges.",
    price: 1499,
    mrp: 1999,
    actualCost: 720,
    brand: "IONYX",
    category: "Mousepad",
    stock: 25,
    soldCount: 4,
    images: "https://images.unsplash.com/photo-1527814050087-3793815479db?w=800",
    status: "available",
    isFeatured: false,
    countryOfOrigin: "India",
    netQuantity: "1 Unit",
    manufacturer: "IONYX Technologies",
    hsnCode: "84733099",
  },
];

const FIELD_ALIASES = {
  sku: ["sku", "productsku", "itemcode", "productcode", "code"],
  title: ["title", "name", "productname", "producttitle", "itemname"],
  description: ["description", "desc", "details", "productdescription", "summary"],
  price: ["price", "sellingprice", "saleprice", "offerprice", "finalprice", "sp"],
  mrp: ["mrp", "compareatprice", "listprice", "originalprice", "regularprice", "maxretailprice"],
  actualCost: ["actualcost", "cost", "costprice", "purchaseprice", "buyingprice", "cogs"],
  brand: ["brand", "brandname", "vendor", "make"],
  category: ["category", "cat", "department", "productcategory", "type"],
  stock: ["stock", "qty", "quantity", "inventory", "count", "units"],
  soldCount: ["soldcount", "sold", "salescount", "bestseller", "bestsellersold"],
  images: ["images", "image", "imageurl", "imageurls", "photos", "photo", "pictures", "img"],
  status: ["status", "availability", "state", "active"],
  isFeatured: ["isfeatured", "featured", "landingad", "heroad", "ad"],
  countryOfOrigin: ["countryoforigin", "origin", "country"],
  netQuantity: ["netquantity", "netqty", "packsize", "weight", "sizeqty"],
  manufacturer: ["manufacturer", "mfg", "madeby", "packer"],
  hsnCode: ["hsncode", "hsn", "taxcode"],
};

function normalizeHeaderKey(header) {
  return String(header || "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function suggestColumnMapping(headers) {
  const mapping = {};
  const usedTargets = new Set();

  for (const h of headers) {
    const clean = normalizeHeaderKey(h);
    let matched = "";

    // Exact key/alias match first
    for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
      if (usedTargets.has(field)) continue;
      if (clean === normalizeHeaderKey(field) || aliases.includes(clean)) {
        matched = field;
        break;
      }
    }

    // Soft contains match second (only for descriptive headers)
    if (!matched && clean.length >= 4) {
      for (const [field, aliases] of Object.entries(FIELD_ALIASES)) {
        if (usedTargets.has(field)) continue;
        if (aliases.some((a) => a.length >= 4 && clean.includes(a))) {
          matched = field;
          break;
        }
      }
    }

    if (matched) {
      mapping[h] = matched;
      usedTargets.add(matched);
    } else {
      mapping[h] = ""; // Ignore by default
    }
  }

  return mapping;
}

/* ================= SANITIZATION & TYPE PARSERS ================= */

function sanitizeText(val) {
  if (val === null || val === undefined) return "";
  let s = String(val);
  // Strip script/style blocks completely including inner content
  s = s.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  s = s.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
  // Strip HTML tags
  s = s.replace(/<[^>]*>/g, "");
  // Neutralize javascript: / vbscript: URIs in plain text
  s = s.replace(/\b(?:javascript|vbscript)\s*:/gi, "");
  // Remove non-printable control characters except tab/newline
  s = s.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
  return s.trim();
}

function isBlank(val) {
  return val === undefined || val === null || String(val).trim() === "";
}

function parseCleanNumber(val) {
  if (typeof val === "number") {
    return Number.isFinite(val) ? val : NaN;
  }
  const cleaned = String(val || "")
    .replace(/[₹$€£,\s]/g, "")
    .replace(/INR|USD|EUR|GBP/gi, "")
    .trim();
  if (!cleaned) return NaN;
  return Number(cleaned);
}

function parseBooleanValue(val) {
  if (typeof val === "boolean") return val;
  if (typeof val === "number") return val === 1 ? true : val === 0 ? false : null;
  const s = String(val || "").trim().toLowerCase();
  if (["true", "yes", "1", "y", "on"].includes(s)) return true;
  if (["false", "no", "0", "n", "off"].includes(s)) return false;
  return null;
}

function isValidImageUrl(url) {
  if (!url) return false;
  const s = url.trim();
  if (s.startsWith("/") && !s.startsWith("//")) return true;
  try {
    const parsed = new URL(s);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function parseImagesList(val) {
  if (Array.isArray(val)) {
    return val.map((u) => sanitizeText(u)).filter(Boolean);
  }
  return String(val || "")
    .split(/[|;]/)
    .map((u) => sanitizeText(u))
    .filter(Boolean);
}

function csvSafeCell(val) {
  const s = val === null || val === undefined ? "" : String(val);
  // Protect Excel/Sheets from formula injection (=, +, -, @, \t, \r)
  const needsPrefix = /^[=+\-@\t\r]/.test(s);
  const safe = needsPrefix ? `'${s}` : s;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/* ================= FILE MAGIC-BYTE / CONTENT DETECTION ================= */

function isZipMagic(buf) {
  return (
    buf.length >= 4 &&
    buf[0] === 0x50 &&
    buf[1] === 0x4b &&
    (buf[2] === 0x03 || buf[2] === 0x05 || buf[2] === 0x07)
  );
}

function isKnownBinaryMagic(buf) {
  if (buf.length < 4) return false;
  // OLE (.xls), PDF, PNG, JPEG, GIF, ZIP
  const sigs = [
    [0xd0, 0xcf, 0x11, 0xe0],
    [0x25, 0x50, 0x44, 0x46],
    [0x89, 0x50, 0x4e, 0x47],
    [0xff, 0xd8, 0xff],
    [0x47, 0x49, 0x46, 0x38],
    [0x50, 0x4b, 0x03, 0x04],
    [0x4d, 0x5a], // EXE
    [0x7f, 0x45, 0x4c, 0x46], // ELF
  ];
  return sigs.some((sig) => sig.every((b, i) => buf[i] === b));
}

function detectAndValidateFileType(buffer, originalName = "") {
  if (!buffer || buffer.length === 0) {
    throw new Error("Uploaded file is empty.");
  }
  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new Error("File exceeds maximum size limit of 5 MB.");
  }

  const ext = (String(originalName).split(".").pop() || "").toLowerCase();

  if (ext === "xlsx") {
    if (!isZipMagic(buffer)) {
      throw new Error(
        "Invalid .xlsx file content — file does not match Excel ZIP signature."
      );
    }
    return "xlsx";
  }

  if (ext === "csv") {
    if (isKnownBinaryMagic(buffer) || buffer.includes(0x00)) {
      throw new Error(
        "Invalid .csv file content — binary content detected instead of UTF-8 text."
      );
    }
    return "csv";
  }

  if (ext === "json") {
    if (isKnownBinaryMagic(buffer) || buffer.includes(0x00)) {
      throw new Error(
        "Invalid .json file content — binary content detected instead of UTF-8 JSON."
      );
    }
    const text = buffer.toString("utf8").replace(/^\uFEFF/, "").trim();
    if (!text.startsWith("[") && !text.startsWith("{")) {
      throw new Error("Invalid .json file content — must start with '[' or '{'.");
    }
    return "json";
  }

  throw new Error("Unsupported file type. Please upload .xlsx, .csv, or .json.");
}

/* ================= FORMAT PARSERS -> INTERNAL FORMAT ================= */

function extractExcelCellValue(val) {
  if (val === null || val === undefined) return "";
  if (typeof val === "object") {
    if (val instanceof Date) return val.toISOString();
    if (Array.isArray(val.richText)) {
      return val.richText.map((r) => r.text || "").join("");
    }
    if (val.text !== undefined) return String(val.text);
    if (val.result !== undefined) return val.result;
    if (val.hyperlink !== undefined) return String(val.hyperlink);
    return "";
  }
  return val;
}

async function parseUploadedFile(buffer, originalName) {
  const fileType = detectAndValidateFileType(buffer, originalName);
  let headers = [];
  let rows = [];

  if (fileType === "xlsx") {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const worksheet = workbook.worksheets[0];
    if (!worksheet) {
      throw new Error("Excel workbook contains no worksheets.");
    }

    const headerRow = worksheet.getRow(1);
    const colMap = [];
    headerRow.eachCell({ includeEmpty: false }, (cell, colNum) => {
      const name = sanitizeText(extractExcelCellValue(cell.value));
      if (name) {
        colMap.push({ colNum, name });
        headers.push(name);
      }
    });

    if (headers.length === 0) {
      throw new Error("Excel header row (row 1) is empty.");
    }

    const rowCount = worksheet.rowCount;
    for (let r = 2; r <= rowCount; r++) {
      const row = worksheet.getRow(r);
      const obj = Object.create(null);
      let hasAnyValue = false;

      for (const { colNum, name } of colMap) {
        const raw = extractExcelCellValue(row.getCell(colNum).value);
        obj[name] = raw;
        if (!isBlank(raw)) hasAnyValue = true;
      }

      if (hasAnyValue) {
        rows.push({ ...obj });
      }
      if (rows.length > MAX_ROWS) {
        throw new Error(`File exceeds maximum row limit of ${MAX_ROWS} products.`);
      }
    }
  } else if (fileType === "csv") {
    const text = buffer.toString("utf8").replace(/^\uFEFF/, "");
    const parsed = Papa.parse(text, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => sanitizeText(h),
    });

    if (parsed.errors && parsed.errors.length > 0 && parsed.data.length === 0) {
      throw new Error(`CSV parse error: ${parsed.errors[0].message}`);
    }

    headers = (parsed.meta.fields || []).filter(Boolean);
    if (headers.length === 0) {
      throw new Error("CSV file contains no header columns.");
    }

    rows = parsed.data
      .filter((r) => r && typeof r === "object" && Object.values(r).some((v) => !isBlank(v)))
      .map((r) => {
        const clean = {};
        for (const h of headers) {
          clean[h] = r[h] !== undefined ? r[h] : "";
        }
        return clean;
      });

    if (rows.length > MAX_ROWS) {
      throw new Error(`File exceeds maximum row limit of ${MAX_ROWS} products.`);
    }
  } else if (fileType === "json") {
    let parsed;
    try {
      parsed = JSON.parse(buffer.toString("utf8").replace(/^\uFEFF/, ""));
    } catch (err) {
      throw new Error(`Invalid JSON syntax: ${err.message}`);
    }

    const list = Array.isArray(parsed)
      ? parsed
      : parsed && Array.isArray(parsed.products)
      ? parsed.products
      : null;

    if (!list) {
      throw new Error(
        "JSON must be an array of product objects or { \"products\": [...] }."
      );
    }

    if (list.length > MAX_ROWS) {
      throw new Error(`File exceeds maximum row limit of ${MAX_ROWS} products.`);
    }

    const headerSet = new Set();
    rows = list
      .filter((item) => item && typeof item === "object" && !Array.isArray(item))
      .map((item) => {
        const clean = {};
        for (const [k, v] of Object.entries(item)) {
          if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
          const safeKey = sanitizeText(k);
          if (!safeKey) continue;
          headerSet.add(safeKey);
          clean[safeKey] = Array.isArray(v) ? v.join("|") : v;
        }
        return clean;
      });
    headers = Array.from(headerSet);
  }

  if (rows.length === 0) {
    throw new Error("No product rows found in the uploaded file.");
  }

  return {
    filename: sanitizeText(originalName) || `import.${fileType}`,
    fileType,
    headers,
    rows,
    totalRows: rows.length,
    suggestedMapping: suggestColumnMapping(headers),
  };
}

/* ================= SHARED VALIDATION PIPELINE ================= */

function validateMappedRows({ rows, mapping, mode = "upsert", existingSkuMap = new Map() }) {
  const allowedModes = ["create", "update", "upsert"];
  const safeMode = allowedModes.includes(mode) ? mode : "upsert";
  const knownCategoriesLower = new Set(KNOWN_CATEGORIES.map((c) => c.toLowerCase()));

  // Track which schema fields are mapped
  const fieldToHeaders = {};
  for (const [header, target] of Object.entries(mapping || {})) {
    if (!target || target === "__ignore__") continue;
    const isRealField = PRODUCT_FIELD_DEFS.some((f) => f.key === target);
    if (!isRealField) continue;
    fieldToHeaders[target] = header;
  }

  // First pass: detect duplicate SKUs within the uploaded file
  const skuFirstSeen = new Map();
  const duplicateRows = new Set();
  if (fieldToHeaders.sku) {
    rows.forEach((rawRow, idx) => {
      const skuVal = sanitizeText(rawRow[fieldToHeaders.sku]);
      if (!skuVal) return;
      const key = skuVal.toLowerCase();
      if (skuFirstSeen.has(key)) {
        duplicateRows.add(idx);
      } else {
        skuFirstSeen.set(key, idx + 1);
      }
    });
  }

  const results = [];
  let validCount = 0;
  let warningCount = 0;
  let errorCount = 0;

  rows.forEach((rawRow, idx) => {
    const rowNum = idx + 1;
    const errors = [];
    const warnings = [];
    const normalized = {};

    const getRaw = (field) => {
      const h = fieldToHeaders[field];
      return h !== undefined ? rawRow[h] : undefined;
    };

    // SKU
    const rawSku = getRaw("sku");
    const sku = !isBlank(rawSku) ? sanitizeText(rawSku) : "";
    if (sku) {
      normalized.sku = sku;
    }

    const existsInDb = Boolean(sku && existingSkuMap.has(sku.toLowerCase()));

    // Determine action from mode + DB existence
    let action = "create";
    if (existsInDb) {
      if (safeMode === "create") {
        action = "skip";
        errors.push(`SKU "${sku}" already exists (mode: Create only)`);
      } else {
        action = "update";
      }
    } else {
      if (safeMode === "update") {
        action = "skip";
        errors.push(
          sku
            ? `SKU "${sku}" not found in store (mode: Update only)`
            : "SKU required to match existing product in Update only mode"
        );
      } else {
        action = "create";
      }
    }

    // Duplicate SKU in same file
    if (sku && duplicateRows.has(idx)) {
      const firstRow = skuFirstSeen.get(sku.toLowerCase());
      errors.push(`Duplicate SKU "${sku}" in file (first seen at row ${firstRow})`);
    }

    // Strings
    for (const field of [
      "title",
      "description",
      "brand",
      "category",
      "countryOfOrigin",
      "netQuantity",
      "manufacturer",
      "hsnCode",
    ]) {
      const raw = getRaw(field);
      if (raw !== undefined && !isBlank(raw)) {
        const cleaned = sanitizeText(raw);
        if (cleaned) normalized[field] = cleaned;
      }
    }

    // Required fields (for CREATE always required; for UPDATE blank cell keeps existing value)
    if (action === "create") {
      for (const reqField of ["title", "description", "price", "brand", "category"]) {
        if (isBlank(getRaw(reqField))) {
          errors.push(`Missing required field: ${reqField}`);
        }
      }
    }

    // Numbers
    for (const numField of ["price", "mrp", "actualCost"]) {
      const raw = getRaw(numField);
      if (raw !== undefined && !isBlank(raw)) {
        const n = parseCleanNumber(raw);
        if (!Number.isFinite(n) || n < 0) {
          errors.push(`Invalid numeric value for ${numField}: "${sanitizeText(raw)}"`);
        } else {
          normalized[numField] = n;
        }
      }
    }

    for (const intField of ["stock", "soldCount"]) {
      const raw = getRaw(intField);
      if (raw !== undefined && !isBlank(raw)) {
        const n = parseCleanNumber(raw);
        if (!Number.isInteger(n) || n < 0) {
          errors.push(`${intField} must be a non-negative whole number: "${sanitizeText(raw)}"`);
        } else {
          normalized[intField] = n;
        }
      }
    }

    // MRP < Price warning (check against DB price when updating only MRP)
    const effectivePrice =
      normalized.price !== undefined
        ? normalized.price
        : existsInDb
        ? existingSkuMap.get(sku.toLowerCase())?.price
        : undefined;
    const effectiveMrp = normalized.mrp;
    if (
      effectiveMrp !== undefined &&
      effectivePrice !== undefined &&
      effectiveMrp < effectivePrice
    ) {
      warnings.push(`MRP (${effectiveMrp}) is lower than Price (${effectivePrice})`);
    }

    // Unknown category warning
    if (
      normalized.category &&
      !knownCategoriesLower.has(normalized.category.toLowerCase())
    ) {
      warnings.push(
        `Unknown category "${normalized.category}" (will still be created)`
      );
    }

    // Images (| or ; separated)
    const rawImages = getRaw("images");
    if (rawImages !== undefined && !isBlank(rawImages)) {
      const urls = parseImagesList(rawImages);
      const validUrls = [];
      const badUrls = [];
      for (const u of urls) {
        if (isValidImageUrl(u)) validUrls.push(u);
        else badUrls.push(u);
      }
      if (badUrls.length > 0) {
        errors.push(`Invalid image URL(s): ${badUrls.slice(0, 2).join(", ")}`);
      }
      if (validUrls.length > 0) {
        normalized.images = validUrls;
      }
    }

    // Status enum
    const rawStatus = getRaw("status");
    if (rawStatus !== undefined && !isBlank(rawStatus)) {
      const st = sanitizeText(rawStatus).toLowerCase();
      if (!["available", "unavailable"].includes(st)) {
        errors.push(`Invalid status "${st}" (use available or unavailable)`);
      } else {
        normalized.status = st;
      }
    }

    // Boolean isFeatured
    const rawFeatured = getRaw("isFeatured");
    if (rawFeatured !== undefined && !isBlank(rawFeatured)) {
      const b = parseBooleanValue(rawFeatured);
      if (b === null) {
        errors.push(`Invalid boolean for isFeatured: "${sanitizeText(rawFeatured)}" (use true/false)`);
      } else {
        normalized.isFeatured = b;
      }
    }

    let status = "valid";
    if (errors.length > 0) {
      status = "error";
      errorCount++;
    } else if (warnings.length > 0) {
      status = "warning";
      warningCount++;
    } else {
      validCount++;
    }

    results.push({
      row: rowNum,
      sku: sku || "",
      title:
        normalized.title ||
        (existsInDb ? existingSkuMap.get(sku.toLowerCase())?.title : "") ||
        sanitizeText(getRaw("title")) ||
        "",
      action,
      status,
      errors,
      warnings,
      reasons: [...errors, ...warnings],
      normalized,
    });
  });

  return {
    mode: safeMode,
    summary: {
      total: rows.length,
      valid: validCount,
      warning: warningCount,
      error: errorCount,
    },
    rows: results,
  };
}

/* ================= TEMPLATE BUILDERS ================= */

async function buildExcelTemplateBuffer() {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "IONYX Store Admin";
  const sheet = workbook.addWorksheet("Products");

  sheet.columns = PRODUCT_FIELD_DEFS.map((def) => ({
    header: def.key,
    key: def.key,
    width: def.key === "description" || def.key === "images" ? 42 : 20,
  }));

  // Style header row softly
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };
  headerRow.commit();

  for (const sample of SAMPLE_ROWS) {
    sheet.addRow(sample);
  }

  return Buffer.from(await workbook.xlsx.writeBuffer());
}

function buildCsvTemplateString() {
  const header = TEMPLATE_HEADERS.map(csvSafeCell).join(",");
  const lines = SAMPLE_ROWS.map((sample) =>
    TEMPLATE_HEADERS.map((key) => csvSafeCell(sample[key] ?? "")).join(",")
  );
  return "\uFEFF" + [header, ...lines].join("\r\n");
}

module.exports = {
  MAX_FILE_SIZE_BYTES,
  MAX_ROWS,
  KNOWN_CATEGORIES,
  PRODUCT_FIELD_DEFS,
  TEMPLATE_HEADERS,
  SAMPLE_ROWS,
  suggestColumnMapping,
  sanitizeText,
  parseUploadedFile,
  validateMappedRows,
  buildExcelTemplateBuffer,
  buildCsvTemplateString,
  csvSafeCell,
};
