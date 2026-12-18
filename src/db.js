// Each browser owns its practice history. A failed write must leave the interview usable.
let opening;
async function database() {
  if (!opening)
    opening = import("@electric-sql/pglite")
      .then(async ({ PGlite }) => {
        const db = new PGlite("idb://diffviva-v1");
        await db.exec(
          "CREATE TABLE IF NOT EXISTS sessions (id text PRIMARY KEY, updated bigint NOT NULL, data jsonb NOT NULL)",
        );
        return db;
      })
      .catch((e) => {
        opening = null;
        throw e;
      });
  return opening;
}
export async function list() {
  await queue.catch(() => {});
  const db = await database();
  return (
    await db.query("SELECT data FROM sessions ORDER BY updated DESC")
  ).rows.map((r) => r.data);
}
let queue = Promise.resolve();
export function save(session) {
  queue = queue.catch(() => {}).then(() => write(session));
  return queue;
}
async function write(session) {
  const db = await database();
  await db.query(
    "INSERT INTO sessions VALUES ($1,$2,$3::jsonb) ON CONFLICT(id) DO UPDATE SET updated=excluded.updated, data=excluded.data",
    [session.id, Date.now(), JSON.stringify(session)],
  );
}
export async function remove(id) {
  const db = await database();
  await db.query("DELETE FROM sessions WHERE id=$1", [id]);
}
