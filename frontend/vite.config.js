import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

function localizeJsxText({ types }) {
  const localizedAttributes = new Set(["aria-label", "alt", "placeholder", "title"]);
  const localizationNames = ["TranslateText", "translateString"];

  function localizeOutputExpression(node) {
    if (types.isStringLiteral(node)) {
      return types.callExpression(types.identifier("translateString"), [types.cloneNode(node)]);
    }
    if (types.isConditionalExpression(node)) {
      return types.conditionalExpression(
        types.cloneNode(node.test, true),
        localizeOutputExpression(node.consequent),
        localizeOutputExpression(node.alternate),
      );
    }
    if (types.isLogicalExpression(node)) {
      return types.logicalExpression(
        node.operator,
        types.cloneNode(node.left, true),
        localizeOutputExpression(node.right),
      );
    }
    return node;
  }

  return {
    visitor: {
      Program: {
        enter(programPath, state) {
          const filename = state.file.opts.filename?.replaceAll("\\", "/") || "";
          const isApplicationSource = filename.includes("/frontend/src/")
            && !filename.endsWith("/LanguageContext.jsx");
          programPath.setData("localizeSource", isApplicationSource);
          programPath.setData("needsLocalizationImport", false);
        },
        exit(programPath) {
          if (!programPath.getData("needsLocalizationImport")) return;

          const existingImport = programPath.node.body.find(
            (node) => node.type === "ImportDeclaration" && node.source.value === "./LanguageContext.jsx",
          );
          if (existingImport) {
            const existingNames = new Set(existingImport.specifiers.map((item) => item.imported?.name));
            for (const name of localizationNames) {
              if (!existingNames.has(name)) {
                existingImport.specifiers.push(
                  types.importSpecifier(types.identifier(name), types.identifier(name)),
                );
              }
            }
            return;
          }

          programPath.unshiftContainer(
            "body",
            types.importDeclaration(
              localizationNames.map((name) =>
                types.importSpecifier(types.identifier(name), types.identifier(name)),
              ),
              types.stringLiteral("./LanguageContext.jsx"),
            ),
          );
        },
      },
      JSXText(textPath) {
        const programPath = textPath.findParent((parent) => parent.isProgram());
        if (!programPath?.getData("localizeSource")) return;

        const rawText = textPath.node.value;
        const normalizedText = rawText.includes("\n")
          ? rawText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).join(" ")
          : rawText.replace(/\s+/g, " ");
        if (!normalizedText.trim() || !/[A-Za-z]/.test(normalizedText)) return;

        programPath.setData("needsLocalizationImport", true);
        textPath.replaceWith(
          types.jsxExpressionContainer(
            types.jsxElement(
              types.jsxOpeningElement(
                types.jsxIdentifier("TranslateText"),
                [types.jsxAttribute(types.jsxIdentifier("value"), types.stringLiteral(normalizedText))],
                true,
              ),
              null,
              [],
            ),
          ),
        );
      },
      JSXExpressionContainer(expressionPath) {
        const programPath = expressionPath.findParent((parent) => parent.isProgram());
        if (!programPath?.getData("localizeSource")) return;

        const localizedExpression = localizeOutputExpression(expressionPath.node.expression);
        if (localizedExpression === expressionPath.node.expression) return;

        programPath.setData("needsLocalizationImport", true);
        expressionPath.node.expression = localizedExpression;
      },
      JSXAttribute(attributePath) {
        const programPath = attributePath.findParent((parent) => parent.isProgram());
        if (!programPath?.getData("localizeSource")) return;

        const name = attributePath.node.name.name;
        const value = attributePath.node.value;
        if (!localizedAttributes.has(name) || value?.type !== "StringLiteral" || !/[A-Za-z]/.test(value.value)) return;

        programPath.setData("needsLocalizationImport", true);
        attributePath.node.value = types.jsxExpressionContainer(
          types.callExpression(types.identifier("translateString"), [types.stringLiteral(value.value)]),
        );
      },
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [react({ babel: { plugins: [localizeJsxText] } })],
    server: {
      proxy: {
        "/api": {
          target: env.VITE_API_PROXY_TARGET || "http://localhost:3001",
          changeOrigin: true,
        },
      },
    },
  };
});
