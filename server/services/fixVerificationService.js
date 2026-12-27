
const acorn = require("acorn");

const parseCode = (code) => {
  return acorn.parse(code, {
    ecmaVersion: "latest",
    sourceType: "script"
  });
};

const getAnalysis = (code) => {
  const ast = parseCode(code);

  const declarations = new Map();
  const references = [];
  const functionParameters = [];

  const walk = (node, parent = null, scope = []) => {
    if (!node || typeof node !== "object") return;

    if (node.type === "VariableDeclaration") {
      node.declarations.forEach((declaration) => {
        if (declaration.id.type === "Identifier") {
          declarations.set(declaration.id.name, {
            name: declaration.id.name,
            start: declaration.start,
            end: declaration.end,
            initializer: declaration.init
          });
        }
      });
    }

    if (node.type === "FunctionDeclaration" && node.id) {
      declarations.set(node.id.name, {
        name: node.id.name,
        start: node.start,
        end: node.end,
        function: true
      });
    }

    if (node.type === "FunctionExpression" ||
        node.type === "ArrowFunctionExpression" ||
        node.type === "FunctionDeclaration") {
      node.params.forEach((param) => {
        if (param.type === "Identifier") {
          functionParameters.push({
            name: param.name,
            start: param.start,
            end: param.end
          });
        }
      });
    }

    if (
      node.type === "Identifier" &&
      parent &&
      !(
        (parent.type === "VariableDeclarator" && parent.id === node) ||
        (parent.type === "FunctionDeclaration" && parent.id === node) ||
        (parent.type === "FunctionExpression" && parent.id === node) ||
        (parent.type === "MemberExpression" &&
          parent.property === node &&
          !parent.computed) ||
        (parent.type === "Property" &&
          parent.key === node &&
          !parent.computed &&
          !parent.shorthand) ||
        (parent.type === "LabeledStatement" && parent.label === node) ||
        (parent.type === "BreakStatement" && parent.label === node) ||
        (parent.type === "ContinueStatement" && parent.label === node)
      )
    ) {
      references.push({
        name: node.name,
        start: node.start,
        end: node.end,
        write:
          parent.type === "AssignmentExpression" &&
          parent.left === node
      });
    }

    Object.keys(node).forEach((key) => {
      if (key === "start" || key === "end") return;

      const value = node[key];

      if (Array.isArray(value)) {
        value.forEach((child) => {
          if (child && typeof child.type === "string") {
            walk(child, node, scope);
          }
        });
      } else if (value && typeof value.type === "string") {
        walk(value, node, scope);
      }
    });
  };

  walk(ast);

  const undefinedVariables = references.filter(
    (reference) =>
      !declarations.has(reference.name) &&
      !functionParameters.some(
        (parameter) => parameter.name === reference.name
      ) &&
      ![
        "console",
        "Math",
        "JSON",
        "Array",
        "Object",
        "String",
        "Number",
        "Boolean",
        "Date",
        "Error",
        "Promise",
        "Set",
        "Map",
        "RegExp",
        "undefined",
        "NaN",
        "Infinity",
        "parseInt",
        "parseFloat",
        "isNaN",
        "require",
        "module",
        "exports",
        "process",
        "Buffer",
        "setTimeout",
        "setInterval",
        "clearTimeout",
        "clearInterval"
      ].includes(reference.name)
  );

  const unusedVariables = Array.from(declarations.values()).filter(
    (declaration) =>
      !declaration.function &&
      !references.some(
        (reference) => reference.name === declaration.name
      )
  );

  return {
    undefinedVariables,
    unusedVariables
  };
};

