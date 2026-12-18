import {
  javascriptLanguage,
  typescriptLanguage,
} from "@codemirror/lang-javascript";
import { pythonLanguage } from "@codemirror/lang-python";
import { javaLanguage } from "@codemirror/lang-java";
import { goLanguage } from "@codemirror/lang-go";
import { rustLanguage } from "@codemirror/lang-rust";
import { cppLanguage } from "@codemirror/lang-cpp";
import { StandardSQL } from "@codemirror/lang-sql";
import { phpLanguage } from "@codemirror/lang-php";

const languages = new Map(
  Object.entries({
    JavaScript: javascriptLanguage,
    TypeScript: typescriptLanguage,
    Python: pythonLanguage,
    Java: javaLanguage,
    Go: goLanguage,
    Rust: rustLanguage,
    C: cppLanguage,
    "C++": cppLanguage,
    PHP: phpLanguage,
    SQL: StandardSQL.language,
  }),
);

// Blank out non-code nodes while preserving every original line number.
// Only static syntax is inspected. Untrusted input never becomes a program.
export function codeLines(code, lang) {
  const language = languages.get(lang);
  let visible = "";
  let pos = 0;
  if (language) {
    language.parser.parse(code).iterate({
      enter(node) {
        if (
          !/Comment|String|TemplateLiteral|RegExp|CharLiteral|TemplateText|Heredoc/.test(
            node.name,
          )
        )
          return;
        visible +=
          code.slice(pos, node.from) +
          code.slice(node.from, node.to).replace(/[^\n]/g, " ");
        pos = node.to;
        return false;
      },
    });
    visible += code.slice(pos);
  } else {
    visible = code.replace(
      /\/\*[\s\S]*?\*\/|\/\/[^\n]*|#[^\n]*|"[^"\n]*"|'[^'\n]*'/g,
      (s) => s.replace(/[^\n]/g, " "),
    );
  }
  return visible
    .split("\n")
    .map((v, i) => [v.trim(), i])
    .filter(([s]) => s.length > 1 && /[a-zA-Z0-9_]/.test(s));
}

// Derive one concrete trace and one independent test from a numeric branch.
// Support only simple binary predicates whose operands are fully known.
function truth(x, cmp, n) {
  switch (cmp) {
    case ">":
      return x > n;
    case "<":
      return x < n;
    case ">=":
      return x >= n;
    case "<=":
      return x <= n;
  }
}
function statement(name, op, x, v) {
  return (
    name +
    " = " +
    x +
    " makes " +
    name +
    " " +
    op +
    " " +
    v +
    " " +
    truth(x, op, v) +
    "."
  );
}
export function comparisonIn(code) {
  return code.match(
    /(?:^|[^\w.])([a-zA-Z_]\w{0,35})\s*(>=|<=|>|<)\s*(-?\d{1,6})(?=\s*(?:\)|:|\?|;|&&|\|\||\{|$))/,
  );
}
export function traceCards(lines, mode) {
  const cards = [];
  const seen = new Set();
  for (const [code, index] of lines) {
    const comparison = comparisonIn(code);
    if (!comparison) continue;
    const [, name, op, raw] = comparison;
    const v = Number(raw);
    const id = name + op + v;
    if (seen.has(id)) continue;
    seen.add(id);
    const other = op.length === 2 ? op[0] : op + "=";
    const start = index + 1;
    const order = [v - 1, v, v + 1];
    const checks = order.map((x) => String(truth(x, op, v)));
    const detail = order.map((x) => statement(name, op, x, v)).join(" ");
    const test = {
      start,
      end: start,
      kind: "trace",
      expected: checks,
      text:
        "Evaluate just “" +
        name +
        " " +
        op +
        " " +
        v +
        "”. For " +
        name +
        " equal to " +
        order.join(", ") +
        ", list the three Boolean results in order. Explain the boundary.",
      hint: "Evaluate each value independently. Does the middle value pass?",
      key: detail,
      example:
        "The three results are " +
        checks.join(", ") +
        ". Equality " +
        (op.length === 2 ? "passes" : "fails") +
        " the comparison.",
      revision: "Turn each of these three cases into a separate assertion.",
    };
    const change = {
      start,
      end: start,
      kind: "mutation",
      expected: String(v),
      text:
        "A teammate replaces " +
        op +
        " with " +
        other +
        " in “" +
        name +
        " " +
        op +
        " " +
        v +
        "”. Which single numeric input would reveal this change? Explain which version passes.",
      hint: "Try an input where the two operands are exactly equal.",
      key:
        statement(name, op, v, v) +
        " With " +
        other +
        " the result changes to " +
        truth(v, other, v) +
        ".",
      example:
        "The only input that changes the outcome is " +
        v +
        " because one operator includes equality and the other does not.",
      revision:
        "Write a regression test that fails when the comparison changes.",
    };
    cards.push(...(mode === 2 ? [change, test] : [test, change]));
    if (cards.length >= 6) break;
  }
  return cards;
}

export function gradeTrace(c, answer) {
  const a = answer.toLowerCase();
  if (c.kind === "trace") {
    const results =
      a
        .match(/\b(?:true|false|t|f)\b/g)
        ?.map((w) => (w[0] === "t" ? "true" : "false")) ?? [];
    const correct = c.expected.filter(
      (value, i) => results[i] === value,
    ).length;
    const reason =
      /equal|inclusive|strict|exclud|includ|matches|threshold|[<>]=?/.test(a);
    const contrary =
      c.expected[1] === "true"
        ? /excludes? equality|equality fails|strictly (?:less|greater) than only/.test(
            a,
          )
        : /includes? equality|equality passes/.test(a);
    if (correct === 3 && results.length === 3 && reason && !contrary)
      return "strong";
    return correct >= 2 ? "partial" : "revise";
  }
  const values = a.match(/-?\d+(?:\.\d+)?/g) || [];
  if (
    !values.includes(c.expected) ||
    /both (?:are )?(?:true|false|pass|fail|accept|reject)|no (?:change|difference)/.test(
      a,
    )
  )
    return "revise";
  if (values.some((v) => v !== c.expected)) return "partial";
  const explains = /equal|inclusive|strict|exclud|includ|boundary|exact/.test(
    a,
  );
  const first = a.match(/\b(true|false)\b/)?.[0];
  if (
    first &&
    /old|original|first/.test(a) &&
    !c.key.includes(" " + first + ". With")
  )
    return "partial";
  return explains && /true|false|pass|fail|accept|reject|[<>]=?/.test(a)
    ? "strong"
    : "partial";
}
