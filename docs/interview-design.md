# DiffViva · Three demonstrations

[Open the live app](https://diffviva-tejaa11.vercel.app) · [Technical guide](viva-guide.md) · [Startup research](startup-research.md)

Use **College viva** and **3 questions** for each example. The examples use fictional inputs. No login or API key is needed.

## 1. Change one character in checkout

The store promises free delivery at ₹500 and above. Line 3 of **checkout.js** uses `total >= 500`. The earlier version used `total > 500`.

| Subtotal | Earlier fee | Current fee | Why |
| --- | ---: | ---: | --- |
| ₹499 | ₹40 | ₹40 | Below the threshold |
| ₹500 | ₹40 | ₹0 | Only the current version accepts equality |
| ₹501 | ₹0 | ₹0 | Both versions qualify |

Try the same opening question in separate interviews to see how the follow-up changes.

| Answer | Rating | Next task |
| --- | --- | --- |
| Both give free delivery. | Needs revision | Identify the inclusive operator and the current fee. |
| The fee changed from 40 to 0. | Partial | Explain why the result changes at the threshold. |
| Old fee 40, new fee 0 because the new rule counts exactly 500 too. | Strong | Test below, at and above the threshold. |

This opening question uses rules. To see the model in action, try the Python interview below.

## 2. Try an unfamiliar function

Replace the editor contents with this JavaScript.

```js
function discount(points) {
  return points >= 80 ? 10 : 0;
}
```

The interviewer targets line 2 and asks about the comparison itself. The Boolean result and the discount amount are different quantities.

- **True, 80 is equal to 80 and >= is inclusive.** The follow-up asks which input distinguishes `>=` from `>`. At 80 the first comparison passes and the second fails.
- **False because equality is excluded.** The next question asks for results at 79, 80 and 81. The expected sequence is false, true, true.
- **Change 80 to 120 and start again.** The boundary moves with the code. A check at 80 can no longer distinguish the two operators. The correct test input is now 120.

Technical interview starts with the three-value trace. Deep code review starts with the operator change. These probes support simple integer comparisons.

## 3. Watch a misconception turn into a corrected explanation

Choose **Load sample → search.py**. The first question targets the loop on line 3.

| Step | Example answer | What to verify |
| --- | --- | --- |
| 1 | The interval is empty when equal. Both comparisons produce the same result. | Needs revision. The interviewer asks for a one-element trace. |
| 2 | For [8] and target 8 the two bounds meet at zero. The only element remains to check. A strict comparison would miss this last candidate. | Strong. The next question moves to floor division on line 4. |
| 3 | The sum is 7 and integer floor division rounds down to 3. | The report contains two strong answers out of three. |
| Retry question 1 | When the bounds meet one element remains. A strict inequality would skip the last candidate. | The report shows three strong answers. Expand the first attempt to compare. |

Open **How this was checked** for the latest answer. The two similarities compare the response with a valid explanation and a misconception. The difference can be small even when the two explanations disagree.

![A completed Python interview with the original mistake and the corrected answer](retry.jpg)

**Why only two lines are marked.** Questions 1 and 2 both concern line 3. Question 3 concerns line 4. A line keeps its latest assessment, while the answer list preserves each question. Retry 1 adds another attempt to the existing question. History still counts a single interview.

**How to repeat the checks.** The [regression examples](../scripts/evaluate.mjs) include the three cases above plus a TypeScript cache. The [deployment check](../scripts/smoke.mjs) exercises the API with fictional inputs and verifies the change in strong answers.
