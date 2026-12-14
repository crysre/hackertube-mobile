import { videoDetail } from "@field/shared";
export type LocalVideo = ReturnType<typeof videoDetail.parse>["data"];
export type Shelf = "saved" | "liked" | "history";
export type ThemeChoice = "system" | "light" | "dark";
type Value = string | number;
export interface LocalSQL {
  execSync(sql: string): void;
  runSync(sql: string, ...args: Value[]): unknown;
  getAllSync<T>(sql: string, ...args: Value[]): T[];
  getFirstSync<T>(sql: string, ...args: Value[]): T | null;
}
export function localRepository(db: LocalSQL) {
  db.execSync(`CREATE TABLE IF NOT EXISTS shelf(kind TEXT NOT NULL,id TEXT NOT NULL,at INTEGER NOT NULL,video TEXT NOT NULL,PRIMARY KEY(kind,id));
 CREATE INDEX IF NOT EXISTS shelf_order ON shelf(kind,at DESC,id);
 CREATE TABLE IF NOT EXISTS preference(name TEXT PRIMARY KEY,value TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS catalogue_cache(key TEXT PRIMARY KEY,at INTEGER NOT NULL,payload TEXT NOT NULL);`);
  return {
    set(kind: Shelf, video: LocalVideo, active: boolean, now = Date.now()) {
      if (active)
        db.runSync(
          "INSERT INTO shelf VALUES (?,?,?,?) ON CONFLICT(kind,id) DO UPDATE SET at=excluded.at,video=excluded.video",
          kind,
          video.id,
          now,
          JSON.stringify(video),
        );
      else
        db.runSync("DELETE FROM shelf WHERE kind=? AND id=?", kind, video.id);
    },
    contains(kind: Shelf, id: string) {
      return !!db.getFirstSync(
        "SELECT 1 FROM shelf WHERE kind=? AND id=?",
        kind,
        id,
      );
    },
    detail(id: string) {
      const row = db.getFirstSync<{ video: string }>(
        "SELECT video FROM shelf WHERE id=? ORDER BY at DESC LIMIT 1",
        id,
      );
      return row
        ? videoDetail.parse({ data: JSON.parse(row.video) })
        : undefined;
    },
    list(kind: Shelf, limit: number) {
      return db
        .getAllSync<{ video: string }>(
          "SELECT video FROM shelf WHERE kind=? ORDER BY at DESC,id LIMIT ?",
          kind,
          limit,
        )
        .map((r) => videoDetail.parse({ data: JSON.parse(r.video) }).data);
    },
    clearHistory() {
      db.runSync("DELETE FROM shelf WHERE kind='history'");
    },
    preference(name: string) {
      return db.getFirstSync<{ value: string }>(
        "SELECT value FROM preference WHERE name=?",
        name,
      )?.value;
    },
    setPreference(name: string, value: string) {
      db.runSync("INSERT OR REPLACE INTO preference VALUES (?,?)", name, value);
    },
    cache(key: string, payload: string, at: number) {
      if (payload.length > 180000) return;
      db.runSync(
        "INSERT OR REPLACE INTO catalogue_cache VALUES (?,?,?)",
        key,
        at,
        payload,
      );
      db.runSync(
        "DELETE FROM catalogue_cache WHERE key IN (SELECT key FROM catalogue_cache ORDER BY at DESC,key LIMIT -1 OFFSET 32)",
      );
    },
    cached(now = Date.now()) {
      db.runSync("DELETE FROM catalogue_cache WHERE at<?", now - 7 * 86400000);
      return db.getAllSync<{ payload: string }>(
        "SELECT payload FROM catalogue_cache",
      );
    },
    clearCache() {
      db.runSync("DELETE FROM catalogue_cache");
    },
  };
}
