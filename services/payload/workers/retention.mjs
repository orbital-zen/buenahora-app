import { getPayload } from "payload";
import { RETENTION_MS } from "../src/lib/retention.ts";
try {
  process.loadEnvFile(".env.local");
} catch {}
try {
  process.loadEnvFile();
} catch {}
const { default: config } = await import("../src/payload.config.ts");
async function purge() {
  const payload = await getPayload({ config });
  const cutoff = new Date(Date.now() - RETENTION_MS).toISOString();
  let count = 0;
  for (const collection of ["files", "workspace-files", "users"]) {
    let more = true;
    while (more) {
      const rows = await payload.find({
        collection,
        where: {
          and: [
            { deletedAt: { less_than_equal: cutoff } },
            ...(collection === "users"
              ? [{ role: { not_equals: "owner" } }]
              : []),
          ],
        },
        limit: 200,
        depth: 0,
        overrideAccess: true,
      });
      more = rows.docs.length === 200;
      for (const row of rows.docs) {
        if (collection === "users" && row.role === "owner") continue;
        await payload.delete({ collection, id: row.id, overrideAccess: true });
        count++;
      }
    }
  }
  return count;
}
let busy = false;
async function run() {
  if (busy) return;
  busy = true;
  try {
    const count = await purge();
    if (count)
      console.log("Papelera: eliminados " + count + " elementos vencidos.");
  } catch {
    console.error(
      "Papelera: no se pudo comprobar la retención; se reintentará.",
    );
  } finally {
    busy = false;
  }
}
await run();
if (process.argv.includes("--once")) process.exit(0);
setInterval(run, 60000);
