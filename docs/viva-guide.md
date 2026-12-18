# DiffViva · Technical viva guide

[Live workspace](https://diffviva-tejaa11.vercel.app) · [Source code](https://github.com/Tejaa11/diffviva) · [Worked examples](interview-design.md) · [Research](startup-research.md)

## What is original here?

CodeRabbit brings feedback to the lines being reviewed. DiffViva asks the learner to predict a result before seeing the explanation. It uses that prediction to choose the next question. The learner can then revisit a weak answer against the same code snapshot.

A useful example is `low <= high`. When the bounds meet, one candidate remains. A student who thinks the interval is empty gets a one-element trace. A student who understands that detail can move on to how the midpoint is calculated.

## What happens after a click?

| Stage | Implementation | Design decision |
| --- | --- | --- |
| Capture | [Editor](../src/Editor.jsx) and [workspace](../src/main.jsx) | Freeze the code, language, mode and question count when an interview starts. |
| Import | [Pull request API](../api/pull.js) | Request a diff from GitHub, retain additions and context and let the learner select a file. References use the displayed excerpt's line numbers. |
| Analyse | [Syntax filtering](../server/analysis.js), [numeric probes](../server/probes.js) and [concepts](../server/concepts.js) | Mask comments and strings while preserving line positions. Recognise selected constructs and derive bounded questions without executing submitted code. |
| Assess | [Viva API](../api/viva.js), [coach](../server/coach.js) and [rubrics](../server/rubric.js) | Reconstruct the question from the snapshot, check the answer and choose the next question. An unsupported pattern falls back to a more general prompt. |
| Validate | [Request and response schemas](../server/interview.js) | Check limits, line ranges and whether the quoted evidence actually occurs in the submitted answer. A skip produces no rating. |
| Save | [Database](../src/db.js) and [report logic](../src/review.js) | Store a JSON snapshot in a PostgreSQL table using PGlite in the browser. Append retries in chronological order. Recompute latest line ratings from the original turns followed by retries. |

## Where does AI affect the outcome?

[MiniLM](../server/semantic.js) is a pretrained sentence encoder running in the Node function through ONNX Runtime. The bundled model works without a paid inference account. Each text is limited to 128 tokens for encoding. The server pools non-padding token vectors and normalises the result. The dot product of two unit vectors is their cosine similarity.

For general explanations, the larger similarity to two valid references supplies the main signal. A result below 0.28 generally receives **Needs revision**. A result at or above 0.53 can receive **Strong** when the answer has enough detail. Other cases can receive **Partial**. Selected search and cache questions also compare the response with a misconception and check required facts. Numeric checks can override similarity. The public app uses authored prompts and this encoder. A separate generative adapter is disabled.

### A failure that changed the design

The cache in **cache.ts** has capacity two. After inserting A, B and C, it removes A and retains B and C. In a local evaluation, the answer “A is the oldest key, so the cache evicts A and keeps B and C” had similarity **0.577** to the closer correct reference and **0.903** to the misconception. The sentences shared much of their wording even though they named different keys.

A similarity-only decision would reject this correct explanation. The revised check extracts the evicted key and the surviving pair, checks the reason for eviction and uses similarity as a supporting signal. The test suite includes wrong evictions as well as the valid one.

| Python search answer | Closer valid reference | Misconception | Result |
| --- | ---: | ---: | --- |
| The interval is empty when equal. Both comparisons produce the same result. | 0.479 | 0.639 | Needs revision |
| When the bounds meet one element remains. A strict inequality would skip the last candidate. | 0.540 | 0.505 | Strong |

The displayed values are rounded. They measure similarity, with no claim that they estimate the probability of correctness. Run `npm run evaluate` to inspect all 20 authored cases. The cases helped develop the rules, so they cannot establish real-world accuracy.

## What does the progress measure?

The report counts each question once, using its latest attempt. **Improved to strong** counts questions that started partial or needing revision and are now strong. A previously skipped question does not count as an improvement. Immediate retries can reflect memory of a hint. An independent measure of learning would require a fresh example and a delayed test.

## What are the constraints?

- **Privacy** · The browser sends code and answers to the server. Use public or fictional inputs. Saved history belongs to this browser profile. Clearing site data removes the history. A downloaded text report includes the code.
- **Coverage** · Pattern recognition can misread unfamiliar syntax. The system cannot check every program path. Longer explanations may lose detail beyond the encoder's token limit.
- **Validity** · Similarity can miss negation, and phrase checks can miss valid paraphrases. A green line describes the latest practice response. It cannot prove who wrote the code.
- **Next experiment** · Ask independent reviewers to label unseen answers without seeing DiffViva's ratings. Compare agreement separately for correct, incomplete and incorrect explanations. Track false strong ratings first, then test transfer to new examples.
