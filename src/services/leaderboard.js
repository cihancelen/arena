// Leaderboards (PRD §15). Scopes: global / university / faculty.
// Ranges: weekly (weeklyXp) / allTime (total xp).
import { data } from '../store.js';

function rankBy(users, metric) {
  return users
    .map(u => ({
      id: u.id,
      username: u.username,
      avatar: u.avatar,
      university: u.university,
      faculty: u.faculty,
      level: u.level,
      value: metric(u)
    }))
    .sort((a, b) => b.value - a.value);
}

export function leaderboard(viewer, { scope = 'global', range = 'allTime', limit = 50 } = {}) {
  let users = Object.values(data().users);

  if (scope === 'university' && viewer?.university) {
    users = users.filter(u => u.university === viewer.university);
  } else if (scope === 'faculty' && viewer?.faculty) {
    users = users.filter(u => u.faculty === viewer.faculty);
  }

  const metric = range === 'weekly' ? (u => u.weeklyXp || 0) : (u => u.xp || 0);
  const ranked = rankBy(users, metric);

  const entries = ranked.slice(0, limit).map((e, i) => ({ ...e, rank: i + 1 }));
  const meIndex = ranked.findIndex(e => e.id === viewer?.id);
  const me = meIndex >= 0
    ? { ...ranked[meIndex], rank: meIndex + 1, total: ranked.length }
    : null;

  return { scope, range, entries, me };
}
