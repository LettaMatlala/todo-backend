const path = require("path");
const Database = require("better-sqlite3");

const dbPath = path.join(__dirname, "..", "..", "todos.db");
const db = new Database(dbPath);

db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS todos (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    completed INTEGER NOT NULL DEFAULT 0,
    createdAt TEXT NOT NULL,
    dueDate TEXT,
    priority TEXT NOT NULL DEFAULT 'medium'
  )
`);

const columns = db.prepare("PRAGMA table_info(todos)").all();
const hasDueDate = columns.some((col) => col.name === "dueDate");
if (!hasDueDate) {
  db.exec("ALTER TABLE todos ADD COLUMN dueDate TEXT");
}
const hasPriority = columns.some((col) => col.name === "priority");
if (!hasPriority) {
  db.exec("ALTER TABLE todos ADD COLUMN priority TEXT NOT NULL DEFAULT 'medium'");
}

module.exports = db;
