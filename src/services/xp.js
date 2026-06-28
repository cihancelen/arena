// XP and level math. Award amounts come straight from PRD §11.
export const XP = {
  CORRECT_ANSWER: 10,   // per correct answer
  SPEED_BONUS_MAX: 15,  // scaled by how fast the correct answer came in
  STREAK_BONUS: 50,     // awarded when a correct streak hits the threshold
  STREAK_THRESHOLD: 3,  // consecutive correct answers needed for a streak bonus
  PERFECT_MATCH: 100,   // all answers correct
  WIN_MATCH: 75,        // finishing a match (single player always "wins")
  DAILY_LOGIN: 25,
  DAILY_CASE: 40
};

// Progressive level curve: each level costs a bit more than the last.
// Total XP required to *reach* level n (n starts at 1).
export function xpForLevel(n) {
  if (n <= 1) return 0;
  // 100, 250, 450, 700, ... quadratic-ish growth
  return Math.round(50 * (n - 1) * n);
}

export function levelFromXp(xp) {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  return level;
}

// Returns progress info for the UI: current level, xp into the level, and the
// span of the current level.
export function progress(xp) {
  const level = levelFromXp(xp);
  const floor = xpForLevel(level);
  const ceil = xpForLevel(level + 1);
  return {
    level,
    xp,
    xpIntoLevel: xp - floor,
    xpForNextLevel: ceil - floor,
    nextLevelAt: ceil
  };
}
