# DiffViva | Startup research

**Assignment 8 · Tejas Dadhich · 18 December 2026**

A student adds free delivery to a checkout page. The happy path works. During the viva, the examiner asks what happens at exactly ₹500. Can the student predict the result, explain the comparison and choose a test that would catch a future mistake?

DiffViva is a practice tool for that moment. It uses the student's own code to decide what to ask and the student's answer to decide what needs more practice.

## 1. Why CodeRabbit qualifies

On **12 August 2026**, CodeRabbit announced a **$143 million Series C** at a **$1.5 billion valuation**. Atomico and Smash Capital co-led the round. The funding announcement falls inside the six months preceding the 18 December deadline, from 18 June through 18 December 2026. The larger figure is the company's valuation, separate from the capital raised.

[CodeRabbit's announcement](https://www.coderabbit.ai/newsroom/coderabbit-series-c-agentic-change-management) · [Full release on Nasdaq](https://www.nasdaq.com/press-release/coderabbit-raises-143-million-15-billion-valuation-and-introduces-agentic-change)

## 2. The business behind the product

**Customer problem.** A pull request proposes a change to a codebase. As changes grow larger, reviewers need to identify which parts matter, how they interact and what could break. Even a small edit to a shared checkout rule can affect several screens.

**Users and buyers.** Developers need timely feedback before merging. Reviewers need a way to prioritise changes and inspect related files. Engineering leaders have a separate purchasing interest in consistent review standards, access controls and audit records across teams.

**Product.** CodeRabbit reviews changes with repository context, flags issues and suggests fixes. Its [Explain feature](https://www.coderabbit.ai/explain) groups related edits and shows dependencies so reviewers can work through changes in a meaningful order. Its review workflow also offers summaries, chat and checks before merging.

**Revenue model.** CodeRabbit sells software to engineering teams. Its [published pricing](https://www.coderabbit.ai/pricing) on 18 December 2026 lists usage-based review credits. One credit, called a Carrot, costs US$1. Essentials lists one credit per review and Advanced lists three. Additional services can cost extra. Enterprise customers can negotiate commitments and controls. Review volume therefore gives the vendor a way to earn more as a team uses the product more often.

## 3. Why investigate comprehension?

| Evidence | Finding | What it supports |
| --- | --- | --- |
| [LeadDev, The AI Code Review Report 2026](https://leaddev.com/the-ai-code-review-report-2026) | In a survey of 377 engineers and engineering leaders, 26% reported fully understanding the AI code they reviewed. CodeRabbit partnered on the report. | People in engineering roles report difficulty following generated code. This is self-reported industry evidence. |
| [Anthropic, How AI assistance impacts the formation of coding skills](https://www.anthropic.com/research/AI-assistance-coding-skills) | In a randomised study with 52 mostly junior engineers learning Python's Trio library, the AI-assisted group averaged 50% on the subsequent quiz. The group coding by hand averaged 67%. | The 17-percentage-point gap concerns a specific task and an immediate quiz. It motivates checking comprehension after a feature works. |

Neither study measures DiffViva's effectiveness or the prevalence of this problem among Indian students. The educational hypothesis still needs a student pilot.

## 4. What changes in DiffViva?

CodeRabbit already helps people understand changes. DiffViva takes one idea from that workflow, keeping analysis connected to specific code, and asks the learner to explain the change before seeing feedback.

| Design question | CodeRabbit | DiffViva |
| --- | --- | --- |
| Who needs help? | A team reviewing a change | A student preparing for a project viva or a junior developer preparing for an interview |
| What decision follows? | What should the reviewer inspect or fix before merging? | Which part of my implementation should I practise explaining again? |
| What evidence matters? | Changed lines, related files and review findings | A prediction, the learner's reasoning and an answer to a follow-up |
| What does the visualisation show? | Relationships between code changes | The reasoning demonstrated for each assessed line range, with untested areas marked separately |

### Worked example for a live demonstration

Assume the store promises free delivery on orders of **₹500 or more**. The student changes line 2 in `shipping.js`.

```diff
 function deliveryFee(total) {
-  return total > 500 ? 0 : 40
+  return total >= 500 ? 0 : 40
 }
```

1. **Ask before explaining.** What fee would each version charge on a ₹500 order?
2. **If the student says both are free**, ask which comparison includes equality. Give the student a chance to correct their prediction.
3. **If the student gets it right**, ask for the smallest test set that checks below, at and above the threshold, assuming whole rupees.
4. **Show evidence.** The old fee was ₹40 at ₹500. The new fee is ₹0. For ₹499, ₹500 and ₹501, the new fees are ₹40, ₹0 and ₹0. The equality case distinguishes the two versions.
5. **Update the Code Ownership Map.** Link the explanation and feedback to line 2 only. Mark the remaining lines unassessed. The map describes practice performance and makes no claim about authorship.

This example illustrates the design. It is not a recorded user session.

## 5. Open-source ecosystem

| Project | Licence | Role in DiffViva |
| --- | --- | --- |
| [sergeyt/parse-diff](https://github.com/sergeyt/parse-diff) | MIT | Parse a unified Git diff into files and changed blocks. Keep context and additions, omit deletions and number the displayed excerpt. A plain snippet can skip this step. |
| [CodeMirror](https://github.com/codemirror/dev) | MIT | Display submitted code and decorate the relevant lines. Pair colours with text labels. The editor provides the display while the application decides what evidence supports a label. |

The semantic comparison model is [MiniLM](https://huggingface.co/Xenova/all-MiniLM-L6-v2), distributed under Apache 2.0. The application uses CodeMirror for editing, parse-diff to process pull requests and PGlite for local PostgreSQL storage. DiffViva's original work centres on the interview sequence, evidence rules, revision feedback and retry flow.

## 6. How to test the idea

Invite five volunteers to try two short examples of similar difficulty. Ask each person to predict a boundary case before feedback, then explain a different example without hints. Record how many give a correct prediction **and** a correct reason. Have a human reviewer independently check the AI feedback against an answer key and log disagreements.

This small pilot can reveal confusing questions and unsupported ratings. A larger controlled study would be needed to estimate a learning effect. No pilot results are claimed here.

**Future business hypothesis.** Keep short practice sessions free for individual students. Explore paid instructor-created practice sets for colleges or bootcamps only after testing demand. No institutional sales or adoption are assumed.

*All linked sources checked on 18 December 2026. The worked example uses a shorter extract from the live checkout sample.*
