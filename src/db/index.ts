import "server-only";

import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import {
  drizzle as drizzlePg,
  type NodePgDatabase,
} from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type Database = NodePgDatabase<typeof schema>;
export type DatabaseDriver = "neon" | "pg";

const globalForDb = globalThis as unknown as {
  __pgPool?: Pool;
  __pgDb?: Database;
  __neonDb?: Database;
};

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(
    url &&
      !url.includes("user:password@ep-pooler") &&
      !url.includes("YOUR_LOCAL_PG_PASSWORD")
  );
}

export function getDatabaseDriver(): DatabaseDriver {
  const explicit = process.env.DATABASE_DRIVER?.trim().toLowerCase();
  if (explicit === "neon" || explicit === "pg") {
    return explicit;
  }
  const url = process.env.DATABASE_URL?.trim().toLowerCase() ?? "";
  return url.includes(".neon.tech") ? "neon" : "pg";
}

export function getDb(): Database {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not configured. Set a local PostgreSQL URL or Neon Serverless PostgreSQL URL in .env."
    );
  }

  const driver = getDatabaseDriver();

  if (driver === "neon") {
    if (globalForDb.__neonDb) {
      return globalForDb.__neonDb;
    }
    const sql = neon(connectionString);
    const db = drizzleNeon(sql, { schema }) as unknown as Database;
    globalForDb.__neonDb = db;
    return db;
  }

  if (globalForDb.__pgDb) {
    return globalForDb.__pgDb;
  }

  const pool =
    globalForDb.__pgPool ??
    new Pool({
      connectionString,
      max: 10,
    });

  globalForDb.__pgPool = pool;
  const db = drizzlePg(pool, { schema });
  globalForDb.__pgDb = db;
  return db;
}
