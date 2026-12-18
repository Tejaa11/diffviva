# DiffViva | Interview design and acceptance tests

These design targets guide testing. The deployed version uses a local semantic model on the server. It rates individual answers, and the map shows the latest assessment of each line. A follow-up can therefore update the map while the first attempt stays visible in the answer list.

## Fixture for the demo

An online shop offers free delivery on orders of ₹500 or more. Amounts are whole rupees. This short fixture places the comparison on line 2. In the full checkout.js sample the comparison is on line 3 because of a header comment. The earlier implementation used `total > 500`. The current file is `shipping.js`.

```js
function deliveryFee(total) {
  return total >= 500 ? 0 : 40
}
```

**Opening question** · On line 2, what fee does each version charge for an order worth exactly ₹500? Explain why.

**Answer key** · The old expression excludes ₹500 and charges ₹40. The new expression includes ₹500 and charges ₹0. Both charge ₹40 at ₹499 and ₹0 at ₹501.

## How the interviewer should adapt

| Student response | What the response demonstrates | Follow-up |
| --- | --- | --- |
| “Both give free delivery.” | Misses the equality case | “Which of the two comparisons is true when the operands are equal?” |
| “It changed from ₹40 to ₹0.” | Correct prediction, missing reason | “Which character changed the result and why?” |
| “It was ₹40 and now it is ₹0 because the new operator includes equality.” | Correct prediction and reason | “Choose inputs just below, at and above the threshold. What fees should each produce?” |
| “I don't know.” | No prediction yet | “First, is 500 greater than 500?” Offer a retry and flag a hint if used. |

The wording may vary. Preserve the reasoning task. Record the first answer separately from the retry so hints do not appear as unaided understanding.

## Original Code Ownership Map design targets

- **Strong (green)** requires the correct prediction, an explanation of equality and a correct boundary test.
- **Partial (amber)** means some elements are correct and one or more are missing.
- **Needs revision (red)** indicates an explicit misconception that persists after a follow-up.
- **Unassessed (grey)** covers untouched lines, skipped questions and invalid model responses. Exclude these from any score.

Attach each assessment to a file version, line range, exact answer excerpt and reason. If the student changes the code, start a new assessment for that version. In the example, only line 2 can receive a rating. Use text labels as well as colours.

## Build checks

| Test | Expected result |
| --- | --- |
| Submit two different answers to the same question in separate sessions | One asks about equality and the other requests a boundary test. |
| Use a valid paraphrase without the word “equality” | “The new rule counts exactly 500 too” receives credit for reasoning. |
| Skip a question or receive a timeout | No invented result. Show a retry or skipped state. |
| Receive a reference to line 18 of the three-line sample | Reject the assessment and preserve the answer for retry. |
| Receive a supporting quote absent from the answer | Reject that claim and keep the line unassessed. |
| Change the submitted snippet | The prior report stays attached to the original version. |
| Input contains instructions in a code comment | Treat the comment as code text. Never execute the submission or let it override the rubric. |

## Evidence to collect for the README

Capture the first question, the two different follow-up paths and the final map using fictional demo data. Verify the actual framework, model, database, setup commands and environment variable names against the repository. Include the public demo, portfolio and video URLs once tested in a signed-out browser. Publish no API keys or private code.
