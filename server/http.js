const calls = new Map();
export function send(res, status, json) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(json));
}
export function allowed(req, res) {
  if (
    req.method !== "POST" ||
    !req.headers["content-type"]?.startsWith("application/json") ||
    req.headers["sec-fetch-site"] === "cross-site"
  ) {
    send(res, 405, { error: "Expected a same-origin JSON POST." });
    return false;
  }
  const now = Date.now(),
    key = req.headers["x-real-ip"] || req.socket?.remoteAddress || "demo";
  if (calls.size > 2000)
    for (const [k, v] of calls) if (v.end < now) calls.delete(k);
  let entry = calls.get(key);
  if (!entry || entry.end < now)
    calls.set(key, (entry = { end: now + 60000, n: 0 }));
  if (++entry.n > 28) {
    send(res, 429, { error: "Please wait a minute before continuing." });
    return false;
  }
  return true;
}
