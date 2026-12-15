// Twinlight Atelier — game logic.
// Two paintings side by side; click a difference on either one. Markers are
// mirrored onto both. Wrong guesses cost five seconds and break the streak.

import { SCENES, W, H } from './scenes.js';

const $ = (id) => document.getElementById(id);
const cvL = $('cv-left'), cvR = $('cv-right');
const ctxL = cvL.getContext('2d'), ctxR = cvR.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const PRAISE = ['Sharp eye!', 'There it is!', 'The twin blinks first.', 'Caught it!', 'Beautifully spotted.', 'One less lie.'];
const MISS = ['No — that part is honest.', 'Same on both, keep looking.', 'Not there. Compare slowly.', 'The paintings agree there.'];

const state = {
  scene: 0, found: new Set(), score: 0, sceneScore: 0, streak: 1,
  mistakes: 0, hintsLeft: 3, hintsUsed: 0, timeLeft: 0, playing: false,
  paused: false, over: false, hintId: null, hintUntil: 0,
  wrongMarks: [], particles: [], popId: null, popAt: 0,
  loupe: { side: 'right', x: W / 2, y: H / 2, visible: false },
  sound: true, startedAt: 0, elapsedBeforePause: 0,
};
let progress = {};
try { progress = JSON.parse(localStorage.getItem('twinlight-progress') || '{}'); } catch { progress = {}; }

// ---------------------------------------------------------------- audio
let audio = null;
function tone(freq, at, dur, type = 'sine', gain = 0.16) {
  if (!state.sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = audio.currentTime + at;
    const osc = audio.createOscillator(), g = audio.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g).connect(audio.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  } catch { /* sound is decoration */ }
}
const sfx = {
  find(streak) { const base = 523 * Math.pow(1.122, Math.min(streak, 6)); tone(base, 0, 0.22); tone(base * 1.5, 0.09, 0.3); },
  miss() { tone(165, 0, 0.24, 'triangle', 0.14); tone(124, 0.05, 0.28, 'triangle', 0.1); },
  hint() { tone(880, 0, 0.16, 'sine', 0.1); tone(1175, 0.12, 0.22, 'sine', 0.1); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.13, 0.5, 'triangle', 0.15)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.42, 'triangle', 0.13)); },
};

// ---------------------------------------------------------------- helpers
const scene = () => SCENES[state.scene];
const left = () => scene().diffs.length - state.found.size;
function fmt(sec) {
  sec = Math.max(0, Math.ceil(sec));
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}
function say(text, kind = '') {
  const el = $('message');
  el.textContent = text;
  el.className = kind;
}
function saveProgress() {
  try { localStorage.setItem('twinlight-progress', JSON.stringify(progress)); } catch { /* private mode */ }
}

// ---------------------------------------------------------------- HUD
function refreshHud() {
  $('hud-scene').textContent = `${state.scene + 1} / ${SCENES.length}`;
  $('hud-left').textContent = left();
  $('hud-time').textContent = fmt(state.timeLeft);
  $('hud-score').textContent = state.score;
  $('hud-streak').textContent = `×${state.streak}`;
  $('hint-count').textContent = `(${state.hintsLeft})`;
  $('btn-hint').disabled = !state.playing || state.hintsLeft <= 0 || left() === 0;
  $('hud-time').parentElement.classList.toggle('danger', state.playing && state.timeLeft <= 20);
  const pips = $('found-pips');
  pips.innerHTML = '';
  scene().diffs.forEach((d) => {
    const pip = document.createElement('span');
    pip.className = 'pip' + (state.found.has(d.id) ? ' found' : '');
    pips.appendChild(pip);
  });
  document.querySelectorAll('#level-nav button').forEach((b, i) => {
    b.className = i === state.scene ? 'current' : (progress[SCENES[i].id] ? 'done' : '');
  });
}
function buildNav() {
  const nav = $('level-nav');
  nav.innerHTML = '';
  SCENES.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = i + 1;
    b.title = s.title;
    b.addEventListener('click', () => startScene(i));
    nav.appendChild(b);
  });
}

