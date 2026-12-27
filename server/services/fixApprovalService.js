
const createFixPreview = (originalCode, suggestedCode, recommendation) => {
  if (
    typeof originalCode !== "string" ||
    typeof suggestedCode !== "string" ||
    !originalCode.trim() ||
    !suggestedCode.trim()
  ) {
    return {
      success: false,
      changesAvailable: false,
      message: "Valid original and suggested code are required."
    };
  }

  const changesAvailable = originalCode !== suggestedCode;

  if (!changesAvailable) {
    return {
      success: false,
      changesAvailable: false,
      approvalRequired: false,
      originalCode,
      suggestedCode,
      message: "No changes detected. An unchanged fix cannot be approved.",
      status: "Preview rejected."
    };
  }

  return {
    success: true,
    originalCode,
    suggestedCode,
    recommendation: recommendation || "Review the proposed changes.",
    changesAvailable: true,
    approvalRequired: true,
    status: "Pending user approval.",
    message: "Changes detected. Review the proposed code before approval."
  };
};

const processFixDecision = (decision) => {
  if (!decision || !decision.action) {
    return {
      success: false,
      message: "An approval or rejection decision is required."
    };
  }

  if (!["approve", "reject"].includes(decision.action)) {
    return {
      success: false,
      message: "Invalid decision. Use approve or reject."
    };
  }

  if (decision.action === "approve") {
    if (decision.changesAvailable !== true) {
      return {
        success: false,
        approved: false,
        rejected: false,
        message: "Cannot approve a fix without actual code changes."
      };
    }

    return {
      success: true,
      approved: true,
      rejected: false,
      status: "Fix approved by user.",
      message: "The proposed changes have been approved."
    };
  }

  return {
    success: true,
    approved: false,
    rejected: true,
    status: "Fix rejected by user.",
    message: "The proposed fix has been rejected."
  };
};

module.exports = {
  createFixPreview,
  processFixDecision
};
