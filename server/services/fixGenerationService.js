
const acorn = require("acorn");
const { analyzeVariables } = require("./variableAnalyzer");

const generateFix = (sourceCode) => {
  try {
    if (typeof sourceCode !== "string" || !sourceCode.trim()) {
      return {
        success: false,
        message: "Valid source code is required."
      };
    }

    const analysis = analyzeVariables(sourceCode);

    if (!analysis.success) {
      return {
        success: false,
        message: "Unable to analyze the submitted code."
      };
    }

    let suggestedCode = sourceCode;
    const changes = [];
    const unresolvedIssues = [];

    const ast = acorn.parse(sourceCode, {
      ecmaVersion: "latest",
      sourceType: "script",
      locations: true
    });

    // Collect declared identifiers and their locations.
    const declarations = new Map();
    const parameters = new Map();

    const walk = (node) => {
      if (!node || typeof node !== "object") return;

      if (
        node.type === "FunctionDeclaration" ||
        node.type === "FunctionExpression" ||
        node.type === "ArrowFunctionExpression"
      ) {
        node.params.forEach((parameter) => {
          if (parameter.type === "Identifier") {
            parameters.set(parameter.name, parameter);
          }
        });
      }

      if (
        node.type === "VariableDeclarator" &&
        node.id.type === "Identifier"
      ) {
        declarations.set(node.id.name, node.id);
      }

      if (
        node.type === "FunctionDeclaration" &&
        node.id
      ) {
        declarations.set(node.id.name, node.id);
      }

      Object.keys(node).forEach((key) => {
        if (key === "start" || key === "end") return;

        const value = node[key];

        if (Array.isArray(value)) {
          value.forEach((child) => {
            if (child && typeof child.type === "string") {
              walk(child);
            }
          });
        } else if (value && typeof value.type === "string") {
          walk(value);
        }
      });
    };

    walk(ast);

    // Resolve undefined variables only when a unique, exact
    // function parameter match can be established.
    const replacements = new Map();

    analysis.undefinedVariables.forEach((issue) => {
      const possibleMatch = Array.from(parameters.keys()).filter(
        (parameterName) =>
          parameterName.toLowerCase() === issue.name.toLowerCase() ||
          parameterName.toLowerCase() ===
            `${issue.name.toLowerCase()}value` ||
          parameterName.toLowerCase() ===
            `${issue.name.toLowerCase()}amount`
      );

      if (possibleMatch.length === 1) {
        replacements.set(issue.name, possibleMatch[0]);
      } else {
        unresolvedIssues.push(
          `Undefined variable '${issue.name}' requires manual review.`
        );
      }
    });

    // Apply replacements using exact identifier locations.
    if (replacements.size > 0) {
      const identifiers = [];

      const collectReferences = (node) => {
        if (!node || typeof node !== "object") return;

        if (
          node.type === "Identifier" &&
          replacements.has(node.name)
        ) {
          identifiers.push({
            name: node.name,
            start: node.start,
            end: node.end
          });
        }

        Object.keys(node).forEach((key) => {
          if (key === "start" || key === "end") return;

          const value = node[key];

          if (Array.isArray(value)) {
            value.forEach(collectReferences);
          } else if (value && typeof value.type === "string") {
            collectReferences(value);
          }
        });
      };

      collectReferences(ast);

      identifiers
        .sort((a, b) => b.start - a.start)
        .forEach((identifier) => {
          const replacement = replacements.get(identifier.name);

          suggestedCode =
            suggestedCode.slice(0, identifier.start) +
            replacement +
            suggestedCode.slice(identifier.end);
        });

      replacements.forEach((replacement, original) => {
        changes.push(
          `Replaced undefined variable '${original}' with '${replacement}'.`
        );
      });
    }

    // Validate generated JavaScript.
    acorn.parse(suggestedCode, {
      ecmaVersion: "latest",
      sourceType: "script"
    });

    const updatedAnalysis = analyzeVariables(suggestedCode);

    if (!updatedAnalysis.success) {
      return {
        success: false,
        message: "Generated code could not be analyzed safely."
      };
    }

    return {
      success: true,
      originalCode: sourceCode,
      suggestedCode,
      changes,
      unresolvedIssues,
      changesAvailable: suggestedCode !== sourceCode,
      requiresManualReview: unresolvedIssues.length > 0,
      remainingUndefinedVariables:
        updatedAnalysis.undefinedVariables,
      message:
        changes.length > 0
          ? "A proposed correction was generated. Review it before approval."
          : "No safe automatic correction was identified."
    };
  } catch (error) {
    console.error("Fix generation error:", error);

    return {
      success: false,
      message: error.message || "Unable to generate a proposed fix."
    };
  }
};

module.exports = {
  generateFix
};
