import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

const databaseUrl = process.env.SUPABASE_DB_URL || process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error(
    "SUPABASE_DB_URL or DATABASE_URL must be set. Did you forget to configure PostgreSQL?",
  );
}

export const pool = new Pool({
  connectionString: databaseUrl,
  ...(databaseUrl.includes("supabase.co")
    ? { ssl: { rejectUnauthorized: false } }
    : {}),
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  query_timeout: 20_000,
});
pool.on("error", (error) => {
  console.error("Database pool connection error", error.message);
});
export const db = drizzle(pool, { schema });

export * from "./schema";
