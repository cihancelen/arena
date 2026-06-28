// Quick Match engine. Single-player core loop with a simulated opponent so the
// experience feels competitive (PRD §13) without realtime infra in the MVP.
// Real multiplayer rooms slot in later behind the same start/answer/finish API.
import { data, save, uuid } from '../store.js';
import { QUESTIONS, QUESTION_BY_ID } from '../data/content.js';
import { XP } from './xp.js';
import { awardXp } from './users.js';

const QUESTIONS_PER_MATCH = 5;
const ANSWER_TIME_LIMIT_MS = 15000;

const OPPONENT_NAMES = ['Selin', 'Mert', 'Zeynep', 'Kerem', 'Elif', 'Burak', 'Ada', 'Emir'];
const OPPONENT_AVATARS = ['🦊', '🐼', '🦉', '🐺', '🦁', '🐸', '🐯', '🐱'];

function pick(arr, n) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

export function startMatch(user, category = 'law') {
  const pool = QUESTIONS.filter(q => q.category === category);
  if (pool.length === 0) throw httpError(400, 'Bu kategoride soru yok.');
  const selected = pick(pool, Math.min(QUESTIONS_PER_MATCH, pool.length));

  const match = {
    id: uuid(),
    userId: user.id,
    category,
    questionIds: selected.map(q => q.id),
    answers: {},
    score: 0,
    xpEarned: 0,
    opponent: {
      name: pick(OPPONENT_NAMES, 1)[0],
      avatar: pick(OPPONENT_AVATARS, 1)[0],
      score: 0
    },
    status: 'active',
    startedAt: new Date().toISOString(),
    finishedAt: null
  };
  data().matches[match.id] = match;
  save();

  return {
    matchId: match.id,
    category,
    timeLimitMs: ANSWER_TIME_LIMIT_MS,
    total: selected.length,
    opponent: match.opponent,
    questions: selected.map((q, i) => ({
      index: i,
      id: q.id,
      topic: q.topic,
      difficulty: q.difficulty,
      tags: q.tags,
      prompt: q.prompt,
      choices: q.choices
    }))
  };
}

export function answerQuestion(user, matchId, questionId, choice, timeMs) {
  const match = data().matches[matchId];
  if (!match || match.userId !== user.id) throw httpError(404, 'Maç bulunamadı.');
  if (match.status !== 'active') throw httpError(409, 'Maç sona ermiş.');
  if (!match.questionIds.includes(questionId)) throw httpError(400, 'Soru bu maça ait değil.');
  if (match.answers[questionId]) throw httpError(409, 'Bu soru zaten cevaplandı.');

  const q = QUESTION_BY_ID[questionId];
  const correct = q.answer === choice;
  const clampedTime = Math.max(0, Math.min(timeMs ?? ANSWER_TIME_LIMIT_MS, ANSWER_TIME_LIMIT_MS));

  // Track in-match correct streak for streak bonuses.
  const answeredCount = Object.keys(match.answers).length;
  let runningStreak = 0;
  for (let i = answeredCount - 1; i >= 0; i--) {
    const prevId = match.questionIds[i];
    const prev = match.answers[prevId];
    if (prev && prev.correct) runningStreak++; else break;
  }

  let xp = 0;
  let speedBonus = 0;
  let streakBonus = 0;
  if (correct) {
    xp += XP.CORRECT_ANSWER;
    const remaining = 1 - clampedTime / ANSWER_TIME_LIMIT_MS;
    speedBonus = Math.round(XP.SPEED_BONUS_MAX * remaining);
    xp += speedBonus;
    const newStreak = runningStreak + 1;
    if (newStreak >= XP.STREAK_THRESHOLD && newStreak % XP.STREAK_THRESHOLD === 0) {
      streakBonus = XP.STREAK_BONUS;
      xp += streakBonus;
    }
    match.score += 1;
  }

  match.answers[questionId] = { choice, correct, timeMs: clampedTime, xp };
  match.xpEarned += xp;

  // Simulate the opponent answering this question (~70% accuracy).
  if (Math.random() < 0.7) match.opponent.score += 1;

  // Per-question stats.
  user.stats.questionsAnswered += 1;
  if (correct) user.stats.correctAnswers += 1;

  const award = awardXp(user, xp, 'answer');
  save();

  return {
    correct,
    correctIndex: q.answer,
    explanation: q.explanation,
    topic: q.topic,
    xp,
    breakdown: { base: correct ? XP.CORRECT_ANSWER : 0, speedBonus, streakBonus },
    leveledUp: award.leveledUp,
    level: award.level,
    unlocked: award.unlocked
  };
}

export function finishMatch(user, matchId) {
  const match = data().matches[matchId];
  if (!match || match.userId !== user.id) throw httpError(404, 'Maç bulunamadı.');
  if (match.status === 'finished') return summarize(match, user, []);

  const total = match.questionIds.length;
  const correctCount = match.score;
  const perfect = correctCount === total;

  let bonusXp = XP.WIN_MATCH;
  let perfectBonus = 0;
  if (perfect) {
    perfectBonus = XP.PERFECT_MATCH;
    bonusXp += perfectBonus;
  }

  match.status = 'finished';
  match.finishedAt = new Date().toISOString();
  match.xpEarned += bonusXp;

  user.stats.matchesPlayed += 1;
  if (perfect) user.stats.perfectMatches += 1;

  const award = awardXp(user, bonusXp, 'match_finish');
  save();

  const result = match.opponent.score > correctCount ? 'loss'
    : match.opponent.score < correctCount ? 'win' : 'draw';

  return {
    ...summarize(match, user, award.unlocked),
    result,
    perfect,
    winBonus: XP.WIN_MATCH,
    perfectBonus,
    leveledUp: award.leveledUp,
    level: award.level
  };
}

function summarize(match, user, unlocked) {
  return {
    matchId: match.id,
    total: match.questionIds.length,
    correct: match.score,
    xpEarned: match.xpEarned,
    opponent: match.opponent,
    unlocked: unlocked || []
  };
}

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}