// ---------------------------------------------------------------- flow
function startScene(i) {
  state.scene = i;
  state.found = new Set();
  state.sceneScore = 0;
  state.streak = 1;
  state.mistakes = 0;
  state.hintsLeft = 3;
  state.hintsUsed = 0;
  state.timeLeft = scene().time;
  state.playing = true;
  state.paused = false;
  state.over = false;
  state.hintId = null;
  state.wrongMarks = [];
  state.particles = [];
  $('overlay').hidden = true;
  $('menu').hidden = true;
  $('scene-title').textContent = `${i + 1}. ${scene().title}`;
  $('scene-sub').textContent = scene().sub;
  $('btn-pause').textContent = 'Pause';
  say(`Find ${scene().diffs.length} differences. Click either painting.`);
  refreshHud();
}
function starsFor() {
  const ratio = state.timeLeft / scene().time;
  if (state.mistakes === 0 && state.hintsUsed === 0 && ratio > 0.25) return 3;
  if (state.mistakes <= 3 && ratio > 0.08) return 2;
  return 1;
}
function endScene(won) {
  state.playing = false;
  state.over = true;
  const last = state.scene === SCENES.length - 1;
  if (won) {
    const bonus = Math.ceil(state.timeLeft) * 5;
    state.score += bonus;
    state.sceneScore += bonus;
    const stars = starsFor();
    const prev = progress[scene().id] || { stars: 0, best: 0 };
    progress[scene().id] = { stars: Math.max(prev.stars, stars), best: Math.max(prev.best, state.sceneScore) };
    saveProgress();
    burst(W / 2, H / 2, 90);
    sfx.win();
    $('card-kicker').textContent = last ? 'The atelier is honest again' : 'Scene complete';
    $('card-title').textContent = last ? 'Every painting, every lie — found' : 'Every lie found';
    $('card-stars').innerHTML = '★'.repeat(stars) + `<span class="dim">${'★'.repeat(3 - stars)}</span>`;
    $('card-body').textContent = last
      ? 'Six pairs of paintings, and not one difference survived you.'
      : `“${scene().title}” matches its twin again — on the record, at least.`;
    $('card-stats').innerHTML =
      `<div class="stat"><b>${state.sceneScore}</b><span>scene score</span></div>` +
      `<div class="stat"><b>${fmt(state.timeLeft)}</b><span>time to spare</span></div>` +
      `<div class="stat"><b>${state.mistakes}</b><span>wrong guesses</span></div>` +
      `<div class="stat"><b>${state.score}</b><span>total score</span></div>`;
    $('btn-next').textContent = last ? 'Play again from scene 1' : 'Next scene';
    say(`Scene complete — ${left()} differences remain.`, 'good');
  } else {
    sfx.lose();
    $('card-kicker').textContent = 'Time ran out';
    $('card-title').textContent = `${left()} difference${left() === 1 ? '' : 's'} still hiding`;
    $('card-stars').innerHTML = '<span class="dim">★★★</span>';
    $('card-body').textContent = 'The twin keeps its secrets a little longer. Look again — slower, corner by corner.';
    $('card-stats').innerHTML =
      `<div class="stat"><b>${state.found.size} / ${scene().diffs.length}</b><span>found</span></div>` +
      `<div class="stat"><b>${state.mistakes}</b><span>wrong guesses</span></div>` +
      `<div class="stat"><b>${state.score}</b><span>total score</span></div>`;
    $('btn-next').textContent = 'Try this scene again';
    say('Time is up.', 'bad');
  }
  $('overlay').hidden = false;
  refreshHud();
}
function burst(x, y, n) {
  const cols = ['#e4572e', '#f2b33d', '#1b8a7a', '#e58aa5', '#8a6fc9'];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 260;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90,
      life: 1, decay: 0.55 + Math.random() * 0.6, r: 3 + Math.random() * 5,
      col: cols[i % cols.length],
    });
  }
}

