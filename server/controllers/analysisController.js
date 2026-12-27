
const { analyzeSyntax } = require("../services/syntaxAnalyzer");
const { analyzeVariables } = require("../services/variableAnalyzer");
const { classifyErrors } = require("../services/errorClassifier");
const { explainError } = require("../services/errorExplanationService");
const { analyzeRootCause } = require("../services/rootCauseAnalysisService");
const { generateDebuggingPlan } = require("../services/debuggingEngine");
const { generateFixRecommendation } = require("../services/fixRecommendationService");



const analyzeCode = async (req, res) => {
  try {
    const { code, language } = req.body;

    // Validate submitted code
    if (!code || typeof code !== "string" || !code.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide code for analysis."
      });
    }

    const selectedLanguage = language || "javascript";

    // JavaScript syntax analysis
    // JavaScript syntax and variable analysis
if (selectedLanguage.toLowerCase() === "javascript") {
  const syntaxResult = analyzeSyntax(code);

  // Stop further analysis if syntax errors exist
  // Stop further analysis if syntax errors exist
if (syntaxResult.hasError) {
  return res.status(200).json({
    success: true,
    message: "Code analysis completed.",
    analysis: {
      language: selectedLanguage,
      characters: code.length,
      syntax: syntaxResult,
      variables: {
        success: false,
        undefinedVariables: [],
        count: 0,
        message: "Variable analysis skipped due to syntax errors."
      },
      classification: classifyErrors({
        syntax: syntaxResult,
        variables: {
          undefinedVariables: []
        }
      })
    }
  });
}
  


  // Analyze undefined variables
  const variableResult = analyzeVariables(code);
  

const classificationResult = classifyErrors({
  syntax: syntaxResult,
  variables: variableResult
});

const explanationResults = classificationResult.errors.map(error =>
  explainError(error)
);

const rootCauseResults = classificationResult.errors.map(error =>
  analyzeRootCause(error)
);

const debuggingPlans = classificationResult.errors.map((error, index) =>
  generateDebuggingPlan(
    error,
    explanationResults[index],
    rootCauseResults[index]
  )
);

const fixRecommendations = classificationResult.errors.map(error =>
  generateFixRecommendation(error, code)
);
 

  return res.status(200).json({
    success: true,
    message: "Code analysis completed.",
    analysis: {
      language: selectedLanguage,
      characters: code.length,
      syntax: syntaxResult,
      variables: variableResult,
      classification: classificationResult,
      explanations: explanationResults,
      rootCauses: rootCauseResults,
      debuggingPlans: debuggingPlans,
      fixRecommendations: fixRecommendations

    }
  });
}

    // Other languages are not supported yet
    return res.status(400).json({
      success: false,
      message: `Syntax analysis for ${selectedLanguage} is not supported yet.`
    });
  } catch (error) {
    console.error("Analysis error:", error);

    return res.status(500).json({
      success: false,
      message: "An internal server error occurred."
    });
  }
};

module.exports = { analyzeCode };