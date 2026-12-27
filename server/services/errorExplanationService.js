const explainError = (error) => {
    const explanationTemplates = {
  "Reference Error": {
    meaning: "A variable is being used without being declared or made available in the current scope.",
    cause: "The variable may be misspelled, missing a declaration, or outside its accessible scope.",
    impact: "The program may fail when it tries to access the undefined variable.",
    solution: "Check the variable name and declare or correctly define it before using it."
  },

  "Code Quality Warning": {
    meaning: "The code contains something that may reduce readability or maintainability.",
    cause: "A variable or function may be declared but never used, or a declaration may be repeated.",
    impact: "Unused or repeated code can make the program harder to understand and maintain.",
    solution: "Review the declaration and remove unnecessary code or correct repeated declarations."
  },

  "Logic Warning": {
    meaning: "The code may contain a logical mistake.",
    cause: "A condition or statement may not behave as intended.",
    impact: "The program may produce unexpected results.",
    solution: "Review the condition and verify that it matches the intended program logic."
  },

  "Syntax Error": {
    meaning: "The code does not follow JavaScript syntax rules.",
    cause: "There may be a missing bracket, parenthesis, quotation mark, or an invalid statement.",
    impact: "The JavaScript parser cannot correctly process the code.",
    solution: "Check the reported line and column, then correct the syntax."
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
    originalMessage: error.message,
    meaning: explanationTemplates[error.category]?.meaning || "The detected issue may affect your code.",
    cause: explanationTemplates[error.category]?.cause || "The issue requires further investigation.",
    impact: explanationTemplates[error.category]?.impact || "The issue may affect program behavior or code quality.",
    solution: explanationTemplates[error.category]?.solution || "Review the reported code location and investigate the issue."
    
  };
};

module.exports = { explainError };