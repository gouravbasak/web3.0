require("dotenv").config();
const express = require("express");
const multer = require("multer");
const ImageKit = require("imagekit");
const adminAuth = require("../middlewares/adminAuth");

const router = express.Router();

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function hasValidImageMagicBytes(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return true;
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return true;
  }
  return false;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new Error("Only JPEG, PNG, and WebP images are allowed."));
    }
    cb(null, true);
  },
});

function getImageKitInstance() {
  const publicKey = (process.env.IMAGEKIT_PUBLIC_KEY || "").trim();
  const privateKey = (process.env.IMAGEKIT_PRIVATE_KEY || "").trim();
  const urlEndpoint = (process.env.IMAGEKIT_URL_ENDPOINT || "").trim();

  if (!publicKey || !privateKey || !urlEndpoint) {
    return null;
  }

  return new ImageKit({ publicKey, privateKey, urlEndpoint });
}

// POST /api/admin/upload
router.post("/", adminAuth, (req, res, next) => {
  upload.single("file")(req, res, (err) => {
    if (err) {
      return res.status(400).json({ message: err.message || "Invalid file upload" });
    }
    next();
  });
}, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No image file uploaded" });
    }

    if (!hasValidImageMagicBytes(req.file.buffer)) {
      return res.status(400).json({
        message: "Uploaded file content is not a valid JPEG, PNG, or WebP image.",
      });
    }

    const imagekit = getImageKitInstance();
    if (!imagekit) {
      return res.status(500).json({
        message: "Media storage service is not configured.",
      });
    }

    const safeExt =
      req.file.mimetype === "image/png"
        ? "png"
        : req.file.mimetype === "image/webp"
          ? "webp"
          : "jpg";

    const result = await imagekit.upload({
      file: req.file.buffer,
      fileName: `product_${Date.now()}.${safeExt}`,
      folder: "/products",
    });

    res.json({
      message: "Image uploaded successfully",
      url: result.url,
      fileId: result.fileId,
    });
  } catch (err) {
    console.error("ImageKit upload error:", err.message);
    res.status(500).json({ message: "Image upload failed" });
  }
});

module.exports = router;
