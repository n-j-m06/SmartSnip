
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

// Get the current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Create or connect to SQLite database
const db = new Database(
  path.join(__dirname, "smartsnip.db")
);

// Enable SQLite WAL mode
db.pragma("journal_mode = WAL");

// Create snippets table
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

console.log("SmartSnip SQLite database connected successfully!");

// IMPORTANT: Export db as default
export default db;
