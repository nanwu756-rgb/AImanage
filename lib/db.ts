import type { Client, InArgs } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";

// 本地开发：默认用 file: 本地 SQLite 文件，零配置即可跑。
// 生产（Vercel）：设置 TURSO_DATABASE_URL + TURSO_AUTH_TOKEN 指向 Turso 云端 libSQL。
const url = process.env.TURSO_DATABASE_URL || "file:data/app.db";

const g = globalThis as unknown as { __libsql?: Promise<Client> };

async function init(): Promise<Client> {
  if (url.startsWith("file:")) {
    const dir = path.dirname(url.slice("file:".length));
    if (dir && dir !== "." && !fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  // 远程（Turso）用纯 JS 的 web 客户端，serverless 无需加载原生模块；
  // 本地 file: 用 node 客户端（原生 libsql），仅开发机使用。
  const isRemote = /^(libsql|wss?|https?):\/\//.test(url);
  const { createClient } = isRemote
    ? await import("@libsql/client/web")
    : await import("@libsql/client");

  const client = createClient({
    url,
    authToken: process.env.TURSO_AUTH_TOKEN,
  });

  await client.batch(
    [
      `CREATE TABLE IF NOT EXISTS members (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'member',
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
      `CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
      `CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
        title TEXT NOT NULL,
        description TEXT,
        assignee_id INTEGER REFERENCES members(id),
        status TEXT NOT NULL DEFAULT 'todo',
        due_date TEXT,
        submitted_at TEXT,
        submitted_by INTEGER REFERENCES members(id),
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    ],
    "write"
  );

  // 幂等种子：仅当一个成员都没有时种入负责人，避免并发冷启动重复插入。
  await client.execute(
    "INSERT INTO members (name, role) SELECT '负责人', 'owner' WHERE NOT EXISTS (SELECT 1 FROM members)"
  );

  return client;
}

export function getDb(): Promise<Client> {
  if (!g.__libsql) g.__libsql = init();
  return g.__libsql;
}

// 轻量查询助手：让各处调用从同步 db.prepare 平滑迁移到异步 libSQL。
export async function dbAll<T = Record<string, unknown>>(
  sql: string,
  args: InArgs = []
): Promise<T[]> {
  const c = await getDb();
  const r = await c.execute({ sql, args });
  return r.rows as unknown as T[];
}

export async function dbOne<T = Record<string, unknown>>(
  sql: string,
  args: InArgs = []
): Promise<T | undefined> {
  return (await dbAll<T>(sql, args))[0];
}

export async function dbRun(
  sql: string,
  args: InArgs = []
): Promise<{ lastInsertRowid: number; rowsAffected: number }> {
  const c = await getDb();
  const r = await c.execute({ sql, args });
  return {
    lastInsertRowid: r.lastInsertRowid != null ? Number(r.lastInsertRowid) : 0,
    rowsAffected: r.rowsAffected,
  };
}
