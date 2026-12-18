// Reproducible regression examples. These authored labels are not a held-out accuracy estimate.
import { examples } from "../src/samples.js";
import { coach } from "../server/coach.js";
import { input, validate } from "../server/interview.js";

const snippets = [
  ...examples,
  {
    name: "discount.js",
    lang: "JavaScript",
    code: "function discount(points) {\n  return points >= 80 ? 10 : 0;\n}",
  },
];
const cases = [
  [
    0,
    0,
    "Old fee 40, new fee 0 because the new rule counts exactly 500 too.",
    "strong",
  ],
  [0, 0, "The fee changed from 40 to 0.", "partial"],
  [
    0,
    0,
    "It was 40 and now 0 because the new operator excludes equality.",
    "revise",
  ],
  [0, 0, "Old fee 0, new fee 40 because >= includes equality.", "revise"],
  [
    1,
    0,
    "When the bounds meet one element remains. A strict inequality would skip the last candidate.",
    "strong",
  ],
  [
    1,
    0,
    "The interval is empty when equal. Both comparisons produce the same result.",
    "revise",
  ],
  [1, 1, "The sum is 7 and integer floor division rounds down to 3.", "strong"],
  [
    1,
    1,
    "Python keeps the decimal point so the middle index is three and a half.",
    "revise",
  ],
  [
    1,
    2,
    "Moving low past mid shrinks the interval. Without plus one the same midpoint can repeat forever.",
    "strong",
  ],
  [
    2,
    0,
    "Map preserves insertion order. Deleting and reinserting a key moves it to the end.",
    "strong",
  ],
  [
    2,
    0,
    "Setting an existing key moves it to the end anyway. Deletion has no effect.",
    "revise",
  ],
  [
    2,
    1,
    "A is the oldest key, so the cache evicts A and keeps B and C.",
    "strong",
  ],
  [
    2,
    1,
    "C is removed as the most recent key. A and B stay in the cache.",
    "revise",
  ],
  [
    2,
    2,
    "The oldest entry is first because Map iteration follows insertion order, not alphabetical order.",
    "strong",
  ],
  [3, 0, "true, 80 is equal to 80 and >= is inclusive.", "strong"],
  [3, 0, "true because >= excludes equality", "partial"],
  [3, 1, "false, true, true. The lower bound is inclusive.", "strong"],
  [3, 1, "false, false, true", "partial"],
  [
    3,
    2,
    "80 because the original includes equality and the edited version fails.",
    "strong",
  ],
  [3, 2, "79. Both checks fail at that point.", "revise"],
];
const results = [];
for (const [i, mode, answer, expected] of cases) {
  const s = input.parse({ ...snippets[i], count: 3, turns: [], mode });
  const q = (await coach(s)).next;
  const body = input.parse({ ...s, q, answer });
  const { review } = validate(await coach(body), body);
  const { method, match, alternative } = review.evidence;
  results.push({
    source: snippets[i].name,
    line: q.start,
    method,
    match: match ?? "-",
    misconception: alternative ?? "-",
    expected,
    actual: review.level,
  });
  if (review.level !== expected)
    console.error(q.text, "\n", answer, "\n", review.reason);
}
console.table(results);
const passed = results.filter((r) => r.expected === r.actual).length;
console.log(
  passed +
    "/" +
    results.length +
    " authored regression cases passed. Similarities are cosine values, not probabilities.",
);
if (passed !== results.length) process.exitCode = 1;
