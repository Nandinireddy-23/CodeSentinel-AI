
const express = require("express");

const router = express.Router();

// Backend health check
router.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    status: "Server is running",
    service: "CodeSentinel AI",
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
