const {
  saveAnalysisHistory,
  getAnalysisHistory
} = require("../services/historyService");

// Save analysis history
const saveHistory = async (req, res) => {
  try {
    const result = await saveAnalysisHistory(
      req.user.uid,
      req.body
    );

    if (!result.success) {
      return res.status(500).json(result);
    }

    return res.status(201).json(result);
  } catch (error) {
    console.error("Save history controller error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save history."
    });
  }
};

// Get analysis history
const getHistory = async (req, res) => {
  try {
    const result = await getAnalysisHistory(req.user.uid);

    if (!result.success) {
      return res.status(500).json(result);
    }

    return res.status(200).json(result);
  } catch (error) {
    console.error("Get history controller error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve history."
    });
  }
};

module.exports = {
  saveHistory,
  getHistory
};