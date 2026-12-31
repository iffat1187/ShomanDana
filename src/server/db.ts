import fs from "node:fs/promises";
import path from "node:path";
import type { PGlite } from "@electric-sql/pglite";
import type { Pool } from "pg";

export type Row = Record<string, unknown>;
export interface Queryable {
  query<T = Row>(sql: string, params?: unknown[]): Promise<T[]>;
}
export interface Db extends Queryable {
  /** Everything inside succeeds together or leaves no trace. */
  tx<T>(run: (q: Queryable) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/** Runs one or more statements without parameters. Used for migrations only. */
type Script = (sql: string) => Promise<void>;
type Engine = Db & { script: Script };

function fromPool(pool: Pool): Engine {
  return {
    query: async (sql, params) => (await pool.query(sql, params)).rows as never,
    script: async (sql) => void (await pool.query(sql)),
    async tx(run) {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const out = await run({ query: async (sql, params) => (await client.query(sql, params)).rows as never });
        await client.query("commit");
        return out;
      } catch (error) {
        await client.query("rollback").catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

function fromPglite(lite: PGlite): Engine {
  return {
    query: async (sql, params) => (await lite.query(sql, params)).rows as never,
    script: async (sql) => void (await lite.exec(sql)),
    tx: (run) => lite.transaction((t) => run({ query: async (sql, params) => (await t.query(sql, params)).rows as never })) as never,
    close: () => lite.close(),
  };
}

export async function openPostgres(url: string): Promise<Engine> {
  const { default: pg } = await import("pg");
  pg.types.setTypeParser(1082, (v) => v); // Keep dates as YYYY-MM-DD, not midnight in some zone.
  pg.types.setTypeParser(1182 as never, (v) => v.replace(/[{}"]/g, "").split(",").filter(Boolean));
  return fromPool(new pg.Pool({ connectionString: url, max: 5 }));
}

export async function openPglite(dir?: string): Promise<Engine> {
  const { PGlite } = await import("@electric-sql/pglite");
  if (dir) await fs.mkdir(path.dirname(dir), { recursive: true });
  const dates = (v: string) => v.replace(/[{}"]/g, "").split(",").filter(Boolean);
  return fromPglite(await PGlite.create({ dataDir: dir, parsers: { 1082: (v) => v, [1182 as number]: dates } }));
}

export async function migrate(db: Engine): Promise<string[]> {
  const dir = path.join(/* turbopackIgnore: true */ process.cwd(), "db", "migrations");
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  await db.script("create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())");
  const done = new Set((await db.query<{ name: string }>("select name from schema_migrations")).map((r) => r.name));
  const applied: string[] = [];
  for (const file of files) {
    if (done.has(file)) continue;
    const sql = await fs.readFile(path.join(dir, file), "utf8");
    await db.script(`begin;\n${sql}\ninsert into schema_migrations(name) values ('${file}');\ncommit;`);
    applied.push(file);
  }
  return applied;
}

async function open(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) return openPostgres(url);
  if (process.env.VERCEL) throw new Error("DATABASE_URL is not set on this deployment.");
  const db = await openPglite(path.join(/* turbopackIgnore: true */ process.cwd(), process.env.DATA_DIR ?? path.join(".data", "pglite")));
  await migrate(db);
  const { seedIfEmpty } = await import("./seed");
  await seedIfEmpty(db, new Date());
  return db;
}

const store = globalThis as unknown as { __shomanDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  store.__shomanDb ??= open().catch((error) => {
    store.__shomanDb = undefined;
    throw error;
  });
  return store.__shomanDb;
}
