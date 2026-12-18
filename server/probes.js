import { comparisonIn } from "./analysis.js";
// A deliberately small set of safe numeric exercises. Never execute submitted code.
export function probes(lines, mode) {
  const tasks = [];
  for (const [code, index] of lines) {
    const start = index + 1;
    const make = (text, hint, key, example, revision, expected, kind) =>
      tasks.push({
        start,
        end: start,
        text,
        hint,
        key,
        example,
        revision,
        expected,
        kind,
      });
    const cmp = comparisonIn(code);
    if (cmp) {
      const [, name, op, literal] = cmp;
      const v = Number(literal);
      const meet = op.includes("=");
      const test = v;
      const check = op;
      const expected = meet;
      make(
        "For numeric " +
          name +
          " = " +
          test +
          ", is “" +
          name +
          " " +
          check +
          " " +
          literal +
          "” true or false? Explain the comparison.",
        "Substitute the value and check whether the comparison accepts equality.",
        "It is " +
          expected +
          ". " +
          test +
          " " +
          check +
          " " +
          literal +
          " is " +
          expected +
          " because the comparison " +
          (check.length === 2
            ? "includes equality."
            : "is strict and excludes equality."),
        "The condition evaluates to " +
          expected +
          " for the supplied value of " +
          name +
          ".",
        "Check " + name + " at " + (v - 1) + ", " + v + " and " + (v + 1) + ".",
        String(expected),
        "comparison",
      );
    }
    const calc = code.match(
      /(?:\breturn\s+|=>\s*|=\s*)([a-zA-Z_]\w{0,35})\s*([+*-])\s*(\d{1,4}|[a-zA-Z_]\w{0,35})\s*[;}]?\s*$/,
    );
    if (calc) {
      const [, lhs, op, rhs] = calc;
      const a = [4, 7, 0][mode],
        b = /^\d+$/.test(rhs) ? Number(rhs) : lhs === rhs ? a : 3;
      const expected = op === "+" ? a + b : op === "-" ? a - b : a * b;
      const intro =
        "Assume numeric inputs. If " +
        lhs +
        " = " +
        a +
        (!/^\d+$/.test(rhs) && lhs !== rhs ? " and " + rhs + " = " + b : "");
      make(
        intro +
          ", what is the value of " +
          lhs +
          " " +
          op +
          " " +
          rhs +
          "? Show your calculation.",
        "Evaluate only the highlighted expression, with no type conversion.",
        "The result is " +
          expected +
          " because " +
          a +
          " " +
          op +
          " " +
          b +
          " = " +
          expected +
          ".",
        "Substituting the operands into this arithmetic expression produces " +
          expected +
          ".",
        "Try a negative input and predict the sign of the result.",
        String(expected),
        "arithmetic",
      );
    }
    if (tasks.length >= 4) break;
  }
  return tasks;
}
export function gradeProbe(c, a, similarity) {
  const tokens =
    c.kind === "comparison"
      ? a.match(/\b(?:true|false)\b/g)
      : a.match(/-?\d+(?:\.\d+)?/g);
  if (!tokens?.length) return "revise";
  if (c.kind === "comparison") {
    if (/\bnot\s+(true|false)/.test(a) || new Set(tokens).size > 1)
      return "partial";
    const inclusive = c.expected === "true";
    const excludes =
      /excludes? (?:the |an )?equal|strict (?:operator|comparison)|equality (?:is )?(?:not|fails)|(?:doesn.t|does not) include|strictly (?:lower|greater|less)/.test(
        a,
      );
    const includes =
      /inclusive|includes? equal|accepts? equal|equality (?:counts|passes|is accepted)/.test(
        a,
      );
    if ((inclusive && excludes) || (!inclusive && includes))
      return tokens[0] === c.expected ? "partial" : "revise";
  }
  const actual = c.kind === "comparison" ? tokens[0] : tokens.at(-1);
  if (actual !== c.expected) return "revise";
  const reasoning =
    c.kind === "comparison"
      ? /equal|strict|greater|less|higher|lower|larger|smaller|includes|excludes|[<>]/.test(
          a,
        )
      : /[-+*×]|multip|subtract|add|times|doubl/.test(a);
  return reasoning && (similarity > 0.26 || tokens.length >= 3)
    ? "strong"
    : "partial";
}
