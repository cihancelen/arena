# ⚔️ Arena — Social Learning Platform

> Learning should feel like gaming. Instead of forcing students to study, Arena
> makes them *want* to come back every day.

Arena is a social learning platform where students improve their knowledge by
playing short, competitive games instead of passively consuming content. **Law
is the first vertical**, but the game engine is category-agnostic by design —
medicine, KPSS, software engineering, languages, etc. plug in as pure data with
no architectural changes.

This repository is the **MVP** described in the product PRD. The MVP exists to
answer a single question: *will law students voluntarily return every day?*

---

## What's in the MVP

The full core gameplay loop, end to end:

```
Open app → Claim daily reward → Play a match → Earn XP → Unlock rewards → See ranking → Play again
```

| PRD area | Status | Notes |
|---|---|---|
| Authentication | ✅ | Username/password, scrypt hashing, bearer-token sessions |
| Onboarding | ✅ | University / faculty / grade / avatar, 3-step flow |
| Home | ✅ | Daily streak, quick-play entry, category picker |
| Quick Match | ✅ | 5 questions, 15s timer, **live simulated opponent**, speed + streak bonuses |
| Question Engine | ✅ | Category-agnostic; answers never sent to the client until answered |
| XP & Levels | ✅ | Award values straight from the PRD; progressive level curve |
| Daily Case | ✅ | One curated scenario/day, deterministic rotation, +40 XP |
| Leaderboard | ✅ | Global / University / Faculty × Weekly / All-time |
| Achievements | ✅ | 8 basic achievements, auto-unlocked |
| Daily login bonus & streak | ✅ | +25 XP, streak tracking, best-streak stat |

**Deliberately scoped out for the MVP** (per the PRD "Excluded" list): chat,
voice, AI assistant, marketplace, premium, guilds, tournaments, bluff/judge
modes. Real-time multiplayer rooms are stubbed as a single-player match against a
**simulated opponent** — the same `start → answer → finish` API will back true
WebSocket rooms later without changing the client flow.

---

## Tech & design choices

- **Zero runtime dependencies.** The backend is Node's built-in `http` module
  (tiny router + JSON parsing + static serving). It runs anywhere Node ≥ 20 is
  installed — no `npm install`, no network, no build step.
- **Vanilla-JS SPA** frontend (`public/`). Mobile-first, dark, playful — the
  design language is *Duolingo × Linear × Discord* per the PRD.
- **Category-agnostic engine.** Content lives in `src/data/content.js` with a
  generic schema. Adding a vertical is data, not code.
- **Swappable persistence.** Everything goes through `src/store.js` (a
  JSON-file-backed in-memory store). Replace it with Postgres/SQLite without
  touching the service layer.

---

## Run it

```bash
npm start            # → http://localhost:3000
# or: npm run dev    # auto-restart on file changes
# or: PORT=8080 npm start
```

Then open the URL, create an account, and play a match.

## Test

```bash
npm test             # node:test — XP curve, streaks, match flow, daily case, leaderboard
```

---

## Project layout

```
src/
  server.js              # http server: router, JSON, static files, SPA fallback
  api.js                 # API routes (thin handlers → services)
  store.js               # in-memory store + atomic JSON persistence
  auth.js                # scrypt password hashing + session tokens
  data/content.js        # questions, daily cases, categories (the only "law-specific" file)
  services/
    xp.js                # XP award table + level curve
    users.js             # user lifecycle, XP grants, daily-login streak
    match.js             # Quick Match engine (start / answer / finish)
    dailyCase.js         # daily scenario rotation + solving
    leaderboard.js       # scope/range ranking
    achievements.js      # achievement definitions + evaluation
public/
  index.html, styles.css, app.js   # the SPA
test/
  core.test.js
```

## API reference (brief)

| Method & path | Auth | Purpose |
|---|---|---|
| `POST /api/auth/register` | – | Create account + onboarding, returns token |
| `POST /api/auth/login` | – | Login, returns token |
| `POST /api/auth/logout` | token | Invalidate session |
| `GET /api/me` | token | Current profile (level, XP, stats, achievements) |
| `POST /api/me` | token | Update onboarding fields |
| `POST /api/daily/login` | token | Claim daily bonus + advance streak |
| `GET /api/categories` | – | Available verticals |
| `POST /api/match/start` | token | Start a Quick Match (`{category}`) |
| `POST /api/match/:id/answer` | token | Submit an answer (`{questionId, choice, timeMs}`) |
| `POST /api/match/:id/finish` | token | Finish match, grant win/perfect bonus |
| `GET /api/daily-case` | token | Today's case (answer hidden until solved) |
| `POST /api/daily-case/solve` | token | Solve today's case |
| `GET /api/leaderboard` | optional | `?scope=global\|university\|faculty&range=allTime\|weekly` |

Answers to questions and daily cases are never sent to the client until the user
has answered — scoring happens server-side.

---

## Next steps (post-MVP, per PRD roadmap)

1. Real-time multiplayer rooms (WebSocket) behind the existing match API; invite
   codes & private rooms.
2. Friends, push notifications, advanced stats.
3. Content CMS so non-engineers can add questions/cases per vertical.
4. New verticals (medicine, KPSS, software, languages).
5. Coins/shop, seasons, bluff & judge modes.