// ---------------------------------------------------------------- guessing
function hitDiff(x, y) {
  for (const d of scene().diffs) {
    if (state.found.has(d.id)) continue;
    const spots = [{ x: d.x, y: d.y, r: d.r }, ...(d.alt || [])];
    for (const s of spots) {
      const dx = x - s.x, dy = y - s.y;
      if (dx * dx + dy * dy <= (s.r + 8) * (s.r + 8)) return d;
    }
  }
  return null;
}
function guess(x, y, frameEl) {
  if (!state.playing || state.paused || state.over) return;
  const d = hitDiff(x, y);
  if (d) {
    state.found.add(d.id);
    const gained = 100 * state.streak;
    state.score += gained;
    state.sceneScore += gained;
    state.popId = d.id;
    state.popAt = performance.now();
    if (state.hintId === d.id) state.hintId = null;
    burst(d.x, d.y, 26);
    sfx.find(state.streak);
    state.streak = Math.min(5, state.streak + 1);
    say(left() === 0 ? 'That was the last one!' : `${PRAISE[Math.floor(Math.random() * PRAISE.length)]} +${gained} — ${left()} to go.`, 'good');
    refreshHud();
    if (left() === 0) setTimeout(() => endScene(true), 650);
  } else {
    state.mistakes++;
    state.streak = 1;
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.score = Math.max(0, state.score - 25);
    state.wrongMarks.push({ x, y, at: performance.now() });
    sfx.miss();
    say(`${MISS[Math.floor(Math.random() * MISS.length)]} (−5s)`, 'bad');
    if (frameEl) {
      frameEl.classList.remove('shake');
      void frameEl.offsetWidth;
      frameEl.classList.add('shake');
    }
    refreshHud();
    if (state.timeLeft <= 0) endScene(false);
  }
}
function canvasPoint(cv, ev) {
  const r = cv.getBoundingClientRect();
  return { x: ((ev.clientX - r.left) / r.width) * W, y: ((ev.clientY - r.top) / r.height) * H };
}
for (const cv of [cvL, cvR]) {
  cv.addEventListener('pointerdown', (ev) => {
    const p = canvasPoint(cv, ev);
    state.loupe.visible = false;
    guess(p.x, p.y, cv.parentElement);
  });
}
function useHint() {
  if (!state.playing || state.paused || state.hintsLeft <= 0) return;
  const unfound = scene().diffs.filter((d) => !state.found.has(d.id));
  if (!unfound.length) return;
  const d = unfound[Math.floor(Math.random() * unfound.length)];
  state.hintsLeft--;
  state.hintsUsed++;
  state.score = Math.max(0, state.score - 50);
  state.hintId = d.id;
  state.hintUntil = performance.now() + 2800;
  sfx.hint();
  say('The gold ring is circling one difference… (−50)');
  refreshHud();
}

// ---------------------------------------------------------------- menu
function buildMenu() {
  const grid = $('menu-grid');
  grid.innerHTML = '';
  SCENES.forEach((s, i) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'menu-card';
    const thumb = document.createElement('canvas');
    thumb.width = 400; thumb.height = 300;
    const tc = thumb.getContext('2d');
    tc.scale(0.5, 0.5);
    s.draw(tc, new Set(s.diffs.map((d) => d.id)), 1.2);
    const body = document.createElement('span');
    body.className = 'mc-body';
    const stars = progress[s.id] ? progress[s.id].stars : 0;
    body.innerHTML =
      `<span class="mc-title"><span>${i + 1}. ${s.title}</span>` +
      `<span class="mc-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</span></span>` +
      `<span class="mc-meta">${s.diffs.length} differences · ${fmt(s.time)} on the clock</span>`;
    card.append(thumb, body);
    card.addEventListener('click', () => startScene(i));
    grid.appendChild(card);
  });
}
function showMenu() {
  state.playing = false;
  buildMenu();
  $('overlay').hidden = true;
  $('menu').hidden = false;
  say('Pick a pair of paintings.');
}