const generateSafeFix = (originalCode, recommendations = []) => {
  try {
    if (typeof originalCode !== "string" || !originalCode.trim()) {
      return {
        success: false,
        message: "Valid original code is required."
      };
    }

    const analysis = getAnalysis(originalCode);
    let fixedCode = originalCode;
    const changes = [];

    // Replace an undefined identifier with a matching function parameter
    // only when the recommendation explicitly identifies that parameter.
    analysis.undefinedVariables.forEach((item) => {
      const recommendationText = recommendations
        .map((recommendation) =>
          typeof recommendation === "string"
            ? recommendation
            : `${recommendation.recommendation || ""} ${
                recommendation.suggestedFix || ""
              }`
        )
        .join(" ")
        .toLowerCase();

      const candidate = analysis.undefinedVariables.length === 1
        ? item.name
        : null;

      if (!candidate) return;

      // Conservative correction: do not invent a variable value.
      // The developer must provide the correct replacement.
    });

    // Remove unused variable declarations only when their declarations
    // are simple and do not contain initializers with side effects.
    const ast = parseCode(originalCode);
    const removableRanges = [];

    const visit = (node) => {
      if (!node || typeof node !== "object") return;

      if (node.type === "VariableDeclaration") {
        node.declarations.forEach((declaration) => {
          if (
            declaration.id.type === "Identifier" &&
            !declaration.init &&
            analysis.unusedVariables.some(
              (item) => item.name === declaration.id.name
            )
          ) {
            removableRanges.push({
              start: declaration.start,
              end: declaration.end
            });
          }
        });
      }

      Object.keys(node).forEach((key) => {
        if (key === "start" || key === "end") return;

        const value = node[key];

        if (Array.isArray(value)) {
          value.forEach(visit);
        } else if (value && typeof value.type === "string") {
          visit(value);
        }
      });
    };

    visit(ast);

    removableRanges
      .sort((a, b) => b.start - a.start)
      .forEach((range) => {
        fixedCode =
          fixedCode.slice(0, range.start) +
          fixedCode.slice(range.end);

        changes.push("Removed an unused declaration.");
      });

    return {
      success: true,
      originalCode,
      suggestedCode: fixedCode,
      changes,
      requiresManualReview: analysis.undefinedVariables.length > 0,
      unresolvedIssues: analysis.undefinedVariables.map(
        (item) => `Undefined variable: ${item.name}`
      ),
      message:
        analysis.undefinedVariables.length > 0
          ? "Some issues require manual correction. Review the proposed code."
          : "A safe correction preview was generated."
    };
  } catch (error) {
    return {
      success: false,
      message: error.message
    };
  }
};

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

    if (originalCode.trim() === fixedCode.trim()) {
      return {
        success: true,
        verified: false,
        syntaxValid: null,
        issuesResolved: false,
        message: "Verification rejected: proposed code is unchanged.",
        status: "Verification failed."
      };
    }

    parseCode(fixedCode);

    const originalAnalysis = getAnalysis(originalCode);
    const fixedAnalysis = getAnalysis(fixedCode);

    const remainingUndefined = fixedAnalysis.undefinedVariables;
    const remainingUnused = fixedAnalysis.unusedVariables;

    const resolvedUndefined =
      originalAnalysis.undefinedVariables.filter(
        (item) =>
          !remainingUndefined.some(
            (remaining) => remaining.name === item.name
          )
      );

    const resolvedUnused =
      originalAnalysis.unusedVariables.filter(
        (item) =>
          !remainingUnused.some(
            (remaining) => remaining.name === item.name
          )
      );

    const issuesResolved =
      remainingUndefined.length === 0 &&
      remainingUnused.length === 0;

    return {
      success: true,
      verified: issuesResolved,
      syntaxValid: true,
      issuesResolved,
      resolvedIssues: [
        ...resolvedUndefined.map(
          (item) => `Resolved undefined variable: ${item.name}`
        ),
        ...resolvedUnused.map(
          (item) => `Resolved unused variable: ${item.name}`
        )
      ],
      remainingIssues: [
        ...remainingUndefined.map(
          (item) => `Undefined variable: ${item.name}`
        ),
        ...remainingUnused.map(
          (item) => `Unused variable: ${item.name}`
        )
      ],
      originalCode,
      fixedCode,
      message: issuesResolved
        ? "Syntax and supported static checks passed."
        : "Syntax is valid, but some code issues remain.",
      status: issuesResolved
        ? "Verification passed."
        : "Verification incomplete."
    };
  } catch (error) {
    return {
      success: true,
      verified: false,
      syntaxValid: false,
      issuesResolved: false,
      error: error.message,
      message: "The fixed code contains a syntax error.",
      status: "Verification failed."
    };
  }
};

module.exports = {
  verifyFix,
  generateSafeFix
};
