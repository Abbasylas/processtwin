import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const connectionString = process.env.DATABASE_URL;
if (!connectionString)
  throw new Error("DATABASE_URL is missing. Copy .env.example to .env first.");

// Next.js reloads modules during development; keep one pool across reloads.
const store = globalThis as typeof globalThis & { processtwinPool?: Pool };
export const pool =
  store.processtwinPool ?? new Pool({ connectionString, max: 10 });
if (process.env.NODE_ENV !== "production") store.processtwinPool = pool;
// Without a listener, restarting Postgres would crash the app. The pool
// replaces the lost connection by itself.
if (!pool.listenerCount("error"))
  pool.on("error", (error) =>
    console.error("Lost an idle database connection:", error.message),
  );

export const db = drizzle(pool, { schema });
export type Database = typeof db;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
