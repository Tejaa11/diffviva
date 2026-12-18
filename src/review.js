// A retry is an additional observation. Never rewrite the original attempt.
export function summarise(s) {
  const turns = [...s.turns];
  const marks = new Map();
  const mark = (t) => {
    if (t.skipped) return;
    for (let line = t.start; line <= t.end; line++)
      marks.set(line, t.review.level);
  };
  turns.forEach(mark);
  const retries = s.retries || [];
  for (const retry of retries) {
    turns[retry.index] = retry;
    mark(retry);
  }
  const answered = turns.filter((t) => !t.skipped);
  const strong = answered.filter((t) => t.review.level === "strong").length;
  const firstStrong = s.turns.filter((t) => t.review.level === "strong").length;
  const improved = turns.filter(
    (t, i) =>
      t.review.level === "strong" &&
      s.turns[i].review.level !== "strong" &&
      !s.turns[i].skipped,
  ).length;
  return { turns, marks, answered, strong, firstStrong, improved, retries };
}
export function attemptPayload(s, index, answer) {
  const { text, hint, start, end } = s.turns[index];
  return {
    code: s.code,
    lang: s.lang,
    mode: s.mode,
    count: s.count,
    practice: s.practice,
    q: { text, hint, start, end },
    turns: s.turns.slice(0, index),
    answer,
    skipped: false,
    hint: false,
    recheck: true,
  };
}
export function addRetry(s, index, answer, review) {
  const updated = {
    ...s.turns[index],
    answer,
    review,
    index,
    previouslySkipped: s.turns[index].skipped,
    skipped: false,
    usedHint: false,
    at: Date.now(),
  };
  return { ...s, retries: [...(s.retries || []), updated] };
}
