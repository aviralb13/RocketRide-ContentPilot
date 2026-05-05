const path = require('path');
const fs   = require('fs');
const initSqlJs = require('sql.js');

const DB_PATH = path.join(__dirname, '..', 'contentpilot.db');
let db = null;

async function getDb() {
  if (db) return db;
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    db = new SQL.Database(fs.readFileSync(DB_PATH));
  } else {
    db = new SQL.Database();
  }
  initSchema();
  persist();
  return db;
}

function persist() {
  try { fs.writeFileSync(DB_PATH, Buffer.from(db.export())); }
  catch (e) { console.error('[DB] persist failed:', e.message); }
}

function initSchema() {
  db.run(`
    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY, topic TEXT NOT NULL, tone TEXT DEFAULT 'professional',
      platforms TEXT NOT NULL, keywords TEXT DEFAULT '[]', status TEXT DEFAULT 'draft',
      scheduled_at TEXT, published_at TEXT, linkedin_content TEXT, medium_content TEXT,
      meta TEXT DEFAULT '{}', pipeline_token TEXT, via TEXT, error TEXT,
      created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS pipeline_runs (
      id TEXT PRIMARY KEY, post_id TEXT, status TEXT DEFAULT 'running',
      started_at TEXT DEFAULT (datetime('now')), completed_at TEXT, duration_ms INTEGER, via TEXT
    );
  `);
}

function run(sql, params = []) { db.run(sql, params); persist(); }

function get(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const row = stmt.step() ? stmt.getAsObject() : undefined;
  stmt.free();
  return row;
}

function all(sql, params = []) {
  const stmt = db.prepare(sql); const rows = [];
  stmt.bind(params);
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
}

module.exports = { getDb, run, get, all, persist };
