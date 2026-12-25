import { type MessageFormatElement, parse, TYPE } from "@formatjs/icu-messageformat-parser";
import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";

import en from "../../messages/en.json";
import ja from "../../messages/ja.json";

function flatten(tree: Record<string, unknown>, prefix = ""): Record<string, string> {
  return Object.fromEntries(
    Object.entries(tree).flatMap(([key, value]) => {
      const path = prefix ? `${prefix}.${key}` : key;
      return typeof value === "string"
        ? [[path, value]]
        : Object.entries(flatten(value as Record<string, unknown>, path));
    }),
  );
}

// ICU の引用符で囲まれたコード例は変数として数えません。
function signature(elements: MessageFormatElement[]): string[] {
  const args = new Set<string>();
  function visit(nodes: MessageFormatElement[]) {
    for (const node of nodes) {
      if (node.type === TYPE.literal || node.type === TYPE.pound) continue;
      args.add(`${node.type}:${node.value}`);
      if (node.type === TYPE.tag) visit(node.children);
      if (node.type === TYPE.select || node.type === TYPE.plural) {
        for (const option of Object.values(node.options)) visit(option.value);
      }
    }
  }
  visit(elements);
  return [...args].sort();
}

describe("Japanese catalog", () => {
  const japanese = flatten(ja);
  const english = flatten(en);

  it("preserves all keys and ICU variables, types and rich-text tags", () => {
    expect(Object.keys(japanese).sort()).toEqual(Object.keys(english).sort());
    for (const [key, value] of Object.entries(japanese)) {
      expect(value.trim(), key).not.toBe("");
      expect(value, key).not.toMatch(/[\uFFFD가-힣]/);
      // Tool descriptions contain literal JSON and are intentionally read with t.raw.
      if (
        key.startsWith("builtinTools.") ||
        key.startsWith("threatIntel.imports.placeholderByFormat.") ||
        key === "threatIntel.imports.stixPlaceholder"
      )
        continue;
      expect(signature(parse(value)), key).toEqual(signature(parse(english[key])));
    }
  });

  it("localizes every built-in tool, rule and asset note", () => {
    for (const namespace of ["builtinTools", "builtinRules", "builtinAssetNotes"] as const) {
      for (const [key, value] of Object.entries(ja[namespace])) {
        expect(value, `${namespace}.${key}`).not.toBe(en[namespace][key as keyof (typeof en)[typeof namespace]]);
        expect(value, `${namespace}.${key}`).toMatch(/[ぁ-んァ-ン一-龯]/);
      }
    }
  });

  it("formats Japanese plurals and rich text while preserving raw tool examples", () => {
    const errors: unknown[] = [];
    const t = createTranslator({ locale: "ja", messages: ja, onError: (error) => errors.push(error) });
    expect(t("tasksPage.archiveDialog.title", { count: 1 })).toBe("タスクをアーカイブしますか?");
    expect(t("tasksPage.archiveDialog.title", { count: 3 })).toBe("3件のタスクをアーカイブしますか?");
    expect(t.rich("assets.totalAssets", { count: 2, n: (chunks) => chunks })).toBe("合計 2 件");
    expect(t.raw("builtinTools.insert_assets")).toContain("{results:[{index,id,type}], errors:[{index,error}]}");
    expect(errors).toEqual([]);
  });
});
