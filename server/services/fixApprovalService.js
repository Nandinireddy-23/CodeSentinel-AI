const createFixPreview = (originalCode, suggestedCode, recommendation) => {
  if (
    typeof originalCode !== "string" ||
    typeof suggestedCode !== "string" ||
    !suggestedCode.trim()
  ) {
    return {
      success: false,
      message: "Valid original and suggested code are required."
    };
  }

  return {
    success: true,
    originalCode,
    suggestedCode,
    recommendation: recommendation || "Review the proposed changes.",
    changesAvailable: originalCode !== suggestedCode,
    approvalRequired: true,
    status: "Pending user approval."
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
    return {
      success: true,
      approved: true,
      rejected: false,
      status: "Fix approved by user.",
      message: "The proposed fix has been approved."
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


