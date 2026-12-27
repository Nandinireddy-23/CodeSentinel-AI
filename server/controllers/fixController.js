
const {
  createFixPreview,
  processFixDecision
} = require("../services/fixApprovalService");

const { verifyFix } = require("../services/fixVerificationService");

// Module 12: Generate fix preview
const previewFix = (req, res) => {
  try {
    const { originalCode, suggestedCode, recommendation } = req.body;

    const preview = createFixPreview(
      originalCode,
      suggestedCode,
      recommendation
    );

    if (!preview.success) {
      return res.status(400).json(preview);
    }

    return res.status(200).json(preview);
  } catch (error) {
    console.error("Fix preview error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate fix preview."
    });
  }
};

// Module 12: Approve or reject fix
const decideFix = (req, res) => {
  try {
    const { action } = req.body;

    const result = processFixDecision({ action });

    if (!result.success) {
      return res.status(400).json(result);
    }

    return res.status(200).json(result);
  } catch (error) {
    console.error("Fix decision error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process fix decision."
    });
  }
};

// Module 13: Verify fixed code
const verifyFixedCode = (req, res) => {
  try {
    const { originalCode, fixedCode } = req.body;

    const result = verifyFix(originalCode, fixedCode);

    if (!result.success) {
      return res.status(400).json(result);
    }

    return res.status(200).json(result);
  } catch (error) {
    console.error("Fix verification error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to verify fixed code."
    });
  }
};

module.exports = {
  previewFix,
  decideFix,
  verifyFixedCode
};
