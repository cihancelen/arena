// Authentication: password hashing (scrypt, built-in — no native deps) and
// opaque session tokens. Intentionally minimal for the MVP.
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto';
import { data, save, uuid } from './store.js';

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  const expected = Buffer.from(hash, 'hex');
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function createSession(userId) {
  const token = randomBytes(24).toString('hex');
  data().sessions[token] = userId;
  save();
  return token;
}

export function destroySession(token) {
  delete data().sessions[token];
  save();
}

export function userFromToken(token) {
  if (!token) return null;
  const userId = data().sessions[token];
  if (!userId) return null;
  return data().users[userId] || null;
}

export { uuid };
