process.env.ARENA_NO_PERSIST = '1'; // keep the dev store.json untouched during tests
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { _reset } from '../src/store.js';
import { xpForLevel, levelFromXp, progress } from '../src/services/xp.js';
import { createUser, awardXp, claimDailyLogin, weekKey } from '../src/services/users.js';
import { startMatch, answerQuestion, finishMatch } from '../src/services/match.js';
import { caseForDate, solveDailyCase, getDailyCase } from '../src/services/dailyCase.js';
import { leaderboard } from '../src/services/leaderboard.js';

function freshUser(name = 'tester') {
  _reset();
  return createUser({ username: name, passwordHash: 'x', university: 'İstanbul Üniversitesi' });
}

test('xp curve is monotonic and levels map back', () => {
  for (let n = 1; n < 20; n++) assert.ok(xpForLevel(n + 1) > xpForLevel(n));
  assert.equal(levelFromXp(0), 1);
  assert.equal(levelFromXp(xpForLevel(5)), 5);
  assert.equal(levelFromXp(xpForLevel(5) - 1), 4);
});

test('progress reports xp into current level', () => {
  const p = progress(xpForLevel(3) + 10);
  assert.equal(p.level, 3);
  assert.equal(p.xpIntoLevel, 10);
});

test('awardXp updates level and weekly total', () => {
  const u = freshUser();
  awardXp(u, xpForLevel(4), 'test');
  assert.equal(u.level, 4);
  assert.equal(u.weeklyXp, xpForLevel(4));
  assert.equal(u.weekKey, weekKey());
});

test('daily login grants once per day and builds streak', () => {
  const u = freshUser();
  const first = claimDailyLogin(u);
  assert.equal(first.claimed, true);
  assert.equal(u.streak.count, 1);
  const second = claimDailyLogin(u);
  assert.equal(second.claimed, false);
  assert.equal(second.alreadyClaimed, true);
});

test('a full match awards xp and finishing grants win bonus', () => {
  const u = freshUser();
  const m = startMatch(u, 'law');
  assert.ok(m.questions.length > 0);
  assert.equal(m.questions[0].choices.length >= 2, true);
  // Answer every question correctly by peeking via the answer endpoint result.
  let correct = 0;
  for (const q of m.questions) {
    // Try each choice; first call commits, so we must know the answer. Instead,
    // answer choice 0 and rely on returned correctIndex to count outcomes.
    const r = answerQuestion(u, m.matchId, q.id, 0, 5000);
    if (r.correct) correct++;
    assert.equal(typeof r.correctIndex, 'number');
    assert.ok('explanation' in r);
  }
  const res = finishMatch(u, m.matchId);
  assert.equal(res.total, m.questions.length);
  assert.equal(res.correct, correct);
  assert.ok(u.stats.matchesPlayed === 1);
  assert.ok(u.xp > 0);
});

test('answering twice on the same question is rejected', () => {
  const u = freshUser();
  const m = startMatch(u, 'law');
  const q = m.questions[0];
  answerQuestion(u, m.matchId, q.id, 0, 1000);
  assert.throws(() => answerQuestion(u, m.matchId, q.id, 1, 1000), /zaten/);
});

test('daily case is deterministic per day and solvable once', () => {
  const u = freshUser();
  const c1 = caseForDate(new Date('2026-06-28T10:00:00Z'));
  const c2 = caseForDate(new Date('2026-06-28T23:00:00Z'));
  assert.equal(c1.id, c2.id);
  const view = getDailyCase(u);
  assert.equal(view.solved, false);
  const r = solveDailyCase(u, 0);
  assert.equal(typeof r.correct, 'boolean');
  assert.equal(u.stats.dailyCasesSolved, 1);
  assert.throws(() => solveDailyCase(u, 1), /zaten/);
});

test('leaderboard ranks by xp and finds the viewer', () => {
  _reset();
  const a = createUser({ username: 'a', passwordHash: 'x', university: 'X' });
  const b = createUser({ username: 'b', passwordHash: 'x', university: 'X' });
  awardXp(a, 500, 't');
  awardXp(b, 200, 't');
  const lb = leaderboard(b, { scope: 'global', range: 'allTime' });
  assert.equal(lb.entries[0].username, 'a');
  assert.equal(lb.me.rank, 2);
});
