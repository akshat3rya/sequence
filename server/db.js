const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'habit.db');

const db = new sqlite3.Database(DB_PATH);

// initialize tables
db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT,
      name TEXT,
      createdAt TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      userId TEXT,
      name TEXT,
      color TEXT,
      isSystem INTEGER,
      createdAt TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS time_entries (
      userId TEXT,
      date TEXT,
      slotIndex INTEGER,
      categoryId TEXT,
      PRIMARY KEY (userId, date, slotIndex)
    )
  `);
});

module.exports = db;
