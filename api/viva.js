import { allowed, send } from "../server/http.js";
import { coach } from "../server/coach.js";
import { input, interview, practice, validate } from "../server/interview.js";
export default async function handler(req, res) {
  if (!allowed(req, res)) return;
  const result = input.safeParse(req.body);
  if (!result.success)
    return send(res, 400, {
      error: "Check your code, question and answer length.",
    });
  try {
    const s = result.data;
    if (s.practice) return send(res, 200, practice(s));
    if (process.env.VIVA_LLM === "1") return send(res, 200, await interview(s));
    const scored = await coach(s);
    send(res, 200, { ...validate(scored, s), engine: scored.engine });
  } catch (e) {
    if (e instanceof RangeError && e.message.startsWith("Add code"))
      return send(res, 422, { error: e.message });
    if (e instanceof RangeError && e.message.startsWith("This question"))
      return send(res, 409, { error: e.message });
    console.error("Interview error", e.name, String(e.message).slice(0, 120));
    send(res, 503, {
      error:
        "Could not get a verified AI response. Your input is preserved. Retry in a moment or use guided practice in the guest menu.",
    });
  }
}
