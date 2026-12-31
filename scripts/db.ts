import path from "node:path";
import { migrate, openPglite, openPostgres } from "../src/server/db";
import { resetDemo, seedIfEmpty } from "../src/server/seed";

async function main() {
  const task = process.argv[2];
  if (task !== "setup" && task !== "reset") throw new Error("Use: setup or reset");
  const url = process.env.DATABASE_URL;
  if (!url && process.env.VERCEL) throw new Error("DATABASE_URL is not set on this deployment.");
  const db = url ? await openPostgres(url) : await openPglite(path.join(process.cwd(), process.env.DATA_DIR ?? path.join(".data", "pglite")));
  try {
    const applied = await migrate(db);
    console.log(applied.length ? `Migrations applied: ${applied.join(", ")}` : "Migrations already up to date");
    if (task === "reset") {
      await resetDemo(db, new Date());
      console.log("Demo requests cleared and dates refreshed");
    } else console.log((await seedIfEmpty(db, new Date())) ? "Demo data added" : "Demo data already present");
  } finally {
    await db.close();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
