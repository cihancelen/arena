// Basic achievements (PRD MVP scope). Each has a `check(user)` predicate run
// after every XP-earning event. Unlocks are stored on the user and never revoked.
export const ACHIEVEMENTS = [
  { id: 'first_match', name: 'İlk Maç', emoji: '🎮', desc: 'İlk maçını tamamla.',
    check: u => u.stats.matchesPlayed >= 1 },
  { id: 'sharp_shooter', name: 'Keskin Nişancı', emoji: '🎯', desc: 'Kusursuz bir maç yap (tüm sorular doğru).',
    check: u => u.stats.perfectMatches >= 1 },
  { id: 'streak_3', name: 'Seri Başlıyor', emoji: '🔥', desc: '3 günlük giriş serisine ulaş.',
    check: u => u.streak.count >= 3 },
  { id: 'streak_7', name: 'Haftalık İstikrar', emoji: '⚡', desc: '7 günlük giriş serisine ulaş.',
    check: u => u.streak.count >= 7 },
  { id: 'level_5', name: 'Yükseliş', emoji: '📈', desc: '5. seviyeye ulaş.',
    check: u => u.level >= 5 },
  { id: 'centurion', name: 'Yüzler Kulübü', emoji: '💯', desc: '100 soruyu doğru cevapla.',
    check: u => u.stats.correctAnswers >= 100 },
  { id: 'case_solver', name: 'Dosya Avcısı', emoji: '📂', desc: 'İlk Günün Davası’nı çöz.',
    check: u => u.stats.dailyCasesSolved >= 1 },
  { id: 'scholar', name: 'Hukukçu Adayı', emoji: '⚖️', desc: '500 soru cevapla.',
    check: u => u.stats.questionsAnswered >= 500 }
];

// Returns the list of newly-unlocked achievement objects (and mutates user).
export function evaluate(user) {
  const newly = [];
  for (const a of ACHIEVEMENTS) {
    if (!user.achievements.includes(a.id) && a.check(user)) {
      user.achievements.push(a.id);
      newly.push({ id: a.id, name: a.name, emoji: a.emoji, desc: a.desc });
    }
  }
  return newly;
}

export function describe(ids) {
  return ACHIEVEMENTS.map(a => ({
    id: a.id, name: a.name, emoji: a.emoji, desc: a.desc,
    unlocked: ids.includes(a.id)
  }));
}
