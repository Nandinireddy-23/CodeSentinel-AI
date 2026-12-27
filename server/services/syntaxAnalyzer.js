
const acorn = require("acorn");

const analyzeSyntax = (code) => {
  try {
    // Parse JavaScript without executing it
    acorn.parse(code, {
      ecmaVersion: "latest",
      sourceType: "script",
      locations: true
    });

    return {
      success: true,
      hasError: false,
      errorType: null,
      message: "No JavaScript syntax errors detected.",
      location: null
    };

  } catch (error) {
    return {
      success: true,
      hasError: true,
      errorType: "Syntax Error",
      message: error.message,
      location: {
        line: error.loc?.line || null,
        column: error.loc?.column ?? null
      }
    };
  }
};

module.exports = { analyzeSyntax };
