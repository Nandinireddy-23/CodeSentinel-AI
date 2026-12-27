
const acorn = require("acorn");
const eslintScope = require("eslint-scope");

const analyzeVariables = (code) => {
  try {
    const ast = acorn.parse(code, {
      ecmaVersion: "latest",
      sourceType: "script",
      locations: true,
      ranges: true
    });

    const scopeManager = eslintScope.analyze(ast, {
      ecmaVersion: 2022,
      sourceType: "script",
      optimistic: true,
      ignoreEval: true
    });

    const builtIns = new Set([
      "console", "Math", "JSON", "Date", "Array",
      "Object", "String", "Number", "Boolean",
      "Promise", "Error", "Map", "Set", "Symbol",
      "RegExp", "Infinity", "NaN", "undefined",
      "globalThis", "parseInt", "parseFloat", "isNaN",
      "setTimeout", "setInterval", "clearTimeout",
      "clearInterval", "eval"
    ]);

    const globalScope = scopeManager.globalScope;

    // Detect undefined variables.
    const undefinedVariables = globalScope.through
      .filter(reference => !builtIns.has(reference.identifier.name))
      .map(reference => ({
        name: reference.identifier.name,
        line: reference.identifier.loc.start.line,
        column: reference.identifier.loc.start.column
      }));

    const uniqueUndefinedVariables = Array.from(
      new Map(
        undefinedVariables.map(variable => [
          `${variable.name}-${variable.line}-${variable.column}`,
          variable
        ])
      ).values()
    );

    // Initialize analysis result collections.
    const unusedVariables = [];
    const unusedFunctions = [];
    const duplicateDeclarations = [];
    const unreachableCode = [];
    const suspiciousPatterns = [];
    const potentialLogicIssues = [];

    // Map each identifier to its actual variable scope.
    // This prevents same-named variables in different scopes
    // from being treated as the same variable.
    const variableByIdentifier = new WeakMap();

    scopeManager.scopes.forEach(scope => {
      scope.variables.forEach(variable => {
        variable.identifiers.forEach(identifier => {
          variableByIdentifier.set(identifier, variable);
        });

        variable.references.forEach(reference => {
          variableByIdentifier.set(reference.identifier, variable);
        });
      });
    });

    // Track variables initialized or assigned to zero.
    const zeroInitializedVariables = new Set();
    const zeroAssignedVariables = new Set();

    // Detect contradictory conditions and potential division by zero.
    const detectPotentialLogicIssues = (node) => {
      if (!node || typeof node !== "object") return;

      // Track variables reassigned to zero or another value.
      if (
        node.type === "AssignmentExpression" &&
        node.left.type === "Identifier"
      ) {
        const variable = variableByIdentifier.get(node.left);

        if (variable) {
          if (
            node.right.type === "Literal" &&
            node.right.value === 0
          ) {
            zeroAssignedVariables.add(variable);
            zeroInitializedVariables.delete(variable);
          } else {
            zeroAssignedVariables.delete(variable);
            zeroInitializedVariables.delete(variable);
          }
        }
      }

      // Track variables initialized directly to zero.
      if (
        node.type === "VariableDeclarator" &&
        node.id.type === "Identifier" &&
        node.init &&
        node.init.type === "Literal" &&
        node.init.value === 0
      ) {
        const variable = variableByIdentifier.get(node.id);

        if (variable) {
          zeroInitializedVariables.add(variable);
        }
      }

      // Detect division or modulo by zero.
      if (
        node.type === "BinaryExpression" &&
        (node.operator === "/" || node.operator === "%") &&
        (
          (
            node.right.type === "Literal" &&
            node.right.value === 0
          ) ||
          (
            node.right.type === "Identifier" &&
            (() => {
              const variable = variableByIdentifier.get(node.right);

              return variable && (
                zeroInitializedVariables.has(variable) ||
                zeroAssignedVariables.has(variable)
              );
            })()
          )
        )
      ) {
        potentialLogicIssues.push({
          type: "Division by Zero",
          line: node.loc.start.line,
          column: node.loc.start.column,
          severity: "warning",
          message: "Division or modulo by zero may produce an invalid result."
        });
      }

      // Detect contradictory numeric conditions.
      if (
        node.type === "LogicalExpression" &&
        node.operator === "&&"
      ) {
        const left = node.left;
        const right = node.right;

        if (
          left.type === "BinaryExpression" &&
          right.type === "BinaryExpression" &&
          left.left.type === "Identifier" &&
          right.left.type === "Identifier" &&
          left.left.name === right.left.name &&
          left.right.type === "Literal" &&
          right.right.type === "Literal"
        ) {
          const lowerOperators = [">", ">="];
          const upperOperators = ["<", "<="];

          let lowerCondition = left;
          let upperCondition = right;

          if (
            upperOperators.includes(left.operator) &&
            lowerOperators.includes(right.operator)
          ) {
            lowerCondition = right;
            upperCondition = left;
          }

          if (
            lowerOperators.includes(lowerCondition.operator) &&
            upperOperators.includes(upperCondition.operator)
          ) {
            const lowerValue = lowerCondition.right.value;
            const upperValue = upperCondition.right.value;

            if (
              typeof lowerValue === "number" &&
              typeof upperValue === "number" &&
              (
                lowerValue > upperValue ||
                (
                  lowerValue === upperValue &&
                  (
                    lowerCondition.operator === ">" ||
                    upperCondition.operator === "<"
                  )
                )
              )
            ) {
              potentialLogicIssues.push({
                type: "Contradictory Conditions",
                variable: left.left.name,
                line: node.loc.start.line,
                column: node.loc.start.column,
                severity: "warning",
                message: "These conditions cannot both be true."
              });
            }
          }
        }
      }

      // Visit child nodes.
      Object.keys(node).forEach(key => {
        const child = node[key];

        if (Array.isArray(child)) {
          child.forEach(item => {
            if (item && item.type) {
              detectPotentialLogicIssues(item);
            }
          });
        } else if (child && child.type) {
          detectPotentialLogicIssues(child);
        }
      });
    };

    // Detect suspicious JavaScript patterns.
    const detectSuspiciousPatterns = (node, insideCondition = false) => {
      if (!node || typeof node !== "object") return;

      // Detect loose equality.
      if (
        node.type === "BinaryExpression" &&
        (node.operator === "==" || node.operator === "!=")
      ) {
        suspiciousPatterns.push({
          type: "Loose Equality",
          line: node.loc.start.line,
          column: node.loc.start.column,
          severity: "warning",
          message: "Consider using strict equality (=== or !==)."
        });
      }

      // Detect assignment inside conditions.
      if (
        insideCondition &&
        node.type === "AssignmentExpression"
      ) {
        suspiciousPatterns.push({
          type: "Assignment in Condition",
          line: node.loc.start.line,
          column: node.loc.start.column,
          severity: "warning",
          message: "Assignment inside a condition may be unintended."
        });
      }

      // Detect empty catch blocks.
      if (
        node.type === "CatchClause" &&
        node.body.body.length === 0
      ) {
        suspiciousPatterns.push({
          type: "Empty Catch Block",
          line: node.loc.start.line,
          column: node.loc.start.column,
          severity: "warning",
          message: "This catch block does not handle the error."
        });
      }

      // Detect eval() usage.
      if (
        node.type === "CallExpression" &&
        node.callee.type === "Identifier" &&
        node.callee.name === "eval"
      ) {
        suspiciousPatterns.push({
          type: "Eval Usage",
          line: node.loc.start.line,
          column: node.loc.start.column,
          severity: "warning",
          message: "Using eval() can introduce security risks."
        });
      }

      // Visit child nodes.
      Object.keys(node).forEach(key => {
        const child = node[key];

        if (Array.isArray(child)) {
          child.forEach(item =>
            detectSuspiciousPatterns(
              item,
              insideCondition || key === "test"
            )
          );
        } else if (child && typeof child === "object" && child.type) {
          detectSuspiciousPatterns(
            child,
            insideCondition || key === "test"
          );
        }
      });
    };

    // Detect unreachable statements after return or throw.
    const checkUnreachableCode = (statements) => {
      let hasTerminated = false;

      statements.forEach(statement => {
        if (hasTerminated) {
          unreachableCode.push({
            type: statement.type,
            line: statement.loc.start.line,
            column: statement.loc.start.column,
            message: "This statement may be unreachable."
          });
          return;
        }

        if (
          statement.type === "ReturnStatement" ||
          statement.type === "ThrowStatement"
        ) {
          hasTerminated = true;
        }

        if (statement.type === "BlockStatement") {
          checkUnreachableCode(statement.body);
        }

        if (
          statement.type === "IfStatement" &&
          statement.consequent.type === "BlockStatement"
        ) {
          checkUnreachableCode(statement.consequent.body);
        }
      });
    };

    // Run unreachable code detection.
    ast.body.forEach(node => {
      if (node.type === "FunctionDeclaration" && node.body) {
        checkUnreachableCode(node.body.body);
      }
    });

    // Run suspicious pattern detection.
    detectSuspiciousPatterns(ast);

    // Run potential logic mistake detection.
    detectPotentialLogicIssues(ast);

    // Detect repeated var declarations in the same scope.
    scopeManager.scopes.forEach(scope => {
      scope.variables.forEach(variable => {
        const varDefinitions = variable.defs.filter(
          definition =>
            definition.type === "Variable" &&
            definition.parent?.kind === "var"
        );

        if (varDefinitions.length > 1) {
          varDefinitions.slice(1).forEach(definition => {
            duplicateDeclarations.push({
              name: variable.name,
              line: definition.name.loc.start.line,
              column: definition.name.loc.start.column,
              type: "Repeated var declaration",
              severity: "warning"
            });
          });
        }
      });
    });

    // Detect unused functions.
    ast.body.forEach(node => {
      if (node.type === "FunctionDeclaration" && node.id) {
        const functionName = node.id.name;

        const isCalled = scopeManager.scopes.some(scope =>
          scope.references.some(reference =>
            reference.identifier.name === functionName &&
            reference.isRead()
          )
        );

        if (!isCalled) {
          unusedFunctions.push({
            name: functionName,
            line: node.id.loc.start.line,
            column: node.id.loc.start.column
          });
        }
      }
    });

    // Detect unused variables.
    scopeManager.scopes.forEach(scope => {
      scope.variables.forEach(variable => {
        const isUnused = variable.references.every(
          reference => !reference.isRead()
        );

        if (
          isUnused &&
          variable.defs.length > 0 &&
          variable.defs[0].name &&
          variable.defs[0].type !== "FunctionName"
        ) {
          const definition = variable.defs[0];

          unusedVariables.push({
            name: variable.name,
            line: definition.name.loc.start.line,
            column: definition.name.loc.start.column
          });
        }
      });
    });

    // Return all analysis results.
    return {
      success: true,
      undefinedVariables: uniqueUndefinedVariables,
      undefinedCount: uniqueUndefinedVariables.length,
      unusedVariables,
      unusedCount: unusedVariables.length,
      unusedFunctions,
      unusedFunctionCount: unusedFunctions.length,
      duplicateDeclarations,
      duplicateDeclarationCount: duplicateDeclarations.length,
      unreachableCode,
      unreachableCodeCount: unreachableCode.length,
      suspiciousPatterns,
      suspiciousPatternCount: suspiciousPatterns.length,
      potentialLogicIssues,
      potentialLogicIssueCount: potentialLogicIssues.length
    };

  } catch (error) {
    console.error("Variable analysis error:", error.stack);

    return {
      success: false,
      undefinedVariables: [],
      undefinedCount: 0,
      unusedVariables: [],
      unusedCount: 0,
      message: error.message
    };
  }
};

module.exports = { analyzeVariables };
