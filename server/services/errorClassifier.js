const classifyErrors = (analysis) => {
  const errors = [];

  // Classify syntax errors
  if (analysis.syntax?.hasError) {
    errors.push({
      category: "Syntax Error",
      severity: "high",
      message: analysis.syntax.message,
      location: analysis.syntax.location
    });
  }

  // Classify undefined variables
analysis.variables?.undefinedVariables?.forEach(variable => {
  errors.push({
    category: "Reference Error",
    severity: "high",
    message: `Variable '${variable.name}' is not defined.`,
    location: {
      line: variable.line,
      column: variable.column
    }
  });
});

// Classify unused variables
analysis.variables?.unusedVariables?.forEach(variable => {
  errors.push({
    category: "Code Quality Warning",
    severity: "low",
    message: `Variable '${variable.name}' is declared but never used.`,
    location: {
      line: variable.line,
      column: variable.column
    }
  });
});

// Classify unused functions
analysis.variables?.unusedFunctions?.forEach(func => {
  errors.push({
    category: "Code Quality Warning",
    severity: "low",
    message: `Function '${func.name}' is declared but never called.`,
    location: {
      line: func.line,
      column: func.column
    }
  });
});

// Classify duplicate declarations
analysis.variables?.duplicateDeclarations?.forEach(declaration => {
  errors.push({
    category: "Code Quality Warning",
    severity: "medium",
    message: `Variable '${declaration.name}' is declared multiple times.`,
    location: {
      line: declaration.line,
      column: declaration.column
    }
  });
});

// Classify unreachable code
analysis.variables?.unreachableCode?.forEach(statement => {
  errors.push({
    category: "Logic Warning",
    severity: "medium",
    message: statement.message,
    location: {
      line: statement.line,
      column: statement.column
    }
  });
});

// Classify suspicious code patterns
analysis.variables?.suspiciousPatterns?.forEach(pattern => {
  errors.push({
    category: "Security / Code Quality Warning",
    severity: pattern.type === "Eval Usage" ? "high" : "medium",
    message: pattern.message,
    location: {
      line: pattern.line,
      column: pattern.column
    }
  });
});

// Classify potential logic mistakes
analysis.variables?.potentialLogicIssues?.forEach(issue => {
  errors.push({
    category: "Logic Warning",
    severity: "medium",
    message: issue.message,
    location: {
      line: issue.line,
      column: issue.column
    }
  });
});

return {
  success: true,
  totalErrors: errors.length,
  summary: {
    high: errors.filter(error => error.severity === "high").length,
    medium: errors.filter(error => error.severity === "medium").length,
    low: errors.filter(error => error.severity === "low").length
  },
  errors
};



 
};

module.exports = { classifyErrors };