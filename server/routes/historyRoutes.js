const express = require("express");
const router = express.Router();

const {
  saveHistory,
  getHistory
} = require("../controllers/historyController");

const {
  verifyFirebaseToken
} = require("../middleware/authMiddleware");

// Require authentication for all history routes
router.use(verifyFirebaseToken);

// Save analysis history
router.post("/", saveHistory);

// Retrieve analysis history
router.get("/", getHistory);

module.exports = router;