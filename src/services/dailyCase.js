// Daily Case (PRD §14): one curated scenario per day, same for everyone, rotated
// deterministically by date so it's stable within a day and shareable.
import { data, save } from '../store.js';
import { DAILY_CASES, CASE_BY_ID } from '../data/content.js';
import { XP } from './xp.js';
import { awardXp, dateKey } from './users.js';

export function caseForDate(d = new Date()) {
  // Days since epoch → stable rotation index.
  const dayNumber = Math.floor(Date.parse(dateKey(d)) / 86400000);
  return DAILY_CASES[dayNumber % DAILY_CASES.length];
}

function logKey(userId, d = new Date()) {
  return `${userId}:${dateKey(d)}`;
}

export function getDailyCase(user) {
  const c = caseForDate();
  const log = data().dailyCaseLog[logKey(user.id)];
  return {
    id: c.id,
    date: dateKey(),
    title: c.title,
    topic: c.topic,
    difficulty: c.difficulty,
    scenario: c.scenario,
    question: c.question,
    choices: c.choices,
    reward: XP.DAILY_CASE,
    solved: !!log,
    // Only reveal the answer once solved, so the client can show the result.
    result: log ? { answer: c.answer, explanation: c.explanation, correct: log.correct, choice: log.choice } : null
  };
}

export function solveDailyCase(user, choice) {
  const c = caseForDate();
  const key = logKey(user.id);
  if (data().dailyCaseLog[key]) {
    const err = new Error('Günün davası bugün zaten çözüldü.');
    err.status = 409;
    throw err;
  }
  const correct = c.answer === choice;
  data().dailyCaseLog[key] = { caseId: c.id, choice, correct, claimedAt: new Date().toISOString() };

  user.stats.dailyCasesSolved += 1;
  // Daily Case always grants its engagement reward; correctness affects stats only.
  const award = awardXp(user, XP.DAILY_CASE, 'daily_case');
  save();

  return {
    correct,
    answer: c.answer,
    explanation: c.explanation,
    xp: XP.DAILY_CASE,
    leveledUp: award.leveledUp,
    level: award.level,
    unlocked: award.unlocked
  };
}