// ---------------------------------------------------------------- controls
$('btn-hint').addEventListener('click', useHint);
$('btn-restart').addEventListener('click', () => startScene(state.scene));
$('btn-pause').addEventListener('click', togglePause);
$('btn-sound').addEventListener('click', (ev) => {
  state.sound = !state.sound;
  ev.currentTarget.textContent = state.sound ? 'Sound on' : 'Sound off';
  ev.currentTarget.setAttribute('aria-pressed', String(state.sound));
});
$('btn-next').addEventListener('click', () => {
  if (!state.over) return;
  const won = left() === 0;
  startScene(won ? (state.scene + 1) % SCENES.length : state.scene);
});
$('btn-replay').addEventListener('click', () => startScene(state.scene));
$('btn-menu').addEventListener('click', showMenu);
function togglePause() {
  if (!state.playing || state.over) return;
  state.paused = !state.paused;
  $('btn-pause').textContent = state.paused ? 'Resume' : 'Pause';
  say(state.paused ? 'Paused. The paintings wait.' : 'Back to it — spot the difference.');
}
const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], a: [-1, 0], d: [1, 0], w: [0, -1], s: [0, 1] };
window.addEventListener('keydown', (ev) => {
  const k = ev.key;
  if (KEYS[k] || KEYS[k.toLowerCase()]) {
    const [dx, dy] = KEYS[k] || KEYS[k.toLowerCase()];
    state.loupe.visible = true;
    const step = ev.shiftKey ? 42 : 16;
    state.loupe.x = Math.min(W - 6, Math.max(6, state.loupe.x + dx * step));
    state.loupe.y = Math.min(H - 6, Math.max(6, state.loupe.y + dy * step));
    ev.preventDefault();
  } else if (k === 'Enter' || k === ' ') {
    if (state.loupe.visible) { guess(state.loupe.x, state.loupe.y, null); ev.preventDefault(); }
  } else if (k === 'Tab') {
    state.loupe.side = state.loupe.side === 'left' ? 'right' : 'left';
    state.loupe.visible = true;
    ev.preventDefault();
  } else if (k.toLowerCase() === 'h') useHint();
  else if (k.toLowerCase() === 'p') togglePause();
  else if (k.toLowerCase() === 'r') startScene(state.scene);
  else if (k.toLowerCase() === 'm') showMenu();
});

