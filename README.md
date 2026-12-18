# DiffViva

**Can you explain the code you ship?** Practice a viva using your own code, answer questions about specific lines, and revisit the reasoning behind each answer.

[Try DiffViva](https://diffviva-tejaa11.vercel.app) · [Startup research](docs/startup-research.md) · [Try three demos](docs/interview-design.md) · [Technical viva guide](docs/viva-guide.md) · [Research report](docs/DiffViva-research.pdf)

![DiffViva editor with checkout.js and interview preferences](docs/workspace.jpg)

## The problem

A student can demonstrate a working feature and still struggle to predict what a one-character change does. Generic interview questions rarely reach that line of code. DiffViva lets the student practise explaining it before an evaluator asks.

## Try a three-question interview

1. Leave **checkout.js** and **College viva** selected, choose **3**, then start.
2. Compare the old and new delivery fees at exactly ₹500. An answer that misses equality leads to an operator question. A correct explanation leads to boundary tests.
3. Finish the interview and select an answer. Expand **How this was checked** to see which evidence affected the rating.
4. Choose **Retry this question**. Compare the original answer with the new one. **Save report** downloads a text copy that includes the code and the retries. **History** shows progress and lets you return to a session or delete it.

For the full semantic comparison, choose **Load sample → search.py**. For a fresh example, [paste a three-line discount function](docs/interview-design.md#2-try-an-unfamiliar-function) and change the threshold yourself.

![Line-specific interview with a follow-up and feedback](docs/interview.jpg)

## Why CodeRabbit?

[CodeRabbit announced its $143 million Series C on 12 August 2026](https://www.coderabbit.ai/newsroom/coderabbit-series-c-agentic-change-management), inside the six-month funding window for Assignment 8. Atomico and Smash Capital co-led the round at a $1.5 billion valuation. The startup helps engineering teams review changes and see how related edits fit together. Its [business model](https://www.coderabbit.ai/pricing) includes per-review credits and enterprise contracts.

DiffViva adapts the idea of keeping analysis close to the changed lines. The learner must predict behaviour before seeing an explanation. Feedback depends on the explanation and can trigger a second question on the same lines.

## How it works

| Component | Implementation |
| --- | --- |
| Workspace | React, Vite and [CodeMirror](https://github.com/codemirror/dev) (MIT). Paste a snippet, upload a text file or import a small public GitHub pull request. The editor supports syntax highlighting, wrapping, copying and full-screen viewing. |
| Pull request import | A Node function accepts a public GitHub pull URL and requests the diff from a fixed GitHub API host. [parse-diff](https://github.com/sergeyt/parse-diff) (MIT) extracts file excerpts, excluding deletions. Line numbers refer to the displayed excerpt. |
| Interview API | The Node handler validates the session with Zod. It identifies code patterns, creates numeric exercises where supported and prioritises questions by mode. Each response contains a validated line range. |
| AI | [MiniLM-L6-v2](https://huggingface.co/Xenova/all-MiniLM-L6-v2) (Apache 2.0) runs on the server through [ONNX Runtime](https://github.com/microsoft/onnxruntime) (MIT). A bundled quantised model requires no paid inference account. [Model attribution](model/NOTICE.md) |
| Database | [PGlite](https://github.com/electric-sql/pglite) (Apache 2.0) runs PostgreSQL in the browser, backed by IndexedDB. A parameterised SQL upsert stores each session snapshot and its turns. |
| Hosting | Vercel serves static assets plus the Node functions in `api/`. |

### How an answer changes the next question

The server selects a question from the code and interview mode. It masks comments and quoted strings before looking for patterns. For a comparison like `points >= 80`, a correct explanation can lead to a question about changing `>=` to `>`. A mistake can lead to a trace at 79, 80 and 81.

- **Explanations** · MiniLM encodes an answer and two reference explanations. For binary search and cache questions it also encodes a common misconception. The report exposes the similarities. The model helps recognise paraphrases, while targeted checks look for key details.
- **Predictions** · Rules check results such as the fees at a threshold or the truth values of three comparisons. Some questions combine the numeric check and MiniLM. Direct rule checks skip inference.
- **Progress** · The map shows the most recent assessed result per line. An individual retry updates the count without adding a question or overwriting the first answer. Skips count as unassessed.

![Python retry showing both answers and the change from two to three strong answers](docs/retry.jpg)

See [how the scoring works](docs/viva-guide.md), including a real case where the model favoured an incorrect explanation. More screenshots show the [report](docs/report.jpg) and [mobile workspace](docs/mobile.jpg).

## Run locally

Use Node.js 24 LTS and npm. The default setup includes model files and needs no secrets.

```sh
git clone https://github.com/Tejaa11/diffviva.git
cd diffviva
npm ci
npm run dev
```

Open the URL printed by Vite. The development server maps the same API handlers used in production.

```sh
npm test
npm run evaluate
npm run build
npm run preview
```

Run `node scripts/smoke.mjs` in a second terminal while preview is on port 4173. An optional URL argument selects a different preview or deployment.

| Check | What it verifies |
| --- | --- |
| `npm test` | 20 automated tests covering routing, validation, diffs, syntax filtering, thresholds, model output, skips and retries |
| `npm run evaluate` | 20 authored regression examples across four code samples. Prints expected and actual ratings plus available cosine similarities. |
| `node scripts/smoke.mjs https://diffviva-tejaa11.vercel.app` | Fetches the published bundle and submits fictional JavaScript and Python interviews, including a retry and an invalid input. |

To deploy, import the repository in Vercel with the included configuration. Serve the full project because static-only hosting omits the API functions.

## Scope and limitations

- Use public or fictional code only. The browser sends code and answers to the API. The application does not execute submitted code or use a shared history database. Clearing site data deletes local sessions. Changing browsers or devices does not carry them over.
- The default engine combines a pretrained semantic model with authored question patterns. It does not generate unrestricted text. Questions about checkout, binary search, Map ordering and simple numeric expressions have specific rubrics. Unrecognised constructs receive broader reflection prompts. An optional gateway adapter is disabled in the public configuration.
- The separate **Guided practice** option in the guest menu uses a fixed rule set without model inference.
- Semantic similarity can miss negation or reward a plausible but incorrect explanation. The assessment is a practice aid. It cannot verify authorship or grade a student reliably.
- Limit snippets to 12,000 characters. Public PR imports are limited to small diffs and depend on GitHub's unauthenticated rate limits.

## Future work

Evaluate the rubric against independently reviewed answers, expand syntax-aware questions across languages, and compare repeat attempts on equivalent examples. An opt-in account system could enable cross-device history.

**Built for Assignment 8 by Tejas Dadhich.** AI-assisted implementation with Codex. See the research notes for sources and the proposed student pilot.
