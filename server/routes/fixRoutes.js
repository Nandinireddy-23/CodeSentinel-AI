const express = require("express");
const router = express.Router();

const {
  previewFix,
  decideFix,
  verifyFixedCode
} = require("../controllers/fixController");

const {
  verifyFirebaseToken
} = require("../middleware/authMiddleware");

// Require authentication for all fix operations
router.use(verifyFirebaseToken);

// Generate fix preview
router.post("/preview", previewFix);

// Approve or reject proposed fix
router.post("/decision", decideFix);

// Verify fixed code
router.post("/verify", verifyFixedCode);

module.exports = router;