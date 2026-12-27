
const express = require("express");
const cors = require("cors");
require("dotenv").config();

// Import routes
const healthRoutes = require("./routes/healthRoutes");
const analysisRoutes = require("./routes/analysisRoutes");
const fixRoutes = require("./routes/fixRoutes");
const historyRoutes = require("./routes/historyRoutes");
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Welcome route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to CodeSentinel AI Backend!",
    tagline: "Detect. Understand. Fix. Verify."
  });
});

// Health check route
app.use("/api/health", healthRoutes);
app.use("/api/analyze", analysisRoutes);
app.use("/api/fixes", fixRoutes);
app.use("/api/history", historyRoutes);

// Start server
app.listen(PORT, () => {
  console.log(
    `CodeSentinel AI server running on http://localhost:${PORT}`
  );
});
