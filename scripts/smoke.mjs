// Run against a local preview by default. Supply the public URL for a deployment check.
import assert from "node:assert/strict";
import { examples } from "../src/samples.js";
import { attemptPayload, addRetry, summarise } from "../src/review.js";
const base = new URL(process.argv[2] || "http://127.0.0.1:4173");
const page = await fetch(base, { redirect: "manual" });
assert.equal(page.status, 200);
const html = await page.text();
assert.match(html, /DiffViva/);
const asset = html.match(/src="(\/assets\/index-[\w-]+\.js)"/)?.[1];
assert(asset);
const bundle = await fetch(new URL(asset, base));
assert.equal(bundle.status, 200);
assert.match(await bundle.text(), /How this was checked/);
console.log("Public workspace and rating details loaded", asset);
async function post(body, status = 200) {
  const res = await fetch(new URL("/api/viva", base), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  assert.equal(res.status, status, data.error);
  return data;
}
const custom = {
  code: "function discount(points) {\n  return points >= 80 ? 10 : 0;\n}",
  lang: "JavaScript",
  mode: 0,
  count: 3,
  turns: [],
  practice: false,
};
const q = (await post(custom)).next;
assert.equal(q.start, 2);
assert.match(q.text, /points >= 80/);
const correct = await post({
  ...custom,
  q,
  answer: "True, 80 is equal to 80 and >= is inclusive.",
});
const wrong = await post({
  ...custom,
  q,
  answer: "False because equality is excluded.",
});
assert.equal(correct.review.evidence.method, "hybrid");
assert.match(correct.next.text, /replaces >= with >/);
assert.match(wrong.next.text, /79, 80, 81/);
console.log("Custom JavaScript leads to two distinct follow-ups");
const s = { ...custom, ...examples[1], turns: [] };
s.q = (await post(s)).next;
for (const answer of [
  "The interval is empty when equal. Both comparisons produce the same result.",
  "For [8] and target 8 the two bounds meet at zero. The only element remains to check. A strict comparison would miss this last candidate.",
  "The sum is 7 and integer floor division rounds down to 3.",
]) {
  const { review, next } = await post({ ...s, answer });
  s.turns.push({ ...s.q, answer, review, skipped: false });
  s.q = next;
}
assert.equal(s.q, null);
assert.deepEqual(
  s.turns.map((t) => t.review.level),
  ["revise", "strong", "strong"],
);
const again =
  "When the bounds meet one element remains. A strict inequality would skip the last candidate.";
const result = await post(attemptPayload(s, 0, again));
assert.equal(result.next, null);
assert.equal(result.review.evidence.method, "contrast");
const summary = summarise(addRetry(s, 0, again, result.review));
assert.deepEqual(
  [summary.firstStrong, summary.strong, summary.improved],
  [2, 3, 1],
);
console.log("Python interview and retry passed", result.review.evidence);
const error = await post(
  { ...custom, code: "// this is a comment saying x >= 8" },
  422,
);
assert.match(error.error, /Add code/);
console.log("Comment-only code rejected as expected");
