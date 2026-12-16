import { Pool } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var __brightlightPgPool: Pool | undefined;
}

export function getPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Add it to the server environment.");
  }
  if (!globalThis.__brightlightPgPool) {
    const pool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 15_000,
    });
    pool.on("error", (err) => {
      console.error("Postgres pool error", err.message);
    });
    globalThis.__brightlightPgPool = pool;
  }
  return globalThis.__brightlightPgPool;
}
