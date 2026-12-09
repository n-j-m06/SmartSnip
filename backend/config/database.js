

import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database(
  path.join(__dirname, "smartsnip.db")
);

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS snippets (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    url TEXT,
    category TEXT DEFAULT 'Other',
    tags TEXT DEFAULT '[]',
    favorite INTEGER DEFAULT 0,
    createdAt TEXT NOT NULL,
    updatedAt TEXT
  );
`);

const existingColumns = db
  .prepare("PRAGMA table_info(snippets)")
  .all()
  .map((column) => column.name);

const newColumns = {
  pageTitle: "TEXT DEFAULT ''",
  domain: "TEXT DEFAULT ''",
  contextText: "TEXT DEFAULT ''",
  aiSummary: "TEXT DEFAULT ''",
  aiKeyPoints: "TEXT DEFAULT '[]'",
  aiTakeaways: "TEXT DEFAULT '[]'",
  summarizedAt: "TEXT DEFAULT ''"
};

for (const [column, definition] of Object.entries(newColumns)) {
  if (!existingColumns.includes(column)) {
    db.exec(
      `ALTER TABLE snippets ADD COLUMN ${column} ${definition}`
    );

    console.log(`Added database column: ${column}`);
  }
}

console.log("SmartSnip database initialized.");

export default db;
