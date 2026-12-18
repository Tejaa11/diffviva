import { defineConfig, loadEnv } from "vite";
import viva from "./api/viva.js";
import pull from "./api/pull.js";
function api(server) {
  for (const [name, fn] of Object.entries({ viva, pull }))
    server.middlewares.use("/api/" + name, async (req, res) => {
      try {
        let body = "";
        req.setEncoding("utf8");
        for await (const data of req) {
          body += data;
          if (body.length > 80000) throw Error();
        }
        req.body = JSON.parse(body || "{}");
        await fn(req, res);
      } catch {
        res.statusCode = 400;
        res.end('{"error":"Invalid input"}');
      }
    });
}
export default defineConfig(({ mode }) => {
  Object.assign(
    process.env,
    loadEnv(mode, process.cwd(), [
      "AI_GATEWAY_API_KEY",
      "VIVA_MODEL",
      "VERCEL_OIDC_TOKEN",
    ]),
  );
  return {
    optimizeDeps: { exclude: ["@electric-sql/pglite"] },
    plugins: [
      { name: "local-apis", configureServer: api, configurePreviewServer: api },
    ],
  };
});
