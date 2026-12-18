<p align="center">
  <a href="https://diffviva-tejaa11.vercel.app/"><img src="public/mark.svg" width="64" height="64" alt="DiffViva home"></a>
</p>

<h1 align="center">DiffViva</h1>

<p align="center">
  <strong>Can you explain the code you ship?</strong><br>
  Practise a technical interview on your own code. Predict what happens, explain why, and retry the lines you missed.
</p>

<p align="center">
  <a href="https://diffviva-tejaa11.vercel.app/"><strong>Start a live interview ↗</strong></a>
  &nbsp; · &nbsp; <a href="docs/interview-design.md">Try three demos</a>
  &nbsp; · &nbsp; <a href="#how-it-works">Architecture</a>
  &nbsp; · &nbsp; <a href="#run-locally">Run locally</a>
  &nbsp; · &nbsp; <a href="docs/DiffViva-research.pdf">Research PDF</a>
</p>

[![DiffViva workspace with the checkout example, three interview modes and a choice of three, five or eight questions](docs/workspace.jpg)](https://diffviva-tejaa11.vercel.app/)

## One character, three different interviews

A student demos a checkout that promises free delivery on orders of ₹500 or more. The demo works at ₹600. The examiner asks what changed for someone spending **exactly ₹500**.

```diff
- return total > 500 ? 0 : 40;
+ return total >= 500 ? 0 : 40;
```

[Open DiffViva](https://diffviva-tejaa11.vercel.app/), keep **checkout.js** and **College viva** selected, choose **3** questions and start. Try one of these answers on line 3.

| Your first answer | Rating | Next task |
| --- | --- | --- |
| “Both give free delivery.” | Needs revision | Identify the inclusive operator and the new fee. |
| “The fee changed from ₹40 to ₹0.” | Partial | Explain what changed in the comparison. |
| “Old fee ₹40, new fee ₹0 because the new rule includes equality.” | Strong | Predict the fees at ₹499, ₹500 and ₹501. |

The first question uses rules to check the fees and the reason separately. **To see the AI comparison**, choose **Load sample → search.py**, finish an interview and expand **How this was checked** in the report.

<details>
<summary><strong>Try your own code</strong> · Change the threshold and see the questions change</summary>

Paste this JavaScript into the editor and start a College viva.

```js
function discount(points) {
  return points >= 80 ? 10 : 0;
}
```

Explain why the condition is true at 80. DiffViva asks which input would reveal a change from `>=` to `>`. If you miss the equality case, it asks you to trace 79, 80 and 81. Now replace 80 with 120 and start again. The new boundary should follow your edit.

[See the complete examples and expected outcomes](docs/interview-design.md)

</details>

## From a first attempt to a better answer

1. **Bring a snippet.** Paste code, upload a text file or import a small public GitHub pull request. For imports, line numbers refer to the displayed excerpt.
2. **Choose the kind of practice.** College viva focuses on explaining logic, Technical interview on tracing behaviour and Deep code review on trade-offs and edge cases. Choose 3, 5 or 8 questions.
3. **Review the highlighted lines.** The Code Ownership Map shows the latest assessment for each line. Skipped questions leave the line unchanged. Untouched lines stay grey.
4. **Retry one question.** Compare your first and latest answers, reopen the session in **History** or download a text report with the code snapshot and all attempts.

In this Python session, the student first thought that equal search bounds meant an empty interval. After tracing a one-element list, they explained why one candidate remains. The retry raised the strong-answer count from **2 to 3**. Only two lines are marked because two questions covered the same line.

![Binary search report showing the original misconception and corrected explanation beside lines 3 and 4](docs/retry.jpg)

[Interview screen](docs/interview.jpg) · [Checkout report](docs/report.jpg) · [Mobile workspace](docs/mobile.jpg)

## How it works

![The browser sends code and an answer to a Node.js function on Vercel. The coach returns feedback and the next question. PGlite saves attempts in the browser.](docs/architecture.svg)

| Layer | What happens | Source |
| --- | --- | --- |
| React, Vite and CodeMirror | The editor captures the interview snapshot and highlights the lines under discussion. | [Workspace](src/main.jsx) · [Editor](src/Editor.jsx) |
| GitHub import | `POST /api/pull` fetches a public diff from GitHub and keeps additions and surrounding context. | [Pull request handler](api/pull.js) |
| Node.js and Zod | `POST /api/viva` checks the session, validates line references and verifies that quoted evidence occurs in the answer. | [API](api/viva.js) · [Validation](server/interview.js) |
| Interview coach | The server masks comments and strings, recognises supported code patterns and selects a follow-up from the answer. | [Syntax analysis](server/analysis.js) · [Routing](server/coach.js) |
| PostgreSQL in the browser | PGlite stores session snapshots in IndexedDB. A retry appends a new attempt while preserving the original. | [Storage](src/db.js) · [Report logic](src/review.js) |

### Where AI affects the result

The public app uses **MiniLM** to compare explanations. The questions come from authored patterns and the submitted code. The bundled model runs on the server through ONNX Runtime without an external inference key.

- **Explanations.** The [sentence encoder](server/semantic.js) converts the answer and two valid explanations into vectors. The higher of the two cosine similarities helps determine the rating. Selected [search and cache questions](server/concepts.js) also compare the answer with a common misconception.
- **Predictions.** [Numeric checks](server/probes.js) verify concrete results. Some combine those checks with MiniLM. The [checkout fee question](server/rubric.js) and the separate **Guided practice** exercise use rules alone.

<details>
<summary><strong>Why similarity alone can mislead</strong> · A real failure from the cache example</summary>

With room for two keys, writing A, B and C should evict A. One correct explanation scored **0.577** against the closest valid reference and **0.903** against the misconception. The wrong explanation used much of the same vocabulary but named a different key.

DiffViva now checks the evicted key and the surviving pair explicitly. Similarity still helps assess the reasoning. These scores measure semantic proximity and cannot establish correctness.

[Read the scoring walkthrough](docs/viva-guide.md) · [Inspect the regression cases](scripts/evaluate.mjs)

</details>

> [!IMPORTANT]
> Use public or fictional snippets only. The API receives your code and answers for analysis. DiffViva never executes submitted code. History stays in this browser profile, and clearing site data removes it. Downloaded reports include the source.
>
> Ratings are for practice. The model can miss negation, and unfamiliar syntax can lead to general questions. The map cannot prove authorship.

## Startup research and original contribution

[CodeRabbit announced a $143 million Series C on 12 August 2026](https://www.coderabbit.ai/newsroom/coderabbit-series-c-agentic-change-management), within six months of the 18 December assignment deadline. It helps engineering teams review changes in context and sells [usage-based reviews and enterprise plans](https://www.coderabbit.ai/pricing).

DiffViva takes that line-level context into an oral exam. The learner predicts a result before seeing feedback. Their explanation determines the next question, and the report keeps both attempts so they can see which part of their reasoning changed.

[Research and sources](docs/startup-research.md) · [Research report (PDF)](docs/DiffViva-research.pdf) · [Technical viva guide](docs/viva-guide.md)

## Run locally

Use **Node.js 24** and **npm**. The repository includes the model weights and tokenizer. The default setup needs no account, API key or separate database server.

```sh
git clone https://github.com/Tejaa11/diffviva.git
cd diffviva
npm ci
npm run dev
```

Open the URL Vite prints. The [Vite configuration](vite.config.js) serves the same API handlers during development and preview.

### Verify the implementation

| Command | What to look for |
| --- | --- |
| `npm test` | 20 [automated tests](tests) covering line references, routing, diff parsing, scoring and retry history |
| `npm run evaluate` | Expected and actual ratings for 20 [authored examples](scripts/evaluate.mjs), with similarity values where applicable |
| `npm run build` | A production frontend in `dist/` |
| `node scripts/smoke.mjs https://diffviva-tejaa11.vercel.app` | A [live check](scripts/smoke.mjs) of the frontend bundle, two JavaScript follow-ups, a Python retry and rejection of comment-only input |

The evaluation examples helped shape the rubrics. Passing them shows that known cases still work. Measuring accuracy requires independently labelled answers.

<details>
<summary><strong>Preview locally or deploy your own instance</strong></summary>

After building, run `npm run preview`. In a second terminal, run `node scripts/smoke.mjs` if preview is on port 4173. Otherwise, pass the URL printed by Vite as the first argument.

To deploy on Vercel, import the repository root. The [deployment configuration](vercel.json) bundles the model and WebAssembly runtime with the interview function. Uploading only `dist/` leaves out both API handlers.

The API accepts up to 12,000 characters of code and 1,500 per answer. A snippet must have at least eight characters after trimming whitespace. If a public pull request exceeds the import limits or GitHub rate-limits the request, paste a smaller excerpt.

</details>

## Open-source components

| Project | Licence | Role |
| --- | --- | --- |
| [CodeMirror](https://github.com/codemirror/dev) | MIT | Editing and syntax analysis |
| [parse-diff](https://github.com/sergeyt/parse-diff) | MIT | Unified diff parsing |
| [PGlite](https://github.com/electric-sql/pglite) | Apache 2.0 | Browser-local PostgreSQL |
| [MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2) | [Apache 2.0](model/LICENSE) | Pretrained sentence embeddings · [Attribution](model/NOTICE.md) |
| [ONNX Runtime](https://github.com/microsoft/onnxruntime) | MIT | Server-side inference |

## Next steps

- Test unseen answers with independent reviewers, starting with confident but incorrect explanations.
- Add side-by-side code changes so learners can write a test that distinguishes two versions.
- Measure retention by asking a related question on a fresh example in a later session.

---

Built by **[Tejas Dadhich](https://github.com/Tejaa11)** for Assignment 8, the AI-Powered Startup Replication Challenge. Development assisted by Codex.
