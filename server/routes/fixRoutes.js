
const express = require("express");
const router = express.Router();

const {
  generateFixCode,
  previewFix,
  decideFix,
  verifyFixedCode
} = require("../controllers/fixController");

const {
  verifyFirebaseToken
} = require("../middleware/authMiddleware");

// Require authentication for all fix operations
router.use(verifyFirebaseToken);

// Generate proposed corrected code
router.post("/generate", generateFixCode);

// Generate fix preview
router.post("/preview", previewFix);

// Approve or reject proposed fix
router.post("/decision", decideFix);

// Verify corrected code
router.post("/verify", verifyFixedCode);

module.exports = router;
