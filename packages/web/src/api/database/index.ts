import type { LibSQLDatabase } from "drizzle-orm/libsql";
import type * as schema from "./schema";

// The database is chosen at startup: the Bun server (Runable) plugs in libsql/Turso,
// the Cloudflare worker plugs in D1. Both speak the same SQLite dialect.
type Db = LibSQLDatabase<typeof schema>;
let current: Db | undefined;

export function setDb(next: unknown) {
  current = next as Db;
}

export const db = new Proxy({} as Db, {
  get(_target, prop) {
    if (!current) throw new Error("Database not configured");
    const value = (current as any)[prop];
    return typeof value === "function" ? value.bind(current) : value;
  },
});
