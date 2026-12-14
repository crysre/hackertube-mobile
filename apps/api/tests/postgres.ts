import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";
import { readFile } from "node:fs/promises";
import type { ImportConnection } from "../scripts/publish";
import type { Prisma } from "@prisma/client";
export async function postgres() {
  const db = new PGlite({ extensions: { vector } });
  await db.exec(
    await readFile(
      new URL(
        "../prisma/migrations/20261214000000_catalogue/migration.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  return db;
}
export function connection(db: Pick<PGlite, "query">): ImportConnection {
  return {
    execute: (q) => db.query(q.text, q.values),
    query: async <T>(q: Prisma.Sql) =>
      (await db.query<T>(q.text, q.values)).rows,
  };
}