// ---------------------------------------------------------------- drawing
function drawMarkers(c, now) {
  for (const d of scene().diffs) {
    if (!state.found.has(d.id)) continue;
    const pop = state.popId === d.id ? Math.min(1, (now - state.popAt) / 320) : 1;
    const r = Math.max(26, d.r * 0.72) * (0.6 + 0.4 * pop) + Math.sin(now / 480 + d.x) * 1.6;
    c.strokeStyle = '#1b8a7a'; c.lineWidth = 6;
    c.beginPath(); c.arc(d.x, d.y, r, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(255,250,240,0.95)'; c.lineWidth = 2.4;
    c.beginPath(); c.arc(d.x, d.y, r + 5, 0, 7); c.stroke();
    c.strokeStyle = '#1b8a7a'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(d.x + r * 0.62, d.y - r * 0.78);
    c.lineTo(d.x + r * 0.86, d.y - r * 0.52);
    c.lineTo(d.x + r * 1.22, d.y - r * 1.02);
    c.stroke();
  }
  if (state.hintId && now < state.hintUntil) {
    const d = scene().diffs.find((x) => x.id === state.hintId);
    if (d) {
      const r = Math.max(40, d.r) + Math.sin(now / 130) * 7;
      c.strokeStyle = '#f2b33d'; c.lineWidth = 6; c.setLineDash([14, 10]);
      c.beginPath(); c.arc(d.x, d.y, r, 0, 7); c.stroke();
      c.setLineDash([]);
    }
  }
  state.wrongMarks = state.wrongMarks.filter((m) => now - m.at < 750);
  for (const m of state.wrongMarks) {
    const a = 1 - (now - m.at) / 750;
    c.strokeStyle = `rgba(228,87,46,${a})`; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(m.x - 15, m.y - 15); c.lineTo(m.x + 15, m.y + 15);
    c.moveTo(m.x + 15, m.y - 15); c.lineTo(m.x - 15, m.y + 15);
    c.stroke();
  }
}
function drawLoupe(c, side) {
  if (!state.loupe.visible || state.loupe.side !== side) return;
  const { x, y } = state.loupe;
  c.strokeStyle = 'rgba(38,32,58,0.9)'; c.lineWidth = 3.4;
  c.beginPath(); c.arc(x, y, 30, 0, 7); c.stroke();
  c.strokeStyle = '#f2b33d'; c.lineWidth = 2;
  c.beginPath(); c.arc(x, y, 34, 0, 7); c.stroke();
  c.strokeStyle = 'rgba(38,32,58,0.9)'; c.lineWidth = 3;
  c.beginPath();
  c.moveTo(x - 42, y); c.lineTo(x - 16, y); c.moveTo(x + 16, y); c.lineTo(x + 42, y);
  c.moveTo(x, y - 42); c.lineTo(x, y - 16); c.moveTo(x, y + 16); c.lineTo(x, y + 42);
  c.stroke();
  c.fillStyle = '#e4572e';
  c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill();
}
function drawParticles(c, dt) {
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 330 * dt; p.life -= p.decay * dt;
    c.globalAlpha = Math.max(0, p.life);
    c.fillStyle = p.col;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}
let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const t = SHOT ? 1.2 : now / 1000;
  if (state.playing && !state.paused && !state.over && !SHOT) {
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) { state.timeLeft = 0; endScene(false); }
    $('hud-time').textContent = fmt(state.timeLeft);
    $('hud-time').parentElement.classList.toggle('danger', state.timeLeft <= 20);
  }
  const s = scene();
  s.draw(ctxL, new Set(), t);
  s.draw(ctxR, new Set(s.diffs.map((d) => d.id)), t);
  drawMarkers(ctxL, now);
  drawMarkers(ctxR, now);
  drawLoupe(ctxL, 'left');
  drawLoupe(ctxR, 'right');
  if (state.paused) {
    for (const c of [ctxL, ctxR]) {
      c.fillStyle = 'rgba(38,32,58,0.55)'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#fffaf0'; c.font = 'bold 54px Georgia, serif'; c.textAlign = 'center';
      c.fillText('Paused', W / 2, H / 2);
    }
  }
  drawParticles(ctxR, dt);
  drawParticles(ctxL, 0);
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- boot / shots
buildNav();
if (SHOT === 'cover') {
  startScene(0);
  scene().diffs.slice(0, 3).forEach((d) => state.found.add(d.id));
  state.score = 600; state.streak = 4; state.timeLeft = 107;
  say('Sharp eye! +300 — 4 differences still hiding.', 'good');
  refreshHud();
} else if (SHOT === 'camp') {
  startScene(2);
  scene().diffs.slice(0, 3).forEach((d) => state.found.add(d.id));
  state.hintId = scene().diffs[5].id;
  state.hintUntil = performance.now() + 60000;
  state.score = 1450; state.streak = 3; state.timeLeft = 94; state.hintsLeft = 2;
  say('The gold ring is circling one difference…');
  refreshHud();
} else if (SHOT === 'market') {
  startScene(5);
  scene().diffs.slice(0, 5).forEach((d) => state.found.add(d.id));
  state.score = 3200; state.streak = 5; state.timeLeft = 128;
  say('Beautifully spotted. +500 — 6 to go in the finale.', 'good');
  refreshHud();
} else if (SHOT === 'menu') {
  startScene(0);
  progress = { harbor: { stars: 3 }, kitchen: { stars: 2 }, camp: { stars: 3 }, roof: { stars: 1 } };
  showMenu();
} else {
  startScene(0);
  showMenu();
}
requestAnimationFrame(frame);
window.__shotReady = true;
// A tiny handle for automated play checks; harmless in normal play.
window.__twinlight = { state, guess, startScene, SCENES };
