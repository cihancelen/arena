// Tiny JSON-file backed store. Loaded into memory on boot, persisted atomically
// on write. Good enough for an MVP; swap for Postgres/SQLite without touching
// the service layer (everything goes through these helpers).
import { readFileSync, writeFileSync, renameSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');
const STORE_PATH = join(DATA_DIR, 'store.json');

const EMPTY = {
  users: {},        // id -> user
  sessions: {},     // token -> userId
  matches: {},      // id -> match record
  dailyCaseLog: {}, // `${userId}:${dateKey}` -> { answeredCorrect, claimedAt }
  dailyLoginLog: {} // `${userId}:${dateKey}` -> claimedAt
};

let db = structuredClone(EMPTY);

export function load() {
  if (existsSync(STORE_PATH)) {
    try {
      db = { ...structuredClone(EMPTY), ...JSON.parse(readFileSync(STORE_PATH, 'utf8')) };
    } catch (err) {
      console.error('[store] failed to parse store.json, starting fresh:', err.message);
      db = structuredClone(EMPTY);
    }
  }
  return db;
}

let saveQueued = false;
export function save() {
  // Tests run against the in-memory store only — never touch the dev file.
  if (process.env.ARENA_NO_PERSIST) return;
  // Debounce writes so a burst of mutations only hits disk once per tick.
  if (saveQueued) return;
  saveQueued = true;
  queueMicrotask(() => {
    saveQueued = false;
    if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
    const tmp = STORE_PATH + '.tmp';
    writeFileSync(tmp, JSON.stringify(db, null, 2));
    renameSync(tmp, STORE_PATH);
  });
}

export function data() {
  return db;
}

export function uuid() {
  return randomUUID();
}

// Reset helper used by tests.
export function _reset() {
  db = structuredClone(EMPTY);
}
