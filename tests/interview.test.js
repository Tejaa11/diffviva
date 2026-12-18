import test from "node:test";
import assert from "node:assert/strict";
import { checkout } from "../src/samples.js";
import { practice, validate, input } from "../server/interview.js";
import { extract } from "../api/pull.js";
const s = {
  code: checkout,
  lang: "JavaScript",
  count: 3,
  mode: 0,
  practice: true,
  turns: [],
};
const q = practice(s).next;
const graded = (answer) => ({ ...s, q, answer });
test("same prompt, different follow-up for boundary reasoning", () => {
  const missed = practice(graded("Both give free delivery."));
  const right = practice(
    graded("The fee changes from 40 to 0 because >= includes equality."),
  );
  assert.equal(missed.review.level, "revise");
  assert.equal(right.review.level, "strong");
  assert.notEqual(missed.next.text, right.next.text);
  assert.equal(q.start, 3);
});
test("rejects fabricated evidence or out-of-bounds line numbers", () => {
  const a = graded("Both free");
  const r = practice(a);
  assert.throws(() => validate({ ...r, next: { ...q, end: 22 } }, a));
  assert.throws(() =>
    validate({ ...r, review: { ...r.review, quote: "imagined" } }, a),
  );
});
test("skips remain unassessed", () => {
  assert.equal(practice({ ...graded(""), skipped: true }).review.level, "skip");
});
test("guided mode only accepts the known demo", () => {
  assert(input.safeParse(s).success);
  assert(!input.safeParse({ ...s, code: checkout + "\n// comment" }).success);
  assert(!input.safeParse({ ...s, count: 20 }).success);
});
test("PR excerpts exclude deleted code and preserve indentation", () => {
  const patch =
    "diff --git a/f.js b/f.js\n--- a/f.js\n+++ b/f.js\n@@ -1,3 +1,3 @@\n function val(x){\n-  return x\n+  return x+1\n }\n";
  assert.deepEqual(extract(patch), [
    { name: "f.js", code: "function val(x){\n  return x+1\n}" },
  ]);
});
test("checkout outcomes match the answer key", () => {
  const old = (n) => (n > 500 ? 0 : 40);
  const updated = (n) => (n >= 500 ? 0 : 40);
  assert.deepEqual(
    [499, 500, 501].map((n) => [old(n), updated(n)]),
    [
      [40, 40],
      [40, 0],
      [0, 0],
    ],
  );
});

import handler from "../api/viva.js";
async function request(body) {
  let response;
  const res = {
    setHeader() {},
    end(json) {
      response = JSON.parse(json);
    },
  };
  await handler(
    { body, headers: { "content-type": "application/json" }, method: "POST" },
    res,
  );
  assert.equal(res.statusCode, 200, JSON.stringify(response));
  return response;
}
test("API completes a semantic interview with comparison and report data", async () => {
  const session = { ...s, turns: [], practice: false };
  const start = await request(session);
  assert.equal(start.engine, "MiniLM");
  session.q = start.next;
  for (const answer of [
    "Old fee 40, new fee 0 because it includes equality.",
    "499 costs 40, 500 costs 0 and 501 costs 0.",
    "The accumulator starts at zero. An empty array returns zero without throwing.",
  ]) {
    const { review, next } = await request({ ...session, answer });
    assert.equal(review.level, "strong");
    session.turns.push({ ...session.q, review, answer, skipped: false });
    session.q = next;
  }
  assert.equal(session.q, null);
});
test("arbitrary snippets stay within real lines across eight questions", async () => {
  const session = {
    ...s,
    turns: [],
    practice: false,
    count: 8,
    mode: 2,
    code: "function double(x) {\n  return x * 2\n}",
  };
  session.q = (await request(session)).next;
  for (let j = 0; j < 8; j++) {
    assert(session.q.start >= 1 && session.q.end <= 3);
    const { review, next } = await request({ ...session, skipped: true });
    session.turns.push({ ...session.q, review, answer: "", skipped: true });
    session.q = next;
  }
  assert.equal(session.q, null);
});
test("new numeric examples derive questions and answer keys from user code", async () => {
  const session = {
    ...s,
    turns: [],
    practice: false,
    code: "function double(x) {\n  return x * 2\n}",
  };
  session.q = (await request(session)).next;
  assert.match(session.q.text, /x = 4/);
  assert.equal(
    (await request({ ...session, answer: "4 * 2 = 8" })).review.level,
    "strong",
  );
  assert.equal(
    (await request({ ...session, answer: "4 * 2 = 9" })).review.level,
    "revise",
  );
});
test("an incomplete explanation of reduce does not earn a strong rating", async () => {
  const session = { ...s, turns: [], practice: false };
  session.q = (await request(session)).next;
  for (const answer of [
    "40 to 0 because it includes equality",
    "499: 40, 500: 0, 501: 0",
  ]) {
    const { review, next } = await request({ ...session, answer });
    session.turns.push({ ...session.q, review, answer, skipped: false });
    session.q = next;
  }
  const result = await request({
    ...session,
    answer: "It adds up the price of the items and starts from zero.",
  });
  assert.equal(result.review.level, "partial");
});
