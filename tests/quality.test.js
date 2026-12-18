import test from "node:test";
import assert from "node:assert/strict";
import { examples } from "../src/samples.js";
import { codeLines, traceCards, gradeTrace } from "../server/analysis.js";
import { coach } from "../server/coach.js";
import { input, validate, practice } from "../server/interview.js";
import { addRetry, attemptPayload, summarise } from "../src/review.js";
import handler from "../api/viva.js";

const start = async (snippet, mode = 0) => {
  const s = input.parse({ ...snippet, mode, count: 3, turns: [] });
  return { ...s, q: (await coach(s)).next };
};
const answer = async (session, answer) => {
  const s = input.parse({ ...session, answer });
  return validate(await coach(s), s);
};
const discount = {
  code: "function discount(points) {\n  return points >= 80 ? 10 : 0;\n}",
  lang: "JavaScript",
};
test("syntax analysis hides fake conditions and retains line positions", async () => {
  const js =
    '/* score < 100\n until >= 50 */\nconst msg="if (x > 8)";\nreturn total >= 34;';
  const cleaned = codeLines(js, "JavaScript");
  assert.deepEqual(
    cleaned.map((row) => row[1]),
    [2, 3],
  );
  assert(!cleaned[0][0].includes("if"));
  const { q } = await start({ code: js, lang: "JavaScript" });
  assert.equal(q.start, 4);
  assert.match(q.text, /total >= 34/);
  const python = codeLines(
    '# if x >= 8:\n"""x <= 2"""\nreturn n // 2',
    "Python",
  );
  assert.deepEqual(python, [["return n // 2", 2]]);
});
test("comment-only input receives a recoverable API error", async () => {
  const res = {
    setHeader() {},
    end(body) {
      this.body = JSON.parse(body);
    },
  };
  await handler(
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: {
        code: "// if total > 50",
        lang: "JavaScript",
        mode: 0,
        count: 3,
        turns: [],
      },
    },
    res,
  );
  assert.equal(res.statusCode, 422);
  assert.match(res.body.error, /Add code/);
});
test("a generic boundary question routes to a trace or a one-character change", async () => {
  const s = await start(discount);
  assert.equal(s.q.start, 2);
  assert.match(
    (await answer(s, "False because equality is excluded.")).next.text,
    /79, 80, 81/,
  );
  const a = await answer(s, "True, 80 is equal to 80 and >= is inclusive.");
  assert.equal(a.review.level, "strong");
  assert.match(a.next.text, /replaces >= with >/);
  assert.equal(a.review.evidence.method, "hybrid");
  assert.notEqual(
    (await answer(s, "True because >= excludes equality.")).review.level,
    "strong",
  );
});
test("operator traces cover positive, zero and negative thresholds", () => {
  const truth = {
    ">": "false false true",
    ">=": "false true true",
    "<": "true false false",
    "<=": "true true false",
  };
  for (const [op, outcomes] of Object.entries(truth)) {
    for (const v of [-8, 0, 53]) {
      const [trace, change] = traceCards(
        [["return x " + op + " " + v + ";", 4]],
        1,
      );
      assert.equal(trace.expected.join(" "), outcomes);
      assert.equal(trace.start, 5);
      assert.equal(
        gradeTrace(trace, outcomes + " because of the equality boundary"),
        "strong",
      );
      assert.equal(gradeTrace(change, String(v + 1)), "revise");
      assert.equal(
        gradeTrace(change, v + " passes both because both are true"),
        "revise",
      );
    }
  }
});
test("a condition with a computed right operand is outside the numeric rubric", () => {
  assert.equal(traceCards([["return amount > 5 + fee;", 0]], 0).length, 0);
});
test("checkout rules avoid reversing the fees or accepting wrong reasoning", async () => {
  const s = await start(examples[0]);
  for (const [text, level] of [
    [
      "The fee went from forty to zero because the new rule counts exactly 500.",
      "strong",
    ],
    ["Old fee was 40 and new fee is 0.", "partial"],
    ["40 to 0 because >= excludes equality.", "revise"],
    ["Old fee was 0 and new fee is 40 because >= includes equality.", "revise"],
    [
      "The fee went from 40 to 0 because the new operator excludes equality.",
      "revise",
    ],
  ]) {
    const review = (await answer(s, text)).review;
    assert.equal(review.level, level, text);
    assert.equal(review.evidence.method, "exact");
    assert.equal(practice({ ...s, answer: text }).review.level, level);
  }
});
test("a semantic comparison supplies inspectable scores for two explanations of search", async () => {
  const s = await start(examples[1]);
  const bad = await answer(
    s,
    "The interval is empty when equal. Both comparisons produce the same result.",
  );
  const good = await answer(
    s,
    "When the bounds meet one element remains. A strict inequality would skip the last candidate.",
  );
  assert.equal(bad.review.level, "revise");
  assert.equal(good.review.level, "strong");
  assert(bad.review.evidence.alternative > bad.review.evidence.match);
  assert(good.review.evidence.match > good.review.evidence.alternative);
  assert.equal(bad.next.start, 3);
  assert.equal(good.next.start, 4);
});
test("cache questions distinguish key identity from sentence similarity", async () => {
  const s = await start(examples[2], 1);
  assert.equal(
    (
      await answer(
        s,
        "A is the oldest key, so the cache evicts A and keeps B and C.",
      )
    ).review.level,
    "strong",
  );
  for (const key of ["B", "C"]) {
    assert.equal(
      (
        await answer(
          s,
          "The cache evicts " +
            key +
            " because it is the oldest. A and B remain.",
        )
      ).review.level,
      "revise",
    );
  }
});
test("rechecks preserve the original and replace only the latest line assessment", async () => {
  const s = await start(examples[1]);
  const first =
    "The interval is empty when equal. Both comparisons produce the same result.";
  const { review, next } = await answer(s, first);
  const saved = {
    ...s,
    done: true,
    turns: [
      { ...s.q, review, answer: first, skipped: false, usedHint: true },
      {
        ...next,
        review: { ...review, level: "skip" },
        skipped: true,
        answer: "",
      },
    ],
  };
  const retry =
    "When the bounds meet one element remains. A strict inequality would skip the last candidate.";
  const body = input.parse(attemptPayload(saved, 0, retry));
  assert.equal(body.turns.length, 0);
  assert.equal(body.hint, false);
  const r = validate(await coach(body), body);
  assert.equal(r.next, null);
  const updated = addRetry(saved, 0, retry, r.review);
  const stats = summarise(updated);
  assert.equal(stats.firstStrong, 0);
  assert.equal(stats.strong, 1);
  assert.equal(stats.answered.length, 1);
  assert.equal(stats.improved, 1);
  assert.equal(stats.marks.get(3), "strong");
  assert.equal(saved.turns[0].answer, first);
  assert.equal(saved.turns[0].usedHint, true);
  assert.equal(stats.turns[0].usedHint, false);
  const repeat = summarise(addRetry(updated, 0, first, review));
  assert.equal(repeat.strong, 0);
  assert.equal(repeat.retries.length, 2);
  assert.equal(repeat.marks.get(3), "revise");
  assert.equal(repeat.improved, 0);
});
test("a changed question cannot borrow an unrelated rubric", async () => {
  const s = await start(discount);
  await assert.rejects(
    answer({ ...s, q: { ...s.q, text: "A different question" } }, "True"),
    /earlier version/,
  );
});
