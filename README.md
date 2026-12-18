# DiffViva

**Can you explain the code you ship?** Practice a viva using your own code, answer questions about specific lines, and revisit the reasoning behind each answer.

[Try DiffViva](https://diffviva-tejaa11.vercel.app) · [Startup research](docs/startup-research.md) · [Interview design](docs/interview-design.md) · [Research report](docs/DiffViva-research.pdf)

![DiffViva editor with checkout.js and interview preferences](docs/workspace.jpg)

## The problem

A student can demonstrate a working feature and still struggle to predict what a one-character change does. Generic interview questions rarely reach that line of code. DiffViva lets the student practise explaining it before an evaluator asks.

## Try a three-question interview

1. Leave **checkout.js** and **College viva** selected, choose **3**, then start.
2. Compare the old and new delivery fees at exactly ₹500. An answer that misses equality leads to an operator question. A correct explanation leads to boundary tests.
3. Check the highlighted lines, try a hint or skip, then review the map. Use **History** to return to a session or delete it. **Save report** downloads a text copy with the code snapshot.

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

The server encodes the answer and two reference explanations, mean-pools the non-padding token vectors, normalises them, then compares them using cosine similarity. It uses the closer reference as a signal of conceptual overlap. For general questions, thresholds of 0.28 and 0.53 separate weak, partial and stronger matches, with additional checks for detail and relevant identifiers. These are design choices, not calibrated probabilities.

Numbers and comparisons need separate checks because “40” and “0” can appear in very similar sentences. The checkout example checks amounts and equality explicitly. For some pasted expressions, the server derives a concrete input and answer without running the student's code. A weak answer can trigger a targeted follow-up. The map shows the most recent assessed result per line. The answer list preserves earlier attempts, hints and skips.

![Interview report and highlighted Code Ownership Map](docs/report.jpg)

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
npm run build
npm run preview
```

The tests cover the fee change, answer-dependent routing, skipped answers, out-of-range citations, fabricated quotes, parsing a diff, a real MiniLM assessment, eight-question sessions and new arithmetic examples. To deploy, import the repository in Vercel with the included configuration. Serve the full project because static-only hosting omits the API functions.

## Scope and limitations

- Use public or fictional code only. The browser sends code and answers to the API. The application does not execute submitted code or use a shared history database. Clearing site data deletes local sessions. Changing browsers or devices does not carry them over.
- The default engine combines a pretrained semantic model with authored question patterns. It does not generate unrestricted text. The checkout exercise has the most specific rubric. Unrecognised constructs receive broader reflection prompts. An optional gateway adapter is disabled in the public configuration.
- The separate **Guided practice** option in the guest menu uses a fixed rule set without model inference.
- Semantic similarity can miss negation or reward a plausible but incorrect explanation. The assessment is a practice aid. It cannot verify authorship or grade a student reliably.
- Limit snippets to 12,000 characters. Public PR imports are limited to small diffs and depend on GitHub's unauthenticated rate limits.

## Future work

Evaluate the rubric against independently reviewed answers, expand syntax-aware questions across languages, and compare repeat attempts on equivalent examples. An opt-in account system could enable cross-device history.

**Built for Assignment 8 by Tejas Dadhich.** AI-assisted implementation with Codex. See the research notes for sources and the proposed student pilot.
