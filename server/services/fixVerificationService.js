
const acorn = require("acorn");

const verifyFix = (originalCode, fixedCode) => {
  try {
    if (
      typeof originalCode !== "string" ||
      typeof fixedCode !== "string" ||
      !originalCode.trim() ||
      !fixedCode.trim()
    ) {
      return {
        success: false,
        verified: false,
        message: "Original code and fixed code are required."
      };
    }

    acorn.parse(fixedCode, {
      ecmaVersion: "latest",
      sourceType: "script"
    });

    return {
      success: true,
      verified: true,
      syntaxValid: true,
      originalCode,
      fixedCode,
      message: "The fixed code passed JavaScript syntax verification.",
      status: "Verification passed."
    };

  } catch (error) {
    return {
      success: true,
      verified: false,
      syntaxValid: false,
      error: error.message,
      message: "The fixed code contains a syntax error.",
      status: "Verification failed."
    };
  }
};

module.exports = {
  verifyFix
};
