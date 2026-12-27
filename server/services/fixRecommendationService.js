const generateFixRecommendation = (error, sourceCode) => {
  if (!error || !error.category || !error.message) {
    return {
      success: false,
      message: "Invalid error information provided."
    };
  }

  if (typeof sourceCode !== "string") {
    return {
      success: false,
      message: "Valid source code is required."
    };
  }

  let recommendation = "";
  let suggestedFix = "";
  let reason = "";
  let risk = "Low";

  switch (error.category) {
    case "Reference Error": {
      const match = error.message.match(
        /Variable ['"](.+?)['"] is not defined/
      );

      const variableName = match?.[1];

      if (variableName) {
        recommendation = `Check the declaration and spelling of '${variableName}'.`;

        suggestedFix =
          `Declare '${variableName}' with the correct value before using it.`;

        reason =
          "The analyzer detected a variable that is not declared or accessible.";

        risk = "Medium";
      }
      break;
    }

    case "Syntax Error":
      recommendation =
        "Inspect the reported line for missing brackets, parentheses, quotation marks, or invalid syntax.";

      suggestedFix =
        "Correct the syntax at the reported location and validate the surrounding statements.";

      reason =
        "The JavaScript parser detected code that does not follow valid syntax.";

      risk = "Medium";
      break;

    case "Code Quality Warning":
      recommendation =
        "Review whether the unused variable or function is necessary.";

      suggestedFix =
        "Remove the unused declaration if it is not required, or use it appropriately.";

      reason =
        "Unused declarations can reduce code clarity and maintainability.";

      risk = "Low";
      break;

    case "Logic Warning":
      recommendation =
        "Review the condition or statement and test its expected behavior.";

      suggestedFix =
        "Correct the logical expression after checking normal and boundary cases.";

      reason =
        "The analyzer detected a potentially problematic logical pattern.";

      risk = "Medium";
      break;

    default:
      recommendation =
        "Investigate the reported issue before changing the source code.";

      suggestedFix =
        "Review the error location and apply a correction only after validating it.";

      reason =
        "No specific automated recommendation is available for this category.";

      risk = "High";
  }

  return {
    success: true,
    category: error.category,
    originalMessage: error.message,
    recommendation,
    suggestedFix,
    reason,
    risk,
    sourceCodeUnchanged: true,
    status: "Suggested fix — not applied or verified."
  };
};

module.exports = { generateFixRecommendation };