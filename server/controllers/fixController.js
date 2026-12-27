
const {
  generateFix
} = require("../services/fixGenerationService");

const {
  createFixPreview,
  processFixDecision
} = require("../services/fixApprovalService");

const { verifyFix } = require("../services/fixVerificationService");

// Generate proposed corrected code
const generateFixCode = (req, res) => {
  try {
    const { originalCode } = req.body;

    const result = generateFix(originalCode);

    if (!result.success) {
      return res.status(400).json(result);
    }

    return res.status(200).json(result);
  } catch (error) {
    console.error("Fix generation error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate proposed corrections."
    });
  }
};

// Generate fix preview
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

// Approve or reject proposed fix
const decideFix = (req, res) => {
  try {
    const {
      action,
      originalCode,
      suggestedCode
    } = req.body;

    if (
      typeof originalCode !== "string" ||
      typeof suggestedCode !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Original and proposed code are required."
      });
    }

    const result = processFixDecision({
      action,
      changesAvailable: originalCode !== suggestedCode
    });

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

// Verify corrected code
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
  generateFixCode,
  previewFix,
  decideFix,
  verifyFixedCode
};
