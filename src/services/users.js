// User lifecycle, profile shaping, XP application and the daily-login streak.
import { data, save, uuid } from '../store.js';
import { levelFromXp, progress, XP } from './xp.js';
import { evaluate, describe } from './achievements.js';

export function dateKey(d = new Date()) {
  // YYYY-MM-DD in UTC — a stable "day" boundary for streaks / daily content.
  return d.toISOString().slice(0, 10);
}

export function createUser({ username, email, passwordHash, university, faculty, grade, avatar }) {
  const id = uuid();
  const user = {
    id,
    username,
    email: email || null,
    passwordHash,
    university: university || null,
    faculty: faculty || null,
    grade: grade || null,
    avatar: avatar || '🎓',
    xp: 0,
    level: 1,
    coins: 0,
    achievements: [],
    streak: { count: 0, lastClaim: null },
    stats: {
      matchesPlayed: 0,
      perfectMatches: 0,
      questionsAnswered: 0,
      correctAnswers: 0,
      dailyCasesSolved: 0,
      bestStreak: 0
    },
    weeklyXp: 0,
    weekKey: weekKey(),
    createdAt: new Date().toISOString()
  };
  data().users[id] = user;
  save();
  return user;
}

export function findByUsername(username) {
  return Object.values(data().users).find(
    u => u.username.toLowerCase() === String(username).toLowerCase()
  ) || null;
}

export function weekKey(d = new Date()) {
  // ISO-ish week bucket: year + week number. Good enough for a weekly board.
  const date = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - dayNum + 3);
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4));
  const week = 1 + Math.round(
    ((date - firstThursday) / 86400000 - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7
  );
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

// Centralised XP grant. Keeps level, weekly totals and achievements in sync.
export function awardXp(user, amount, reason = '') {
  rolloverWeek(user);
  user.xp += amount;
  user.weeklyXp += amount;
  const before = user.level;
  user.level = levelFromXp(user.xp);
  const leveledUp = user.level > before;
  const unlocked = evaluate(user);
  save();
  return { amount, reason, leveledUp, level: user.level, unlocked };
}

function rolloverWeek(user) {
  const wk = weekKey();
  if (user.weekKey !== wk) {
    user.weekKey = wk;
    user.weeklyXp = 0;
  }
}

// Daily login bonus + streak maintenance (PRD §16 Daily Streak, §11 Daily Login).
export function claimDailyLogin(user) {
  const today = dateKey();
  if (user.streak.lastClaim === today) {
    return { claimed: false, alreadyClaimed: true, streak: user.streak.count };
  }
  const yesterday = dateKey(new Date(Date.now() - 86400000));
  user.streak.count = user.streak.lastClaim === yesterday ? user.streak.count + 1 : 1;
  user.streak.lastClaim = today;
  user.stats.bestStreak = Math.max(user.stats.bestStreak, user.streak.count);
  const award = awardXp(user, XP.DAILY_LOGIN, 'daily_login');
  return { claimed: true, streak: user.streak.count, award };
}

// Public-facing profile (no secrets).
export function publicProfile(user) {
  return {
    id: user.id,
    username: user.username,
    avatar: user.avatar,
    university: user.university,
    faculty: user.faculty,
    grade: user.grade,
    coins: user.coins,
    streak: user.streak,
    stats: user.stats,
    weeklyXp: user.weeklyXp,
    ...progress(user.xp),
    achievements: describe(user.achievements),
    createdAt: user.createdAt
  };
}
