// API surface. Thin handlers that validate input and delegate to services.
import { hashPassword, verifyPassword, createSession, destroySession, userFromToken } from './auth.js';
import {
  createUser, findByUsername, publicProfile, claimDailyLogin
} from './services/users.js';
import { startMatch, answerQuestion, finishMatch } from './services/match.js';
import { getDailyCase, solveDailyCase } from './services/dailyCase.js';
import { leaderboard } from './services/leaderboard.js';
import { CATEGORIES } from './data/content.js';

function requireAuth(ctx) {
  const user = userFromToken(ctx.token);
  if (!user) {
    const err = new Error('Oturum gerekli.');
    err.status = 401;
    throw err;
  }
  return user;
}

function bad(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

export function registerRoutes(router) {
  // --- Health & meta ---
  router.get('/api/health', ({ send }) => send(200, { ok: true, ts: new Date().toISOString() }));
  router.get('/api/categories', ({ send }) => send(200, { categories: CATEGORIES }));

  // --- Auth & onboarding ---
  router.post('/api/auth/register', async ({ body, send }) => {
    const b = await body();
    const username = String(b.username || '').trim();
    const password = String(b.password || '');
    if (username.length < 3) throw bad('Kullanıcı adı en az 3 karakter olmalı.');
    if (password.length < 6) throw bad('Şifre en az 6 karakter olmalı.');
    if (findByUsername(username)) throw bad('Bu kullanıcı adı alınmış.', 409);

    const user = createUser({
      username,
      email: b.email,
      passwordHash: hashPassword(password),
      university: b.university,
      faculty: b.faculty,
      grade: b.grade,
      avatar: b.avatar
    });
    const token = createSession(user.id);
    send(201, { token, profile: publicProfile(user) });
  });

  router.post('/api/auth/login', async ({ body, send }) => {
    const b = await body();
    const user = findByUsername(b.username || '');
    if (!user || !verifyPassword(String(b.password || ''), user.passwordHash)) {
      throw bad('Kullanıcı adı veya şifre hatalı.', 401);
    }
    const token = createSession(user.id);
    send(200, { token, profile: publicProfile(user) });
  });

  router.post('/api/auth/logout', ({ token, send }) => {
    destroySession(token);
    send(200, { ok: true });
  });

  // --- Profile ---
  router.get('/api/me', (ctx) => {
    const user = requireAuth(ctx);
    ctx.send(200, { profile: publicProfile(user) });
  });

  router.post('/api/me', async (ctx) => {
    const user = requireAuth(ctx);
    const b = await ctx.body();
    for (const f of ['university', 'faculty', 'grade', 'avatar']) {
      if (b[f] !== undefined) user[f] = b[f];
    }
    ctx.send(200, { profile: publicProfile(user) });
  });

  // Daily login bonus + streak.
  router.post('/api/daily/login', (ctx) => {
    const user = requireAuth(ctx);
    ctx.send(200, claimDailyLogin(user));
  });

  // --- Match ---
  router.post('/api/match/start', async (ctx) => {
    const user = requireAuth(ctx);
    const b = await ctx.body();
    ctx.send(201, startMatch(user, b.category || 'law'));
  });

  router.post('/api/match/:id/answer', async (ctx) => {
    const user = requireAuth(ctx);
    const b = await ctx.body();
    if (typeof b.choice !== 'number') throw bad('Geçerli bir seçenek gönderin.');
    ctx.send(200, answerQuestion(user, ctx.params.id, b.questionId, b.choice, b.timeMs));
  });

  router.post('/api/match/:id/finish', (ctx) => {
    const user = requireAuth(ctx);
    ctx.send(200, finishMatch(user, ctx.params.id));
  });

  // --- Daily Case ---
  router.get('/api/daily-case', (ctx) => {
    const user = requireAuth(ctx);
    ctx.send(200, getDailyCase(user));
  });

  router.post('/api/daily-case/solve', async (ctx) => {
    const user = requireAuth(ctx);
    const b = await ctx.body();
    if (typeof b.choice !== 'number') throw bad('Geçerli bir seçenek gönderin.');
    ctx.send(200, solveDailyCase(user, b.choice));
  });

  // --- Leaderboard ---
  router.get('/api/leaderboard', (ctx) => {
    const user = userFromToken(ctx.token); // optional; affects scoping + "me"
    ctx.send(200, leaderboard(user, {
      scope: ctx.query.scope || 'global',
      range: ctx.query.range || 'allTime',
      limit: Math.min(parseInt(ctx.query.limit, 10) || 50, 100)
    }));
  });
}
