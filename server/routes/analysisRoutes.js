const express = require("express");
const router = express.Router();

const {
  analyzeCode
} = require("../controllers/analysisController");

const {
  verifyFirebaseToken
} = require("../middleware/authMiddleware");

// Require authentication
router.use(verifyFirebaseToken);

// Code analysis endpoint
router.post("/", analyzeCode);

module.exports = router;