const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const sourcePath = path.join(__dirname, "../client/locale.ts");
const source = fs.readFileSync(sourcePath, "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2020,
  },
});
const localeModule = {};
new Function("exports", "require", outputText)(localeModule, () => ({
  defineTranslations: (definition) => definition,
  useTranslation: () => ({ locale: "en" }),
}));

test("Paseo locales select Simplified Chinese only for Chinese tags", () => {
  for (const locale of ["zh", "zh-CN", "zh-Hans", "ZH-tw"]) {
    assert.equal(localeModule.resolveNotifyLocale(locale), "zh-CN", locale);
  }
  for (const locale of ["en", "en-US", "ja", "fr", "", " not-a-locale "]) {
    assert.equal(localeModule.resolveNotifyLocale(locale), "en", locale);
  }
});

test("visible CJK strings in plugin screens have an English counterpart", () => {
  for (const file of [
    "../client/settings-screen.tsx",
    "../client/notifications-screen.tsx",
    "../index.client.tsx",
  ]) {
    const filename = path.join(__dirname, file);
    const text = fs.readFileSync(filename, "utf8");
    const sourceFile = ts.createSourceFile(
      filename,
      text,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const untranslated = [];
    const visit = (node) => {
      if (
        (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) &&
        /[\u3400-\u9fff]/u.test(node.text) &&
        node.text !== "未命名工作区"
      ) {
        let current = node.parent;
        let localized = false;
        while (current) {
          if (
            ts.isCallExpression(current) &&
            ts.isIdentifier(current.expression) &&
            current.expression.text === "notifyText"
          ) {
            localized = true;
            break;
          }
          current = current.parent;
        }
        if (!localized) untranslated.push(node.text);
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
    assert.deepEqual(untranslated, [], `${file} has untranslated interface strings`);
  }
});

test("registered navigation messages include English and Simplified Chinese", () => {
  assert.equal(localeModule.pluginMessages.resources.en.history, "Notification history");
  assert.equal(localeModule.pluginMessages.resources.en.openHistory, "Open notification history");
  for (const locale of ["zh-CN", "zh", "zh-Hans", "zh-Hant"]) {
    assert.equal(localeModule.pluginMessages.resources[locale].history, "通知记录");
    assert.equal(localeModule.pluginMessages.resources[locale].openHistory, "打开通知记录");
  }
});
