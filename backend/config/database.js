
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Connect to SQLite
const db = new Database(
  path.join(__dirname, "smartsnip.db")
);

db.pragma("journal_mode = WAL");

// Create the snippets table if it doesn't exist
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

// Safely add new columns to existing databases
const existingColumns = db
  .prepare("PRAGMA table_info(snippets)")
  .all()
  .map((column) => column.name);

const newColumns = [
  ["pageTitle", "TEXT"],
  ["domain", "TEXT"],
  ["contextText", "TEXT"]
];

for (const [columnName, columnType] of newColumns) {
  if (!existingColumns.includes(columnName)) {
    db.exec(
      `ALTER TABLE snippets ADD COLUMN ${columnName} ${columnType}`
    );

    console.log(`Added database column: ${columnName}`);
  }
}

console.log("SmartSnip SQLite database connected successfully!");

export default db;
