const analyzeRootCause = (error) => {
    const rootCauseRules = {
  "Reference Error": {
    probableCause: "A variable is being accessed without a valid declaration or is unavailable in the current scope.",
    evidence: "The static analyzer detected a variable that is not defined.",
    confidence: "High"
  },

  "Code Quality Warning": {
    probableCause: "The code may contain unused or repeated declarations.",
    evidence: "The static analyzer detected a declaration that may not be needed.",
    confidence: "Medium"
  },

  "Logic Warning": {
    probableCause: "A condition or statement may produce unexpected program behavior.",
    evidence: "The static analyzer detected a potentially problematic logical pattern.",
    confidence: "Medium"
  },

  "Syntax Error": {
    probableCause: "The source code contains a structure that the JavaScript parser cannot understand.",
    evidence: "The syntax analyzer reported a parsing error.",
    confidence: "High"
  }
};
  // Validate error input
  if (!error || !error.category || !error.message) {
    return {
      success: false,
      message: "Invalid error information provided."
    };
  }

  return {
    success: true,
    category: error.category,
    errorMessage: error.message,
    probableCause: rootCauseRules[error.category]?.probableCause || "The underlying cause requires further investigation.",
    evidence: [
  rootCauseRules[error.category]?.evidence || "No specific evidence is available."
],
  confidence: rootCauseRules[error.category]?.confidence || "Not evaluated"
};
};

module.exports = { analyzeRootCause };