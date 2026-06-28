// Arena SPA — vanilla JS, no build step. Screens render into #app; state lives
// in `state`; the API client wraps fetch with the saved bearer token.

const $app = document.getElementById('app');
const $toast = document.getElementById('toast');

const state = {
  token: localStorage.getItem('arena_token') || null,
  profile: null,
  categories: [],
  tab: 'home',
  match: null
};

// --------------------------------------------------------------------- API
async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch('/api' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(state.token ? { Authorization: 'Bearer ' + state.token } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Bir hata oluştu.');
  return data;
}

function setToken(token) {
  state.token = token;
  if (token) localStorage.setItem('arena_token', token);
  else localStorage.removeItem('arena_token');
}

// ------------------------------------------------------------------- utils
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LETTERS = ['A', 'B', 'C', 'D', 'E'];

function toast(msg, kind = '') {
  const el = h(`<div class="toast ${kind}">${esc(msg)}</div>`);
  $toast.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

function confetti() {
  const colors = ['#7c5cff', '#2dd4bf', '#facc15', '#fb7185', '#34d399'];
  const wrap = h('<div class="confetti"></div>');
  for (let i = 0; i < 40; i++) {
    const dot = h('<i></i>');
    dot.style.left = Math.random() * 100 + '%';
    dot.style.background = colors[i % colors.length];
    dot.style.animationDelay = Math.random() * 0.4 + 's';
    dot.style.transform = `translateY(0) rotate(${Math.random() * 360}deg)`;
    wrap.appendChild(dot);
  }
  document.body.appendChild(wrap);
  setTimeout(() => wrap.remove(), 2200);
}

function rewardToasts(award) {
  if (!award) return;
  if (award.leveledUp) { toast(`🎉 Seviye ${award.level}!`, 'win'); confetti(); }
  (award.unlocked || []).forEach(a => toast(`${a.emoji} Başarım: ${a.name}`, 'win'));
}

function render(node) {
  $app.replaceChildren(node);
}

// ----------------------------------------------------------------- boot
async function boot() {
  try {
    const { categories } = await api('/categories');
    state.categories = categories;
  } catch { /* offline-tolerant */ }

  if (state.token) {
    try {
      const { profile } = await api('/me');
      state.profile = profile;
      await afterLogin(false);
      return;
    } catch {
      setToken(null);
    }
  }
  renderAuth();
}

async function afterLogin(fresh) {
  // Claim daily login bonus once per day on entry.
  try {
    const r = await api('/daily/login', { method: 'POST' });
    if (r.claimed) {
      toast(`🔥 ${r.streak} günlük seri • +25 XP`, 'xp');
      rewardToasts(r.award);
      await refreshProfile();
    }
  } catch { /* ignore */ }
  if (fresh) confetti();
  go('home');
}

async function refreshProfile() {
  const { profile } = await api('/me');
  state.profile = profile;
}

// ============================================================== AUTH SCREENS
function renderAuth() {
  const node = h(`
    <div class="screen center">
      <div class="brand">⚔️</div>
      <div class="brand-title">Arena</div>
      <p class="muted" style="margin:10px 0 28px; max-width: 300px;">
        Çalışma değil, oyun. Her gün birkaç maç yap, bilgini yükselt, sıralamada yüksel.
      </p>
      <div class="stack" style="width:100%; max-width: 340px;">
        <button class="btn" id="go-register">Hesap Oluştur</button>
        <button class="btn secondary" id="go-login">Giriş Yap</button>
      </div>
      <p class="tiny muted" style="margin-top:28px;">Hukuk · ve yakında daha fazla kategori</p>
    </div>
  `);
  node.querySelector('#go-register').onclick = renderRegister;
  node.querySelector('#go-login').onclick = renderLogin;
  render(node);
}

function renderLogin() {
  const node = h(`
    <div class="screen">
      <button class="link" id="back" style="align-self:flex-start; margin-bottom:18px;">← Geri</button>
      <h1 style="margin-bottom:20px;">Tekrar hoş geldin 👋</h1>
      <div class="stack">
        <div class="field"><label>Kullanıcı adı</label><input class="input" id="u" autocomplete="username" /></div>
        <div class="field"><label>Şifre</label><input class="input" id="p" type="password" autocomplete="current-password" /></div>
        <button class="btn" id="submit">Giriş Yap</button>
      </div>
    </div>
  `);
  node.querySelector('#back').onclick = renderAuth;
  node.querySelector('#submit').onclick = async (e) => {
    const btn = e.target; btn.disabled = true;
    try {
      const { token, profile } = await api('/auth/login', {
        method: 'POST',
        body: { username: node.querySelector('#u').value, password: node.querySelector('#p').value }
      });
      setToken(token); state.profile = profile;
      await afterLogin(false);
    } catch (err) { toast(err.message); btn.disabled = false; }
  };
  render(node);
}

const UNIVERSITIES = ['İstanbul Üniversitesi', 'Ankara Üniversitesi', 'Galatasaray Üniversitesi', 'Marmara Üniversitesi', 'Dokuz Eylül Üniversitesi', 'Bilkent Üniversitesi', 'Koç Üniversitesi', 'Diğer'];
const AVATARS = ['🎓', '⚖️', '🦊', '🐼', '🦉', '🐺', '🦁', '🐸', '🐯', '🐱', '🐲', '🦅'];

function renderRegister() {
  const form = { username: '', password: '', university: UNIVERSITIES[0], faculty: 'Hukuk Fakültesi', grade: '1', avatar: AVATARS[0] };
  let step = 0;
  const steps = ['account', 'school', 'avatar'];

  function draw() {
    const node = h(`<div class="screen"><div class="steps">${steps.map((_, i) => `<span class="${i <= step ? 'on' : ''}"></span>`).join('')}</div><div id="body"></div></div>`);
    const body = node.querySelector('#body');

    if (steps[step] === 'account') {
      body.appendChild(h(`
        <div class="stack">
          <h1>Hesabını oluştur</h1>
          <div class="field"><label>Kullanıcı adı</label><input class="input" id="u" value="${esc(form.username)}" placeholder="en az 3 karakter" /></div>
          <div class="field"><label>Şifre</label><input class="input" id="p" type="password" value="${esc(form.password)}" placeholder="en az 6 karakter" /></div>
          <button class="btn" id="next">Devam</button>
        </div>`));
      body.querySelector('#next').onclick = () => {
        form.username = body.querySelector('#u').value.trim();
        form.password = body.querySelector('#p').value;
        if (form.username.length < 3) return toast('Kullanıcı adı en az 3 karakter.');
        if (form.password.length < 6) return toast('Şifre en az 6 karakter.');
        step++; draw();
      };
    } else if (steps[step] === 'school') {
      body.appendChild(h(`
        <div class="stack">
          <h1>Okulun</h1>
          <p class="muted tiny">Sıralamalarda kendi üniversiteni rakip alacaksın.</p>
          <div class="field"><label>Üniversite</label>
            <select class="input" id="uni">${UNIVERSITIES.map(u => `<option ${u === form.university ? 'selected' : ''}>${esc(u)}</option>`).join('')}</select></div>
          <div class="field"><label>Fakülte</label><input class="input" id="fac" value="${esc(form.faculty)}" /></div>
          <div class="field"><label>Sınıf</label>
            <select class="input" id="grade">${['Hazırlık', '1', '2', '3', '4', 'Mezun'].map(g => `<option ${g === form.grade ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></div>
          <button class="btn" id="next">Devam</button>
          <button class="btn ghost" id="back">← Geri</button>
        </div>`));
      body.querySelector('#back').onclick = () => { step--; draw(); };
      body.querySelector('#next').onclick = () => {
        form.university = body.querySelector('#uni').value;
        form.faculty = body.querySelector('#fac').value.trim();
        form.grade = body.querySelector('#grade').value;
        step++; draw();
      };
    } else {
      body.appendChild(h(`
        <div class="stack">
          <h1>Avatarını seç</h1>
          <div class="avatar-grid" id="grid">
            ${AVATARS.map(a => `<button class="avatar-opt ${a === form.avatar ? 'active' : ''}" data-a="${a}">${a}</button>`).join('')}
          </div>
          <button class="btn success" id="finish">Maça Başla ⚔️</button>
          <button class="btn ghost" id="back">← Geri</button>
        </div>`));
      body.querySelectorAll('.avatar-opt').forEach(b => b.onclick = () => {
        form.avatar = b.dataset.a;
        body.querySelectorAll('.avatar-opt').forEach(x => x.classList.toggle('active', x === b));
      });
      body.querySelector('#back').onclick = () => { step--; draw(); };
      body.querySelector('#finish').onclick = async (e) => {
        e.target.disabled = true;
        try {
          const { token, profile } = await api('/auth/register', { method: 'POST', body: form });
          setToken(token); state.profile = profile;
          await afterLogin(true);
        } catch (err) { toast(err.message); e.target.disabled = false; }
      };
    }
    render(node);
  }
  draw();
}

// ================================================================ APP SHELL
function topbar() {
  const p = state.profile;
  const pct = Math.min(100, Math.round((p.xpIntoLevel / Math.max(1, p.xpForNextLevel)) * 100));
  return `
    <div class="topbar">
      <button class="avatar" id="tb-avatar">${p.avatar}</button>
      <div class="level-chip">
        <div class="spread tiny"><b>Seviye ${p.level}</b><span class="muted">${p.xpIntoLevel}/${p.xpForNextLevel} XP</span></div>
        <div class="xpbar"><i style="width:${pct}%"></i></div>
      </div>
      <span class="pill xp">⭐ ${p.xp}</span>
    </div>`;
}

function nav() {
  const tabs = [
    ['home', '🏠', 'Ana Sayfa'], ['leaderboard', '🏆', 'Sıralama'],
    ['daily', '📂', 'Günün Davası'], ['profile', '👤', 'Profil']
  ];
  const el = h(`<div class="nav">${tabs.map(([k, ic, label]) =>
    `<button data-tab="${k}" class="${state.tab === k ? 'on' : ''}"><span class="ic">${ic}</span>${label}</button>`).join('')}</div>`);
  el.querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.tab));
  return el;
}

function shell(tab, inner) {
  state.tab = tab;
  const node = h(`<div class="screen" style="padding:0;"></div>`);
  node.appendChild(h(topbar()));
  node.querySelector('#tb-avatar')?.addEventListener('click', () => go('profile'));
  const scroll = h('<div class="scroll"></div>');
  scroll.appendChild(inner);
  node.appendChild(scroll);
  node.appendChild(nav());
  render(node);
}

async function go(tab) {
  if (tab === 'home') return renderHome();
  if (tab === 'leaderboard') return renderLeaderboard();
  if (tab === 'daily') return renderDailyCase();
  if (tab === 'profile') return renderProfile();
}

// =================================================================== HOME
function renderHome() {
  const p = state.profile;
  const inner = h(`
    <div class="stack">
      <div class="hero">
        <div class="tiny" style="opacity:.85; font-weight:700;">HOŞ GELDİN, ${esc(p.username).toUpperCase()}</div>
        <h2 style="margin:6px 0 4px;">Bugün ${p.streak.count} günlük serideydin 🔥</h2>
        <p class="tiny" style="opacity:.9;">10 dakikan mı var? Bir maç tam zamanında.</p>
      </div>

      <button class="hero" id="quick" style="background:linear-gradient(135deg,#2dd4bf,#0ea5a3); text-align:left;">
        <div class="spread">
          <div>
            <div class="tiny" style="opacity:.9; font-weight:800;">QUICK MATCH</div>
            <h2 style="margin-top:4px;">Hızlı Maç ⚔️</h2>
            <p class="tiny" style="opacity:.9;">5 soru · canlı rakip · XP kazan</p>
          </div>
          <div style="font-size:40px;">▶️</div>
        </div>
      </button>

      <div class="tiles">
        <button class="tile" data-tab="daily">
          <div class="ic">📂</div><b>Günün Davası</b><span class="muted tiny">+40 XP · günde bir</span>
        </button>
        <button class="tile" data-tab="leaderboard">
          <div class="ic">🏆</div><b>Sıralama</b><span class="muted tiny">Sıranı gör</span>
        </button>
        <div class="tile wide">
          <div class="row">
            <span class="streak-flame">🔥</span>
            <div><b>${p.streak.count} günlük seri</b><div class="muted tiny">En iyi: ${p.stats.bestStreak} gün</div></div>
          </div>
          <span class="pill gold">⭐ Seviye ${p.level}</span>
        </div>
      </div>

      <div class="card">
        <div class="spread"><b>Kategori seç</b><span class="muted tiny">İlk dikey: Hukuk</span></div>
        <div class="stack" style="margin-top:12px;" id="cats"></div>
      </div>
    </div>
  `);

  inner.querySelector('#quick').onclick = () => startMatch('law');
  inner.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => go(b.dataset.tab));

  const cats = inner.querySelector('#cats');
  state.categories.forEach(c => {
    const row = h(`<button class="lb-row"><span class="lb-face">${c.emoji}</span>
      <div><b>${esc(c.name)}</b><div class="muted tiny">${esc(c.tagline)}</div></div>
      <span class="pill" style="margin-left:auto;">Oyna ▶</span></button>`);
    row.onclick = () => startMatch(c.id);
    cats.appendChild(row);
  });

  shell('home', inner);
}

// ================================================================== MATCH
async function startMatch(category) {
  try {
    const match = await api('/match/start', { method: 'POST', body: { category } });
    state.match = { ...match, current: 0, qStartedAt: 0, correct: 0 };
    renderQuestion();
  } catch (err) { toast(err.message); }
}

function renderQuestion() {
  const m = state.match;
  const q = m.questions[m.current];
  const node = h(`
    <div class="screen">
      <div class="qheader">
        <button class="link" id="quit">✕</button>
        <span class="qcount">Soru ${m.current + 1}/${m.total}</span>
        <span class="pill">${esc(q.topic)}</span>
      </div>
      <div class="timer-wrap" id="timer"><i></i></div>
      <div class="vs">
        <div class="who"><div class="face">${state.profile.avatar}</div>Sen<div class="score" id="me-score">${m.correct}</div></div>
        <div class="dash">VS</div>
        <div class="who"><div class="face">${m.opponent.avatar}</div>${esc(m.opponent.name)}<div class="score">${m.opponent.score}</div></div>
      </div>
      <div class="prompt">${esc(q.prompt)}</div>
      <div class="choices" id="choices">
        ${q.choices.map((c, i) => `<button class="choice" data-i="${i}"><span class="key">${LETTERS[i]}</span><span>${esc(c)}</span></button>`).join('')}
      </div>
    </div>
  `);

  node.querySelector('#quit').onclick = () => { if (confirm('Maçtan çıkılsın mı?')) go('home'); };

  // Timer
  const limit = m.timeLimitMs;
  const start = performance.now();
  const bar = node.querySelector('#timer');
  const fill = bar.querySelector('i');
  let answered = false;
  const tick = () => {
    if (answered) return;
    const elapsed = performance.now() - start;
    const left = Math.max(0, 1 - elapsed / limit);
    fill.style.width = (left * 100) + '%';
    bar.classList.toggle('warn', left < 0.34);
    if (left <= 0) return submit(q.choices.length, elapsed); // timeout -> invalid choice
    m._raf = requestAnimationFrame(tick);
  };
  m._raf = requestAnimationFrame(tick);

  async function submit(choice, timeMs) {
    if (answered) return;
    answered = true;
    cancelAnimationFrame(m._raf);
    const buttons = node.querySelectorAll('.choice');
    buttons.forEach(b => b.disabled = true);
    try {
      const r = await api(`/match/${m.matchId}/answer`, {
        method: 'POST',
        body: { questionId: q.id, choice, timeMs: Math.round(timeMs) }
      });
      buttons.forEach(b => {
        const i = +b.dataset.i;
        if (i === r.correctIndex) b.classList.add('correct');
        else if (i === choice) b.classList.add('wrong');
        else b.classList.add('dim');
      });
      if (r.correct) { m.correct++; node.querySelector('#me-score').textContent = m.correct; }
      rewardToasts(r);
      await refreshProfile();
      showExplanation(node, r, q, choice);
    } catch (err) { toast(err.message); go('home'); }
  }

  node.querySelectorAll('.choice').forEach(b =>
    b.onclick = () => submit(+b.dataset.i, performance.now() - start));

  render(node);
}

function showExplanation(node, r, q, choice) {
  const m = state.match;
  const isLast = m.current + 1 >= m.total;
  const sheet = h(`
    <div class="sheet ${r.correct ? 'correct' : 'wrong'}">
      <div class="spread" style="margin-bottom:10px;">
        <div class="verdict ${r.correct ? 'ok' : 'no'}">${r.correct ? '✓ Doğru!' : '✕ Yanlış'}</div>
        <div class="xp-pop">+${r.xp} XP</div>
      </div>
      ${r.breakdown && (r.breakdown.speedBonus || r.breakdown.streakBonus) ? `<div class="tiny muted" style="margin-bottom:8px;">
        ${r.breakdown.speedBonus ? `⚡ Hız +${r.breakdown.speedBonus} ` : ''}${r.breakdown.streakBonus ? `🔥 Seri +${r.breakdown.streakBonus}` : ''}</div>` : ''}
      <h3 style="margin-bottom:6px;">${esc(q.topic)}</h3>
      <p class="muted" style="font-size:15px; line-height:1.55;">${esc(r.explanation)}</p>
      <button class="btn ${r.correct ? 'success' : ''}" id="next" style="margin-top:16px;">${isLast ? 'Sonuçları Gör' : 'Sonraki Soru →'}</button>
    </div>
  `);
  sheet.querySelector('#next').onclick = async () => {
    sheet.remove();
    if (isLast) return finishMatch();
    m.current++;
    renderQuestion();
  };
  node.appendChild(sheet);
}

async function finishMatch() {
  const m = state.match;
  try {
    const r = await api(`/match/${m.matchId}/finish`, { method: 'POST' });
    await refreshProfile();
    rewardToasts(r);
    renderResults(r);
  } catch (err) { toast(err.message); go('home'); }
}

function renderResults(r) {
  const emoji = r.result === 'win' ? '🏆' : r.result === 'draw' ? '🤝' : '💪';
  const title = r.result === 'win' ? 'Kazandın!' : r.result === 'draw' ? 'Berabere!' : 'İyi denemeydi!';
  if (r.result === 'win' || r.perfect) confetti();
  const node = h(`
    <div class="screen center">
      <div class="result-emoji">${emoji}</div>
      <h1 style="margin:8px 0;">${title}</h1>
      <p class="muted">${r.correct}/${r.total} doğru ${r.perfect ? '· Kusursuz! 💯' : ''}</p>
      <div class="vs" style="margin:18px 0;">
        <div class="who"><div class="face">${state.profile.avatar}</div>Sen<div class="score">${r.correct}</div></div>
        <div class="dash">-</div>
        <div class="who"><div class="face">${r.opponent.avatar}</div>${esc(r.opponent.name)}<div class="score">${r.opponent.score}</div></div>
      </div>
      <div class="stat-grid" style="width:100%; margin-bottom:18px;">
        <div class="card"><div class="big xp-pop">+${r.xpEarned}</div><div class="muted tiny">Toplam XP</div></div>
        <div class="card"><div class="big">⭐ ${state.profile.level}</div><div class="muted tiny">Seviye</div></div>
      </div>
      ${r.winBonus ? `<p class="tiny muted" style="margin-bottom:14px;">Maç bonusu +${r.winBonus} XP${r.perfectBonus ? ` · Kusursuz +${r.perfectBonus} XP` : ''}</p>` : ''}
      <div class="stack" style="width:100%;">
        <button class="btn" id="again">Tekrar Oyna ⚔️</button>
        <button class="btn secondary" id="lb">Sıralamayı Gör 🏆</button>
        <button class="btn ghost" id="home">Ana Sayfa</button>
      </div>
    </div>
  `);
  node.querySelector('#again').onclick = () => startMatch(state.match.category);
  node.querySelector('#lb').onclick = () => go('leaderboard');
  node.querySelector('#home').onclick = () => go('home');
  render(node);
}

// ============================================================ LEADERBOARD
function renderLeaderboard() {
  let scope = 'global', range = 'allTime';
  const inner = h(`<div class="stack">
    <h2>Sıralama 🏆</h2>
    <div class="tabs" id="scopes">
      <button data-v="global" class="on">Global</button>
      <button data-v="university">Üniversite</button>
      <button data-v="faculty">Fakülte</button>
    </div>
    <div class="tabs" id="ranges">
      <button data-v="allTime" class="on">Tüm Zamanlar</button>
      <button data-v="weekly">Bu Hafta</button>
    </div>
    <div id="list" class="stack"></div>
  </div>`);

  async function load() {
    const list = inner.querySelector('#list');
    list.replaceChildren(h('<p class="muted tiny center">Yükleniyor…</p>'));
    try {
      const data = await api(`/leaderboard?scope=${scope}&range=${range}&limit=50`);
      list.replaceChildren();
      if (!data.entries.length) { list.appendChild(h('<div class="card center muted">Henüz kimse yok. İlk sen ol! ⚔️</div>')); return; }
      data.entries.forEach(e => list.appendChild(lbRow(e, e.id === state.profile.id)));
      if (data.me && data.me.rank > data.entries.length) {
        list.appendChild(h('<div class="divider"></div>'));
        list.appendChild(lbRow(data.me, true));
      }
    } catch (err) { list.replaceChildren(h(`<p class="muted tiny center">${esc(err.message)}</p>`)); }
  }

  inner.querySelectorAll('#scopes button').forEach(b => b.onclick = () => {
    scope = b.dataset.v; setOn(inner, '#scopes', b); load();
  });
  inner.querySelectorAll('#ranges button').forEach(b => b.onclick = () => {
    range = b.dataset.v; setOn(inner, '#ranges', b); load();
  });

  shell('leaderboard', inner);
  load();
}

function lbRow(e, me) {
  const medal = e.rank === 1 ? '🥇' : e.rank === 2 ? '🥈' : e.rank === 3 ? '🥉' : e.rank;
  return h(`<div class="lb-row ${me ? 'me' : ''}">
    <div class="lb-rank ${e.rank <= 3 ? 'top' : ''}">${medal}</div>
    <div class="lb-face">${e.avatar || '🎓'}</div>
    <div><b>${esc(e.username)}</b><div class="muted tiny">${esc(e.university || 'Bağımsız')} · Sv.${e.level}</div></div>
    <div class="lb-val">${e.value} XP</div>
  </div>`);
}

function setOn(root, sel, active) {
  root.querySelectorAll(`${sel} button`).forEach(x => x.classList.toggle('on', x === active));
}

// ============================================================= DAILY CASE
async function renderDailyCase() {
  const inner = h('<div class="stack"><p class="muted tiny center">Yükleniyor…</p></div>');
  shell('daily', inner);
  try {
    const c = await api('/daily-case');
    drawDailyCase(inner, c);
  } catch (err) { inner.replaceChildren(h(`<p class="muted center">${esc(err.message)}</p>`)); }
}

function drawDailyCase(inner, c) {
  inner.replaceChildren();
  inner.appendChild(h(`
    <div class="hero" style="background:linear-gradient(135deg,#fbbf24,#f59e0b);">
      <div class="tiny" style="font-weight:800; opacity:.9;">GÜNÜN DAVASI · ${esc(c.date)}</div>
      <h2 style="margin:6px 0 2px;">${esc(c.title)}</h2>
      <span class="pill" style="background:rgba(0,0,0,.2); color:#fff;">${esc(c.topic)} · +${c.reward} XP</span>
    </div>`));
  inner.appendChild(h(`<div class="case-scenario">${esc(c.scenario)}</div>`));
  inner.appendChild(h(`<div class="prompt" style="font-size:17px;">${esc(c.question)}</div>`));

  const choicesWrap = h('<div class="choices"></div>');
  c.choices.forEach((text, i) => {
    const b = h(`<button class="choice" data-i="${i}"><span class="key">${LETTERS[i]}</span><span>${esc(text)}</span></button>`);
    choicesWrap.appendChild(b);
  });
  inner.appendChild(choicesWrap);

  function reveal(answer, chosen, explanation) {
    choicesWrap.querySelectorAll('.choice').forEach(b => {
      const i = +b.dataset.i; b.disabled = true;
      if (i === answer) b.classList.add('correct');
      else if (i === chosen) b.classList.add('wrong');
      else b.classList.add('dim');
    });
    inner.appendChild(h(`<div class="card ${chosen === answer ? '' : ''}">
      <div class="verdict ${chosen === answer ? 'ok' : 'no'}" style="margin-bottom:8px;">${chosen === answer ? '✓ Doğru' : '✕ Yanlış'}</div>
      <p class="muted" style="font-size:15px; line-height:1.55;">${esc(explanation)}</p>
    </div>`));
  }

  if (c.solved && c.result) {
    reveal(c.result.answer, c.result.choice, c.result.explanation);
    inner.appendChild(h('<p class="tiny muted center">Bugünün davası tamamlandı. Yarın yenisi gelecek! 📂</p>'));
    return;
  }

  choicesWrap.querySelectorAll('.choice').forEach(b => b.onclick = async () => {
    const choice = +b.dataset.i;
    choicesWrap.querySelectorAll('.choice').forEach(x => x.disabled = true);
    try {
      const r = await api('/daily-case/solve', { method: 'POST', body: { choice } });
      reveal(r.answer, choice, r.explanation);
      toast(`📂 Günün Davası · +${r.xp} XP`, 'xp');
      rewardToasts(r);
      await refreshProfile();
    } catch (err) {
      toast(err.message);
      choicesWrap.querySelectorAll('.choice').forEach(x => x.disabled = false);
    }
  });
}

// ================================================================ PROFILE
function renderProfile() {
  const p = state.profile;
  const pct = Math.min(100, Math.round((p.xpIntoLevel / Math.max(1, p.xpForNextLevel)) * 100));
  const unlocked = p.achievements.filter(a => a.unlocked).length;
  const inner = h(`
    <div class="stack">
      <div class="profile-head">
        <div class="profile-avatar">${p.avatar}</div>
        <h1>${esc(p.username)}</h1>
        <p class="muted tiny">${esc(p.university || 'Bağımsız')} · ${esc(p.faculty || '')} ${p.grade ? '· ' + esc(p.grade) : ''}</p>
        <div class="row" style="margin-top:6px;">
          <span class="pill gold">⭐ Seviye ${p.level}</span>
          <span class="pill xp">${p.xp} XP</span>
          <span class="pill">🔥 ${p.streak.count} gün</span>
        </div>
      </div>

      <div class="card">
        <div class="spread tiny"><b>Sonraki seviye</b><span class="muted">${p.xpIntoLevel}/${p.xpForNextLevel} XP</span></div>
        <div class="xpbar" style="margin-top:8px;"><i style="width:${pct}%"></i></div>
      </div>

      <div class="stat-grid">
        <div class="card"><div class="big">${p.stats.matchesPlayed}</div><div class="muted tiny">Maç</div></div>
        <div class="card"><div class="big">${p.stats.correctAnswers}</div><div class="muted tiny">Doğru cevap</div></div>
        <div class="card"><div class="big">${p.stats.perfectMatches}</div><div class="muted tiny">Kusursuz maç</div></div>
        <div class="card"><div class="big">${p.stats.dailyCasesSolved}</div><div class="muted tiny">Çözülen dava</div></div>
      </div>

      <div class="spread"><h2>Başarımlar</h2><span class="muted tiny">${unlocked}/${p.achievements.length}</span></div>
      <div class="ach-grid">
        ${p.achievements.map(a => `<div class="ach ${a.unlocked ? '' : 'locked'}" title="${esc(a.desc)}">${a.emoji}<small>${esc(a.name)}</small></div>`).join('')}
      </div>

      <button class="btn secondary" id="logout" style="margin-top:8px;">Çıkış Yap</button>
      <p class="tiny muted center" style="margin-top:6px;">Arena · Oyna, öğren, yüksel</p>
    </div>
  `);
  inner.querySelector('#logout').onclick = async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch {}
    setToken(null); state.profile = null; renderAuth();
  };
  shell('profile', inner);
}

// ------------------------------------------------------------------- start
boot();
