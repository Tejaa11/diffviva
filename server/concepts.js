// Each reference pair has a contrasting misconception. Syntax determines
// applicability, while the sentence encoder scores the learner's explanation.
const concepts = [
  {
    pattern: /while\s+(\w+)\s*<=\s*(\w+)/,
    requires: /\bmid\b.*\/\/\s*2|Math\.floor/,
    text: "Why does the search use $1 <= $2 here? What could a strict comparison miss?",
    hint: "Consider the last step when the two bounds point to one candidate.",
    key: "Equal bounds leave one candidate to check. A strict comparison could miss that final match.",
    example:
      "When both indices coincide there is still one element left. Using < skips it.",
    misconception:
      "Equal bounds mean the search is empty so both comparisons always produce the same answer.",
    revision: "Trace a one-element list when the target is present.",
    evidence: [
      /one|single|final|last|remaining|same index/i,
      /skip|miss|strict|check|test|inspect|less than|</i,
    ],
    contradiction:
      /no (?:elements?|candidates?) (?:remain|left)|both .*same (?:result|answer)|empty (?:range|interval) when equal/i,
    type: "logic",
  },
  {
    pattern: /\b(\w+)\s*=\s*\((\w+)\s*\+\s*(\w+)\)\s*\/\/\s*2/,
    text: "When $2 is 2 and $3 is 5, what value goes into $1? Explain the division.",
    hint: "First add the bounds, then identify what // does to a fractional result.",
    key: "The sum is 7. Python floor division gives 3, a whole index rather than 3.5.",
    example:
      "Seven divided by two rounds down to the integer three because of the double slash.",
    misconception:
      "Python keeps the decimal point so the middle index is three and a half.",
    revision: "Repeat with bounds 1 and 3 and compare the two results.",
    evidence: [/\b3\b|three/i, /floor|round.*down|integer|\/\/|discard|drop/i],
    contradiction: /^(?:it is |the result is |mid = )?(?:4|3\.5)\s*[.!]?$/i,
    type: "trace",
  },
  {
    pattern: /(\w+)\s*=\s*mid\s*\+\s*1\b/,
    requires: /while[\s\S]*\bmid\b/,
    text: "Why advance $1 past mid instead of assigning mid itself? Trace a two-element interval.",
    hint: "For bounds 0 and 1, floor division picks index 0.",
    key: "The middle candidate was already checked. Moving past it shrinks the interval and prevents a repeated midpoint.",
    example:
      "Without plus one the low index may stay unchanged and the search can loop forever.",
    misconception:
      "Setting the lower bound to mid always makes progress. The plus one is optional.",
    revision: "Trace a target larger than either item in a two-element list.",
    evidence: [
      /loop|progress|repeat|stuck|infinite|unchanged|shrink/i,
      /mid|index|bound|two|0/i,
    ],
    type: "review",
  },
  {
    pattern: /\b(\w+)\.delete\((\w+)\)/,
    requires: /new Map[<(][\s\S]*\.set\(/,
    text: "Why delete $2 before setting it again in $1? How does this affect the order of keys?",
    hint: "Separate updating the value of an existing key from inserting a fresh key.",
    key: "A Map keeps insertion order. Deleting and reinserting the key moves it to the end, so it is treated as the newest entry.",
    example:
      "Updating a value alone keeps its old position. Removing and adding again refreshes the key’s position.",
    misconception:
      "Setting an existing key always moves it to the end by itself. The deletion has no effect.",
    revision: "Write A, B, A and inspect the key order before adding C.",
    evidence: [
      /order|position|newest|end|last|recent/i,
      /insert|delet|add|set|remov|mov/i,
    ],
    type: "logic",
  },
  {
    check: cacheTrace,
    pattern: /(\w+)\.size\s*>\s*([a-zA-Z_]\w*)/,
    requires: /new Map[<(][\s\S]*\.keys\(\).next\(\)/,
    text: "With $2 set to 2, what happens after writing three different keys A, B and C in order? Explain which keys remain.",
    hint: "Check the size after each insertion. The iterator starts at the oldest key.",
    key: "The third write exceeds capacity. A is oldest and is removed. B and C remain.",
    example:
      "A is evicted first because it was inserted earliest, so the map keeps B and C.",
    misconception:
      "The cache evicts the most recent key C so it keeps A and B.",
    revision:
      "Repeat with A, B, A and C to see how a repeated write affects eviction.",
    evidence: [
      /\ba\b/i,
      /\bb\b/i,
      /\bc\b/i,
      /oldest|first|order|earliest|capacity|limit|fifo/i,
    ],
    contradiction:
      /(?:remove|evict|delete)s? (?:key )?c\b|\bc (?:is |gets )?(?:removed|evicted)/i,
    type: "trace",
  },
  {
    pattern: /\b(\w+)\.keys\(\)\.next\(\)/,
    requires: /new Map[<(]/,
    text: "Does this choose the smallest key or the earliest inserted key in $1? Why does the distinction matter?",
    hint: "Think about the iteration order guaranteed by a JavaScript Map.",
    key: "Map iteration follows insertion order. The first key is the oldest remaining entry, regardless of numeric or alphabetical order.",
    example:
      "It selects the earliest insertion, so a later smaller key cannot jump to the front.",
    misconception:
      "Keys are sorted alphabetically or numerically and the smallest key is selected first.",
    revision:
      "Insert keys 8 and 2 in that order. Predict which key the iterator returns first.",
    evidence: [/insert|oldest|earliest/i, /order|first|sort|small|numeric/i],
    type: "review",
  },
];
export function conceptCards(lines, mode) {
  const code = lines.map(([line]) => line).join("\n");
  const priority = ["logic", "trace", "review"][mode];
  return concepts
    .flatMap(({ pattern, requires, ...card }) => {
      if (requires && !requires.test(code)) return [];
      const row = lines.find(([line]) => pattern.test(line));
      if (!row) return [];
      const match = row[0].match(pattern);
      if (match.slice(1).some((v) => v.length > 40)) return [];
      const text = card.text.replace(/\$(\d)/g, (_, n) => match[n]);
      return [
        { ...card, text, start: row[1] + 1, end: row[1] + 1, kind: "concept" },
      ];
    })
    .sort((a, b) => Number(b.type === priority) - Number(a.type === priority));
}
export function assessConcept(card, answer, [key, example, misconception]) {
  const fit = Math.max(key, example);
  if (card.check) return card.check(answer, fit);
  if (
    card.contradiction?.test(answer) ||
    misconception > fit + 0.035 ||
    fit < 0.23
  )
    return "revise";
  const complete = card.evidence.every((re) => re.test(answer));
  return complete && fit >= 0.4 && fit >= misconception ? "strong" : "partial";
}

// Sentence similarity cannot reliably distinguish a permutation of A, B and C.
// Check the named eviction and the surviving pair before considering the rationale.
function cacheTrace(answer, fit) {
  const a = answer.toLowerCase();
  const evicted = [
    ...a.matchAll(
      /\b(?:remove|evict|drop|delete)s? (?:key )?([abc])\b|\b([abc]) (?:is |gets |was )?(?:removed|evicted|dropped|deleted)\b/g,
    ),
  ].map((m) => m[1] || m[2]);
  const survivors = [
    ...a.matchAll(
      /\b(?:remain(?:ing)?(?: keys)?(?: are)?|keeps?|left|retains?)\W+(?:keys )?([abc])\W+(?:(?:and|&)\s+)?([abc])\b|\b([abc])\W+(?:(?:and|&)\s+)?([abc]) (?:are )?(?:left|remain|stay|survive)/g,
    ),
  ].map((m) => [m[1] || m[3], m[2] || m[4]].sort().join(""));
  if (evicted.some((k) => k !== "a") || survivors.some((pair) => pair !== "bc"))
    return "revise";
  if (!survivors.length && !evicted.length)
    return fit >= 0.3 ? "partial" : "revise";
  if (/newest|most recent|last inserted/.test(a) && !/oldest|earliest/.test(a))
    return "revise";
  return survivors.length && /oldest|first|earliest|fifo/.test(a) && fit >= 0.32
    ? "strong"
    : "partial";
}
