import { conceptCards, assessConcept } from "./concepts.js";
import { codeLines, traceCards, gradeTrace } from "./analysis.js";
import { gradeCheckout } from "./rubric.js";
import { probes, gradeProbe } from "./probes.js";
import { compare } from "./semantic.js";
import { checkout } from "../src/samples.js";

// Rubrics remain server-side. Construct them again from the submitted snapshot.
function card(start, end, text, hint, key, example, revision, kind = "normal") {
  return { start, end, text, hint, key, example, revision, kind };
}
function store() {
  return [
    card(
      3,
      3,
      "The old rule used total > 500. At exactly ₹500, what delivery fee does each version charge, and why?",
      "Compare how > and >= handle two equal values.",
      "The fee drops from ₹40 to ₹0 because the new comparison includes equality.",
      "Previously it cost forty, now delivery is free because the limit counts too.",
      "Test the equality case separately from values on either side.",
      "fee",
    ),
    card(
      3,
      3,
      "Choose subtotals one rupee below, at and above the threshold. What are the three delivery fees in order?",
      "Start with ₹499 and increase by ₹1 twice.",
      "At ₹499, ₹500 and ₹501 the fees are ₹40, ₹0 and ₹0.",
      "499 costs 40, 500 and 501 both qualify for free shipping.",
      "Keep all three boundary values in your regression tests.",
      "boundary",
    ),
    card(
      7,
      9,
      "Why does reduce start with 0 here? What subtotal does it give for an empty array?",
      "Think about the first value of sum before any items are processed.",
      "Zero is the initial sum and the additive identity. An empty list returns 0 instead of throwing.",
      "The starting accumulator is zero, so no items means the total stays zero.",
      "Compare an empty array with and without the initial value.",
    ),
    card(
      6,
      12,
      "What does checkout return for two units priced at ₹210 each? Walk through both steps.",
      "Compute the subtotal, then add the delivery fee.",
      "Two units cost ₹420. Adding the ₹40 fee gives ₹460.",
      "210 times 2 is 420, below 500, so the total is 460 with shipping.",
      "Check what changes if you add a third unit.",
      "total",
    ),
    card(
      8,
      8,
      "If item.qty is missing on an otherwise valid item, what happens to the subtotal in JavaScript?",
      "Consider the result of multiplying a number by undefined.",
      "An undefined quantity produces NaN, which propagates through the sum.",
      "Multiplying by an absent value makes the total not a number.",
      "Validate quantity before starting the reduction.",
    ),
    card(
      7,
      9,
      "How does the work done by reduce grow as more items enter the cart? Explain the time and extra space costs.",
      "Count visits to each item and the number of running totals.",
      "One pass through n items takes O(n) time with constant O(1) extra space for the running total.",
      "Linear time, constant space because the accumulator holds just one number.",
      "Compare the number of visits for 10 and 100 items.",
    ),
    card(
      11,
      12,
      "An empty cart has a subtotal of zero. What does checkout return, and where would you handle that case?",
      "Follow the delivery calculation even when there are no items.",
      "An empty cart still costs 40. A guard before charging shipping could return zero for no items.",
      "The customer is charged a delivery fee even with no products. Add an empty cart check.",
      "Write an empty-cart test before changing the rule.",
    ),
    card(
      8,
      8,
      "How could a negative quantity affect this calculation? Suggest a validation rule.",
      "Try a cart with one item whose quantity is -1.",
      "A negative quantity reduces the total. Reject non-positive or non-integer quantities.",
      "Check for a positive whole number so the subtotal cannot be lowered by a negative item.",
      "Test zero, negative, fractional and valid quantities.",
    ),
  ];
}
const patterns = [
  [
    /\b(?:reduce|sum)\s*\(/,
    "What is being accumulated here, and what value should the accumulator start with?",
    "Track the first two inputs.",
    "A running total starts at an initial value and is updated for each item.",
    "The accumulator combines elements into one result, starting from a seed.",
    "Trace the empty input and a single item.",
  ],
  [
    /\b(?:while|for)\b/,
    "What controls whether this loop continues, and what causes it to stop?",
    "Identify what changes on each iteration.",
    "The loop repeats while its condition holds and terminates when the condition fails or the sequence ends.",
    "Each iteration makes progress through the range until it is exhausted or exits early.",
    "Trace the first and final iterations.",
  ],
  [
    /\b(?:await|async)\b/,
    "What work waits for an asynchronous result, and what could happen on failure?",
    "Look at the value being awaited.",
    "Await pauses the async function until the operation settles. A rejection can throw and needs handling.",
    "Other work can continue while the promise resolves. Catch errors on failure.",
    "Test a resolved value and a rejected promise.",
  ],
  [
    /\.map\s*\(/,
    "What does map produce here, and how does its size relate to the input?",
    "Track one input through the callback.",
    "Map transforms each element into a corresponding result in a new collection of the same length.",
    "The callback returns one new value per input element without filtering.",
    "Trace two inputs and the empty collection.",
  ],
  [
    /\.filter\s*\(/,
    "Which elements survive this filter, and how many could be left?",
    "Identify what must be true for a single element.",
    "Filter keeps elements that satisfy a predicate. The output can be empty or contain every item.",
    "Only matching values remain in the result, so its size cannot grow.",
    "Test an input with no matches.",
  ],
  [
    /\b(?:if|elif|else|switch)\b|\?/,
    "What decides which branch runs here? Explain the two possible paths.",
    "Identify the condition and how the result changes.",
    "The condition selects one path when true and another path or fallback when false.",
    "The comparison determines which block executes, and the alternative handles the other case.",
    "Give an input that takes each path.",
  ],
  [
    /\breturn\b/,
    "What does this return give the caller, and what happens to this function after it runs?",
    "Trace the expression on the right first.",
    "The return statement sends the result back to the caller and exits the function.",
    "Execution leaves this function with the computed value.",
    "Describe a concrete call and predict the returned value.",
  ],
  [
    /\b(?:def|function|func|fn)\b|=>/,
    "What inputs does this function take, and what is its responsibility?",
    "Separate the parameters from the values used inside the body.",
    "The function accepts arguments through parameters and performs a reusable operation to produce its result.",
    "Inputs are passed by the caller and used inside the function body.",
    "Choose a concrete input and trace its effect.",
  ],
  [
    /\b(?:const|let|var)\b|\w+\s*=[^=]/,
    "What value is assigned here, and which later step can use it?",
    "Look at the expression and the name receiving its result.",
    "The expression computes a value and binds it to a variable that later statements can read.",
    "The name stores the result for reuse in this scope.",
    "Trace where the assigned value is read.",
  ],
  [
    /\b(?:print|console\.log|println|printf)\s*\(/,
    "What is displayed here? How does printing differ from returning a value?",
    "Think about where the output goes.",
    "Printing displays output to the console, while returning passes a value back to the caller.",
    "An output side effect is different from a function result that can be reused.",
    "Describe the visible output and the caller’s result.",
  ],
];
function generic(s) {
  const lines = s.code.split("\n");
  const pool = [];
  const place = (i, entry) => {
    const title = cleaned.get(i).slice(0, 65);
    const refs =
      title
        .match(/[a-zA-Z_]\w{2,}/g)
        ?.filter(
          (x) =>
            ![
              "const",
              "return",
              "function",
              "let",
              "for",
              "var",
              "while",
              "def",
              "else",
            ].includes(x),
        )
        .slice(0, 3) || [];
    const c = card(i + 1, i + 1, ...entry);
    c.refs = refs;
    if (refs.length)
      c.text =
        "Consider " +
        refs.slice(0, 2).join(" and ") +
        " on line " +
        (i + 1) +
        ". " +
        c.text;
    pool.push(c);
  };
  const seen = new Set();
  const real = codeLines(s.code, s.lang);
  if (!real.length) return [];
  const cleaned = new Map(real.map(([line, i]) => [i, line]));
  for (const [pattern, ...entry] of patterns) {
    const hit = real.find(([l, i]) => !seen.has(i) && pattern.test(l));
    if (hit) {
      seen.add(hit[1]);
      place(hit[1], entry);
    }
  }
  const extra = [
    [
      "What input would test an edge case for this line? Predict its effect.",
      "Consider an empty input, zero, or a missing value.",
      "A boundary test uses an empty, zero or missing value and checks the expected result.",
      "Test the smallest valid input and a value outside the normal range.",
      "Write the exact expected output for your chosen input.",
    ],
    [
      "What would you verify before changing this line?",
      "Look for code that depends on the current behaviour.",
      "Check callers, dependencies and existing tests to preserve expected behaviour.",
      "Find where this value is used and run a regression test before and after the change.",
      "Trace one consumer of this value.",
    ],
    [
      "How could you test this behaviour in isolation?",
      "Use one small example with a predictable result.",
      "Supply a known input and assert the expected output in a unit test.",
      "Arrange an example, invoke the function and compare the actual result to what is expected.",
      "Try both a typical and an unusual input.",
    ],
    [
      "What could fail here if an input has the wrong type?",
      "Check the assumptions about values on this line.",
      "An invalid type can cause an error or an unexpected result. Check input types before processing.",
      "Validate data before use and handle invalid values explicitly.",
      "Give one invalid example and describe the failure.",
    ],
    [
      "Which part of the logic would you extract for reuse? Explain the trade-off.",
      "Find an operation with a clear input and output.",
      "A small named function can isolate a responsibility for reuse and testing but adds indirection.",
      "Separate a repeated calculation into a helper while keeping its interface simple.",
      "Sketch the helper signature and arguments.",
    ],
    [
      "How would you debug a surprising result here?",
      "Identify the last known correct value.",
      "Inspect intermediate values with a breakpoint and trace the inputs to find the first incorrect step.",
      "Log the values and reproduce the problem using a smaller example.",
      "Choose the first variable you would inspect.",
    ],
    [
      "What would make this line easier for another developer to understand?",
      "Consider the names and any implicit assumptions.",
      "Meaningful variable names or a short comment about the intent can clarify assumptions.",
      "Replace an obscure name or explain why the operation is needed.",
      "Suggest one concrete naming improvement.",
    ],
    [
      "If you remove this line, what behaviour would you compare before and after?",
      "Think about the observable result or side effect.",
      "Compare outputs and side effects for the same input to detect a change in behaviour.",
      "Repeat the same test and inspect whether the outcome changes.",
      "State a concrete input and the expected difference.",
    ],
  ];
  for (let j = 0; j < extra.length; j++)
    place(
      real[j % real.length]?.[1] ?? lines.findIndex((l) => l.trim()),
      extra[j],
    );
  const offset = [0, 2, 4][s.mode];
  const specific = probes(real, s.mode);
  const traces = traceCards(real, s.mode);
  return [
    ...conceptCards(real, s.mode),
    ...(s.mode === 0 ? [...specific, ...traces] : [...traces, ...specific]),
    ...pool.slice(offset),
    ...pool.slice(0, offset),
  ];
}
function bank(s) {
  if (s.code !== checkout) return generic(s);
  const cards = store();
  const order = [
    [0, 1, 2, 3, 4, 5, 6, 7],
    [3, 5, 2, 4, 0, 1, 6, 7],
    [4, 7, 6, 5, 0, 1, 2, 3],
  ][s.mode];
  return order.map((i) => cards[i]);
}
const equality = card(
  3,
  3,
  "Which operator includes equality, and what fee does the new version charge at ₹500?",
  "Ask yourself whether 500 is greater than itself.",
  "The >= operator includes equality so ₹500 qualifies for free delivery.",
  "Greater than or equal counts exactly 500 too, making the fee zero.",
  "Check the behaviour of > versus >=.",
  "equality",
);
const why = card(
  3,
  3,
  "You traced the two fees. Which part of the comparison changes the result at the exact threshold?",
  "Look for the extra character in the new operator.",
  "Adding the equals sign to > includes the threshold itself.",
  "The >= operator accepts an exact match, whereas > excludes it.",
  "Explain why 500 passes one comparison but fails the other.",
  "why",
);
function question(c) {
  return { text: c.text, hint: c.hint, start: c.start, end: c.end };
}
function testAnswer(c, answer, similarity) {
  const a = answer.toLowerCase(),
    has = (n) => new RegExp("\\b" + n + "\\b").test(a);
  const unknown =
    /^(i (do not|don't|dont) know|idk|no idea|unsure|not sure)\W*$/.test(a);
  if (unknown) return "revise";
  if (c.kind === "trace" || c.kind === "mutation") return gradeTrace(c, a);
  if (c.expected !== undefined) return gradeProbe(c, a, similarity);
  if (c.kind !== "normal") return gradeCheckout(c.kind, a);
  if (c.start === 7 && c.end === 9 && c.text.includes("Why does reduce")) {
    if (
      !/empty|no (items|products|elements|entries)|nothing|\[\]/.test(a) ||
      !(has(0) || /zero/.test(a))
    ) {
      return similarity >= 0.28 ? "partial" : "revise";
    }
  }
  const concrete =
    !c.refs?.length ||
    c.refs.some((term) => a.includes(term.toLowerCase())) ||
    /\d/.test(a);
  return similarity >= 0.53 && concrete && a.split(/\s+/).length >= 5
    ? "strong"
    : similarity >= 0.28
      ? "partial"
      : "revise";
}
export async function coach(s) {
  const cards = bank(s);
  const engine = "MiniLM";
  if (!cards.length)
    throw new RangeError("Add code beyond comments or quoted text.");
  if (!s.q) return { review: null, next: question(cards[0]), engine };
  const all = s.code === checkout ? [...cards, equality, why] : cards;
  let c = all.find(
    (t) => t.text === s.q.text && t.start === s.q.start && t.end === s.q.end,
  );
  // Follow-ups keep their original rubric but request a concrete example.
  if (!c)
    c = cards.find(
      (t) =>
        follow(t).text === s.q.text &&
        t.start === s.q.start &&
        t.end === s.q.end,
    );
  if (!c)
    throw new RangeError(
      "This question belongs to an earlier version. Start a new interview with this code.",
    );
  const used = [...s.turns, s.q].map((t) => t.text);
  let next = cards.find((t) => !used.includes(t.text));
  let review = null;
  if (!s.skipped) {
    const semantic = ["normal", "concept", "comparison", "arithmetic"].includes(
      c.kind,
    );
    const scores = semantic
      ? await compare(
          s.answer,
          [c.key, c.example, c.misconception].filter(Boolean),
        )
      : [];
    const similarity = semantic ? Math.max(scores[0], scores[1]) : 0;
    const evidence = semantic
      ? {
          method:
            c.kind === "concept"
              ? "contrast"
              : c.kind === "normal"
                ? "semantic"
                : "hybrid",
          match: Number(similarity.toFixed(3)),
          ...(scores.length === 3
            ? { alternative: Number(scores[2].toFixed(3)) }
            : {}),
        }
      : { method: "exact" };
    const level =
      c.kind === "concept"
        ? assessConcept(c, s.answer, scores)
        : testAnswer(c, s.answer, similarity);
    const explain =
      level === "strong"
        ? "Your answer matches the key idea. "
        : level === "partial"
          ? "Part of the reasoning is missing. "
          : "Revisit this idea. ";
    const probe = c.kind === "fee" && level !== "strong";
    const reason =
      probe && s.turns.length + 1 < s.count && !s.recheck
        ? level === "partial"
          ? "You traced the fees. Now explain the condition."
          : "Check the two comparisons separately before choosing a fee."
        : explain + c.key;
    review = { level, reason, quote: s.answer, revision: c.revision, evidence };
    if (probe) next = level === "partial" ? why : equality;
    else if (c.kind === "trace" && level !== "strong") {
      next =
        cards.find(
          (t) =>
            t.kind === "comparison" &&
            t.start === c.start &&
            !used.includes(t.text),
        ) || next;
    } else if (c.kind === "comparison") {
      const target = level === "strong" ? "mutation" : "trace";
      next =
        cards.find(
          (t) =>
            t.kind === target && t.start === c.start && !used.includes(t.text),
        ) || next;
    } else if (
      ["normal", "concept"].includes(c.kind) &&
      level !== "strong" &&
      s.q.text === c.text &&
      s.turns.length % 2 === 0
    )
      next = follow(c);
  }
  return {
    review,
    next: s.recheck || s.turns.length + 1 >= s.count ? null : question(next),
    engine,
  };
}
function follow(c) {
  return {
    ...c,
    text:
      c.revision +
      " How does this apply to the highlighted code? Give a concrete example.",
    hint: c.key,
  };
}
