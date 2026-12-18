import parse from "parse-diff";
import { allowed, send } from "../server/http.js";
export function extract(diff) {
  return parse(diff)
    .filter(
      (file) =>
        file.to &&
        !file.deleted &&
        !/\.(lock|map|svg|json|csv|md|txt)$/.test(file.to),
    )
    .map((f) => {
      const code = f.chunks
        .map((c) =>
          c.changes
            .filter((l) => !l.del && !l.content.startsWith("\\"))
            .map((l) => l.content.slice(1))
            .join("\n"),
        )
        .join("\n\n");
      return { name: f.to, code };
    })
    .filter((f) => f.code.trim().length >= 8 && f.code.length <= 12000)
    .slice(0, 20);
}
export default async function handler(req, res) {
  if (!allowed(req, res)) return;
  const match =
    /^https:\/\/github\.com\/([\w-]{1,50})\/([\w.-]{1,100})\/pull\/(\d{1,10})(?:\/files)?\/?$/.exec(
      String(req.body?.url).trim(),
    );
  if (!match || [".", ".."].includes(match[2]))
    return send(res, 400, {
      error: "Use a public github.com/owner/repo/pull/123 link.",
    });
  try {
    const r = await fetch(
      "https://api.github.com/repos/" +
        match[1] +
        "/" +
        match[2] +
        "/pulls/" +
        match[3],
      {
        headers: {
          Accept: "application/vnd.github.diff",
          "User-Agent": "DiffViva",
        },
        signal: AbortSignal.timeout(9000),
        redirect: "error",
      },
    );
    if (!r.ok) throw Error();
    let diff = "";
    const decoder = new TextDecoder();
    for await (const chunk of r.body) {
      diff += decoder.decode(chunk, { stream: true });
      if (diff.length > 600000) throw Error();
    }
    const files = extract(diff + decoder.decode());
    if (!files.length)
      return send(res, 422, {
        error:
          "No supported code excerpts under 12,000 characters. Paste a smaller snippet instead.",
      });
    send(res, 200, { files });
  } catch {
    send(res, 422, {
      error:
        "Could not load this PR. Check access and size, or paste the changed code.",
    });
  }
}
