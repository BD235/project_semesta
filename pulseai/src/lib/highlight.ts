export type SyntaxLanguage = "sql" | "ts";

export type SyntaxTokenKind =
  | "plain"
  | "keyword"
  | "function"
  | "type"
  | "string"
  | "number"
  | "comment"
  | "operator";

export interface SyntaxToken {
  readonly text: string;
  readonly kind: SyntaxTokenKind;
}

export interface CodeLine {
  readonly number: number;
  readonly tokens: ReadonlyArray<SyntaxToken>;
}

const SQL_KEYWORDS = new Set([
  "ALL",
  "ALTER",
  "ANALYZE",
  "AND",
  "AS",
  "ASC",
  "BEGIN",
  "BETWEEN",
  "BY",
  "CASCADE",
  "CASE",
  "CAST",
  "COLUMN",
  "COMMIT",
  "CONCURRENTLY",
  "CONFLICT",
  "CONSTRAINT",
  "CREATE",
  "CROSS",
  "DEFAULT",
  "DELETE",
  "DESC",
  "DISTINCT",
  "DO",
  "DROP",
  "ELSE",
  "END",
  "EXISTS",
  "EXPLAIN",
  "FALSE",
  "FILTER",
  "FIRST",
  "FROM",
  "FULL",
  "GROUP",
  "HAVING",
  "IF",
  "IN",
  "INDEX",
  "INNER",
  "INSERT",
  "INTERVAL",
  "INTO",
  "IS",
  "JOIN",
  "KEY",
  "LAST",
  "LATERAL",
  "LEFT",
  "LIKE",
  "LIMIT",
  "NOT",
  "NOTHING",
  "NULL",
  "NULLS",
  "ON",
  "OR",
  "ORDER",
  "OUTER",
  "OVER",
  "PARTITION",
  "PRIMARY",
  "RECURSIVE",
  "REFERENCES",
  "RETURNING",
  "RIGHT",
  "ROLLBACK",
  "SET",
  "TABLE",
  "THEN",
  "TRUE",
  "TYPE",
  "UNION",
  "UPDATE",
  "USING",
  "VALUES",
  "WHEN",
  "WHERE",
  "WINDOW",
  "WITH",
]);

const SQL_FUNCTIONS = new Set([
  "AVG",
  "COALESCE",
  "COUNT",
  "DATE_TRUNC",
  "GREATEST",
  "LEAST",
  "MAX",
  "MIN",
  "NOW",
  "ROW_NUMBER",
  "SUM",
]);

const TS_KEYWORDS = new Set([
  "as",
  "async",
  "await",
  "break",
  "case",
  "catch",
  "class",
  "const",
  "continue",
  "declare",
  "default",
  "else",
  "export",
  "extends",
  "false",
  "finally",
  "for",
  "from",
  "function",
  "if",
  "implements",
  "import",
  "in",
  "interface",
  "keyof",
  "let",
  "new",
  "null",
  "of",
  "private",
  "protected",
  "public",
  "readonly",
  "return",
  "satisfies",
  "switch",
  "this",
  "throw",
  "true",
  "try",
  "type",
  "typeof",
  "undefined",
  "var",
  "void",
  "while",
]);

const TS_TYPES = new Set([
  "boolean",
  "never",
  "number",
  "Promise",
  "Readonly",
  "ReadonlyArray",
  "Record",
  "string",
  "unknown",
  "void",
]);

const SQL_PATTERN =
  /(--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|"(?:""|[^"])*"|\b\d+(?:\.\d+)?\b|[A-Za-z_][A-Za-z0-9_]*|\s+|::|->>|->|>=|<=|<>|!=|[-+*/%=<>()[\]{},.;:])/g;

const TS_PATTERN =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|'(?:\\'|[^'])*'|"(?:\\"|[^"])*"|`(?:\\`|[^`])*`|\b\d+(?:\.\d+)?\b|[A-Za-z_$][A-Za-z0-9_$]*|\s+|=>|===|!==|&&|\|\||\?\?|[-+*/%=<>!?&|()[\]{},.;:])/g;

function classifyWord(word: string, language: SyntaxLanguage, next: string): SyntaxTokenKind {
  if (language === "sql") {
    const upper = word.toUpperCase();
    if (SQL_FUNCTIONS.has(upper)) return "function";
    if (SQL_KEYWORDS.has(upper)) return "keyword";
    return next === "(" ? "function" : "plain";
  }

  if (TS_TYPES.has(word)) return "type";
  if (TS_KEYWORDS.has(word)) return "keyword";
  return next === "(" ? "function" : "plain";
}

function classify(text: string, language: SyntaxLanguage, next: string): SyntaxTokenKind {
  if (text.startsWith("--") || text.startsWith("//") || text.startsWith("/*")) {
    return "comment";
  }
  if (/^['"`]/.test(text)) return "string";
  if (/^\d/.test(text)) return "number";
  if (/^[A-Za-z_$]/.test(text)) return classifyWord(text, language, next);
  return "operator";
}

export function tokenize(source: string, language: SyntaxLanguage): ReadonlyArray<SyntaxToken> {
  const pattern = language === "sql" ? SQL_PATTERN : TS_PATTERN;
  pattern.lastIndex = 0;

  const tokens: SyntaxToken[] = [];
  let cursor = 0;
  let match = pattern.exec(source);

  while (match !== null) {
    if (match.index > cursor) {
      tokens.push({ text: source.slice(cursor, match.index), kind: "plain" });
    }

    const text = match[0];
    let lookahead = match.index + text.length;
    while (lookahead < source.length && /\s/.test(source[lookahead] ?? "")) {
      lookahead += 1;
    }
    const next = source[lookahead] ?? "";

    tokens.push({ text, kind: classify(text, language, next) });
    cursor = match.index + text.length;
    match = pattern.exec(source);
  }

  if (cursor < source.length) {
    tokens.push({ text: source.slice(cursor), kind: "plain" });
  }

  return tokens;
}

export function toCodeLines(source: string, language: SyntaxLanguage): ReadonlyArray<CodeLine> {
  const tokenLines: Array<Array<SyntaxToken>> = [];
  let line: Array<SyntaxToken> = [];

  for (const token of tokenize(source, language)) {
    const parts = token.text.split("\n");
    parts.forEach((part, index) => {
      if (index > 0) {
        tokenLines.push(line);
        line = [];
      }
      if (part.length > 0) {
        line.push({ text: part, kind: token.kind });
      }
    });
  }

  tokenLines.push(line);

  return tokenLines.map((tokens, index) => ({
    number: index + 1,
    tokens,
  }));
}
