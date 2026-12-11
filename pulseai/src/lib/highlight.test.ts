import { describe, expect, it } from "vitest";
import { toCodeLines, tokenize } from "./highlight";

describe("syntax highlighter", () => {
  it("preserves every source character", () => {
    const source = `SELECT count(*)\nFROM query_logs\nWHERE status = 'error'; -- hot path`;
    const tokens = tokenize(source, "sql");
    expect(tokens.map((token) => token.text).join("")).toBe(source);
  });

  it("classifies SQL comments, strings, numbers, and keywords", () => {
    const tokens = tokenize(
      `-- inspect\nCREATE INDEX idx ON query_logs (status)\nLIMIT 25;`,
      "sql",
    );
    expect(tokens.some((token) => token.kind === "comment")).toBe(true);
    expect(tokens.some((token) => token.kind === "keyword")).toBe(true);
    expect(tokens.some((token) => token.kind === "number")).toBe(true);

    const stringTokens = tokenize("SELECT 'active';", "sql");
    expect(stringTokens.some((token) => token.kind === "string")).toBe(true);
  });

  it("classifies TypeScript keywords, types, and calls", () => {
    const tokens = tokenize(
      `import { defineConfig } from "vite";\nconst count: number = 2;\ndefineConfig({ server: { port: count } });`,
      "ts",
    );
    expect(tokens.some((token) => token.kind === "keyword" && token.text === "import")).toBe(true);
    expect(tokens.some((token) => token.kind === "type" && token.text === "number")).toBe(true);
    expect(tokens.some((token) => token.kind === "function" && token.text === "defineConfig")).toBe(
      true,
    );
  });

  it("keeps line numbers aligned with the source", () => {
    const lines = toCodeLines("SELECT 1;\n\nSELECT 2;", "sql");
    expect(lines).toHaveLength(3);
    expect(lines.map((line) => line.number)).toEqual([1, 2, 3]);
    expect(lines[1]?.tokens).toHaveLength(0);
  });
});
