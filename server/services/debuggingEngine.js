
const generateDebuggingPlan = (error, explanation, rootCause) => {
  if (!error || !error.category || !error.message) {
    return {
      success: false,
      message: "Invalid error information provided."
    };
  }

  let debuggingSteps = [];
  let checks = [];

  switch (error.category) {
    case "Reference Error":
      debuggingSteps = [
        "Locate the undefined variable in the source code.",
        "Check whether the variable name is spelled correctly.",
        "Verify that the variable is declared before it is used.",
        "Check whether the variable is accessible in the current scope.",
        "Run the code again after correcting the issue."
      ];

      checks = [
        "Is the variable declared?",
        "Is the variable name consistent?",
        "Is the variable available in the current scope?"
      ];
      break;

    case "Syntax Error":
      debuggingSteps = [
        "Navigate to the reported line and column.",
        "Inspect brackets, parentheses and quotation marks.",
        "Check the surrounding statements for invalid syntax.",
        "Correct the syntax and run the code again."
      ];

      checks = [
        "Are all brackets and parentheses properly closed?",
        "Are strings correctly quoted?",
        "Does the statement follow JavaScript syntax?"
      ];
      break;

    case "Code Quality Warning":
      debuggingSteps = [
        "Locate the reported variable or function.",
        "Check whether it is actually needed.",
        "If it is unnecessary, consider removing it.",
        "If it is needed, verify that it is used correctly."
      ];

      checks = [
        "Is the declaration used anywhere?",
        "Is the function called?",
        "Are there repeated declarations?"
      ];
      break;

    case "Logic Warning":
      debuggingSteps = [
        "Inspect the reported condition or statement.",
        "Compare the actual logic with the intended behavior.",
        "Test normal, boundary and unexpected input values.",
        "Correct the logic if the tests reveal a problem."
      ];

      checks = [
        "Does the condition match the intended behavior?",
        "Have boundary cases been tested?",
        "Could the condition produce an unexpected result?"
      ];
      break;

    default:
      debuggingSteps = [
        "Inspect the reported code location.",
        "Review the probable cause and available evidence.",
        "Investigate the surrounding code.",
        "Test a possible correction before accepting it."
      ];

      checks = [
        "Can the reported issue be reproduced?",
        "Does the available evidence support the diagnosis?"
      ];
  }

  return {
    success: true,
    category: error.category,
    errorMessage: error.message,
    probableCause: rootCause?.probableCause || "Further investigation is required.",
    explanation: explanation?.meaning || "No explanation is available.",
    debuggingSteps,
    checks,
    status: "Suggested debugging plan — not yet verified."
  };
};

module.exports = { generateDebuggingPlan };

