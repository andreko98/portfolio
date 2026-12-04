/*
 * Bug Breaker — original breakout-style game (vanilla JS ES module + Canvas 2D).
 * No dependencies, no external requests, no globals leaked. Language: ?lang=pt|en (default pt).
 */

// ----------------------------- Constants -----------------------------

const FIELD_WIDTH = 800;
const FIELD_HEIGHT = 500;

const STATE = Object.freeze({
  START: 'start',
  PLAYING: 'playing',
  PAUSED: 'paused',
  GAME_OVER: 'game-over',
  VICTORY: 'victory',
});

const LANG_PT = 'pt';
const LANG_EN = 'en';
const DEFAULT_LANG = LANG_PT;

const HIGHSCORE_KEY = 'bug-breaker:highscore';

const LIVES_START = 3;
const TOTAL_LEVELS = 3;

const PADDLE_WIDTH = 110;
const PADDLE_HEIGHT = 14;
const PADDLE_BOTTOM_MARGIN = 30;
const PADDLE_SPEED = 520; // px/s when using keyboard
const PADDLE_EDGE_PADDING = 4;

const BALL_RADIUS = 7;
const BASE_BALL_SPEED = 320; // px/s
const LEVEL_SPEED_STEP = 0.14;
const MAX_BALL_SPEED = 560;
const MAX_BOUNCE_ANGLE = Math.PI / 3; // 60 degrees off paddle edge
const SERVE_ANGLE = Math.PI / 7;
const SERVE_DELAY = 0.6; // seconds between serves
const MIN_VERTICAL_RATIO = 0.2; // avoid horizontal stalls
const MAX_DT = 0.05; // clamp delta time (seconds)

const BRICK_BASE_ROWS = 4;
const BRICK_MAX_ROWS = 8;
const BRICK_COLS = 10;
const BRICK_GAP = 6;
const BRICK_MARGIN_X = 16;
const BRICK_TOP = 64;
const BRICK_HEIGHT = 22;
const BRICK_RADIUS = 4;
const BRICK_SCORE = 10;
const LEVEL_CLEAR_BONUS = 100;

const PARTICLE_COUNT = 8;
const PARTICLE_LIFETIME = 0.45; // seconds
const PARTICLE_SPEED = 140;
const PARTICLE_SIZE = 3;
const SHAKE_DURATION = 0.18; // seconds
const SHAKE_MAGNITUDE = 4;

const COLORS = Object.freeze({
  background: '#0b1020',
  fieldBorder: '#2a3350',
  fieldGrid: '#121a30',
  paddle: '#9b8cff',
  paddleEdge: '#d7d0ff',
  ball: '#ffffff',
  ballGlow: 'rgba(255, 255, 255, 0.28)',
  hud: '#e8ecff',
  hudMuted: '#9aa4c7',
  brickText: '#ffffff',
  particleFallback: '#ffffff',
});

const LEFT_KEYS = Object.freeze(['ArrowLeft', 'KeyA']);
const RIGHT_KEYS = Object.freeze(['ArrowRight', 'KeyD']);
const START_KEYS = Object.freeze(['Space', 'Enter', 'NumpadEnter']);
const PAUSE_KEYS = Object.freeze(['KeyP']);

// Original "bug" theme for bricks. Labels are short code smells; colors chosen for AA contrast.
const BRICK_KINDS = Object.freeze([
  Object.freeze({ label: 'NaN', color: '#b91c1c', text: COLORS.brickText }),
  Object.freeze({ label: 'null', color: '#c2410c', text: COLORS.brickText }),
  Object.freeze({ label: 'undef', color: '#a16207', text: COLORS.brickText }),
  Object.freeze({ label: '404', color: '#15803d', text: COLORS.brickText }),
  Object.freeze({ label: '!', color: '#0e7490', text: COLORS.brickText }),
  Object.freeze({ label: '{}', color: '#1d4ed8', text: COLORS.brickText }),
  Object.freeze({ label: 'SQLi', color: '#6d28d9', text: COLORS.brickText }),
  Object.freeze({ label: 'XSS', color: '#be185d', text: COLORS.brickText }),
  Object.freeze({ label: 'NPE', color: '#9f1239', text: COLORS.brickText }),
  Object.freeze({ label: 'TODO', color: '#0f766e', text: COLORS.brickText }),
  Object.freeze({ label: 'OOM', color: '#4338ca', text: COLORS.brickText }),
  Object.freeze({ label: 'RACE', color: '#92400e', text: COLORS.brickText }),
  Object.freeze({ label: 'CSS', color: '#991b1b', text: COLORS.brickText }),
  Object.freeze({ label: 'OFF-BY-1', color: '#075985', text: COLORS.brickText }),
  Object.freeze({ label: 'INF', color: '#5b21b6', text: COLORS.brickText }),
  Object.freeze({ label: 'ERR', color: '#9a3412', text: COLORS.brickText }),
]);

// ----------------------------- i18n -----------------------------

const TRANSLATIONS = Object.freeze({
  pt: Object.freeze({
    title: 'Bug Breaker',
    subtitle: 'Quebra-blocos original: quebre os bugs de código com sua raquete de debug.',
    goal: 'Objetivo: quebre todos os blocos-bug. Cada fase acelera a bola; você tem 3 vidas.',
    keyControls: 'Teclado: setas ou A/D movem; Espaço ou Enter inicia/pausa; P pausa.',
    mouseControls: 'Mouse: mova o ponteiro para posicionar a raquete.',
    touchControls: 'Toque: arraste o dedo para mover a raquete.',
    start: 'Começar',
    resume: 'Retomar',
    restart: 'Recomeçar',
    score: 'Pontos',
    level: 'Fase',
    lives: 'Vidas',
    highScore: 'Recorde',
    paused: 'Pausado',
    pausedMessage: 'O jogo está pausado. Pressione Espaço/Enter, P ou o botão para retomar.',
    gameOver: 'Fim de jogo',
    gameOverMessage: 'A bola escapou. Pressione Espaço/Enter ou o botão para recomeçar.',
    victory: 'Sem bugs!',
    victoryMessage: 'Você limpou todas as fases. Build verde! Pressione Espaço/Enter ou o botão.',
    canvasLabel: 'Campo de jogo Bug Breaker',
    statusStart: 'Tela inicial. Pressione Começar ou Espaço.',
    statusPlaying: 'Jogando.',
    statusPaused: 'Pausado.',
    statusResumed: 'Retomado.',
    statusGameOver: 'Fim de jogo.',
    statusVictory: 'Vitória.',
    noscript: 'Bug Breaker precisa de JavaScript. Ative o JavaScript no navegador.',
  }),
  en: Object.freeze({
    title: 'Bug Breaker',
    subtitle: 'Original breakout: smash code bugs with your debug paddle.',
    goal: 'Goal: break every bug block. Each level speeds up the ball; you have 3 lives.',
    keyControls: 'Keyboard: arrows or A/D move; Space or Enter starts/pauses; P pauses.',
    mouseControls: 'Mouse: move the pointer to position the paddle.',
    touchControls: 'Touch: drag a finger to move the paddle.',
    start: 'Start',
    resume: 'Resume',
    restart: 'Restart',
    score: 'Score',
    level: 'Level',
    lives: 'Lives',
    highScore: 'Best',
    paused: 'Paused',
    pausedMessage: 'The game is paused. Press Space/Enter, P, or the button to resume.',
    gameOver: 'Game over',
    gameOverMessage: 'The ball slipped away. Press Space/Enter or the button to restart.',
    victory: 'No bugs left!',
    victoryMessage: 'You cleared every level. Green build! Press Space/Enter or the button.',
    canvasLabel: 'Bug Breaker game field',
    statusStart: 'Start screen. Press Start or Space.',
    statusPlaying: 'Playing.',
    statusPaused: 'Paused.',
    statusResumed: 'Resumed.',
    statusGameOver: 'Game over.',
    statusVictory: 'Victory.',
    noscript: 'Bug Breaker needs JavaScript. Please enable JavaScript in your browser.',
  }),
});

function detectLang() {
  const params = new URLSearchParams(window.location.search);
  const value = (params.get('lang') ?? '').toLowerCase();
  if (value === LANG_EN) return LANG_EN;
  if (value === LANG_PT) return LANG_PT;
  return DEFAULT_LANG;
}

const lang = detectLang();

function t(key) {
  return TRANSLATIONS[lang][key] ?? TRANSLATIONS[DEFAULT_LANG][key] ?? key;
}

// ----------------------------- Persistence -----------------------------

function loadHighScore() {
  try {
    const raw = window.localStorage.getItem(HIGHSCORE_KEY);
    const value = Number.parseInt(raw ?? '0', 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0; // storage blocked (e.g. third-party iframe)
  }
}

function saveHighScore(value) {
  try {
    window.localStorage.setItem(HIGHSCORE_KEY, String(value));
  } catch {
    // storage blocked; game still works without persistence
  }
}

// ----------------------------- DOM refs -----------------------------

const canvas = document.getElementById('game');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayMessage = document.getElementById('overlayMessage');
const instructions = document.getElementById('instructions');
const scoreSummary = document.getElementById('scoreSummary');
const startButton = document.getElementById('startBtn');
const statusEl = document.getElementById('status');

if (!canvas) throw new Error('Missing #game canvas');
const ctx = canvas.getContext('2d');
if (!ctx) throw new Error('Canvas 2D context unavailable');

// ----------------------------- State -----------------------------

let state = STATE.START;
let score = 0;
let highScore = 0;
let lives = LIVES_START;
let level = 1;

const paddle = {
  x: (FIELD_WIDTH - PADDLE_WIDTH) / 2,
  y: FIELD_HEIGHT - PADDLE_BOTTOM_MARGIN,
  width: PADDLE_WIDTH,
  height: PADDLE_HEIGHT,
};

const ball = { x: FIELD_WIDTH / 2, y: paddle.y - BALL_RADIUS, radius: BALL_RADIUS, vx: 0, vy: 0 };

let bricks = [];
let particles = [];
let ballAttached = true;
let serveTimer = SERVE_DELAY;
let shakeTime = 0;
let lastTimestamp = 0;

const keysDown = new Set();
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const view = {
  cssW: FIELD_WIDTH,
  cssH: FIELD_HEIGHT,
  dpr: 1,
  scale: 1,
  offsetX: 0,
  offsetY: 0,
};

// ----------------------------- Small helpers -----------------------------

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function currentBallSpeed() {
  return Math.min(MAX_BALL_SPEED, BASE_BALL_SPEED * (1 + (level - 1) * LEVEL_SPEED_STEP));
}

function announce(message) {
  if (statusEl) statusEl.textContent = message;
}

// ----------------------------- Layout & levels -----------------------------

function layoutBricks(levelNumber) {
  const rows = Math.min(BRICK_MAX_ROWS, BRICK_BASE_ROWS + (levelNumber - 1));
  const totalGap = BRICK_GAP * (BRICK_COLS - 1);
  const brickWidth = (FIELD_WIDTH - 2 * BRICK_MARGIN_X - totalGap) / BRICK_COLS;
  const list = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < BRICK_COLS; col += 1) {
      const kind = BRICK_KINDS[(row + col + levelNumber) % BRICK_KINDS.length];
      list.push({
        x: BRICK_MARGIN_X + col * (brickWidth + BRICK_GAP),
        y: BRICK_TOP + row * (BRICK_HEIGHT + BRICK_GAP),
        w: brickWidth,
        h: BRICK_HEIGHT,
        alive: true,
        kind,
      });
    }
  }
  return list;
}

function centerPaddle() {
  paddle.x = (FIELD_WIDTH - paddle.width) / 2;
}

function resetBall() {
  ballAttached = true;
  serveTimer = SERVE_DELAY;
  ball.x = paddle.x + paddle.width / 2;
  ball.y = paddle.y - ball.radius - 1;
  ball.vx = 0;
  ball.vy = 0;
}

function startLevel() {
  bricks = layoutBricks(level);
  centerPaddle();
  resetBall();
}

function startGame() {
  score = 0;
  lives = LIVES_START;
  level = 1;
  particles = [];
  shakeTime = 0;
  keysDown.clear();
  startLevel();
  setState(STATE.PLAYING);
  announce(t('statusPlaying'));
}

function updateHighScore() {
  if (score > highScore) {
    highScore = score;
    saveHighScore(highScore);
  }
}

// ----------------------------- State machine -----------------------------

function setState(next) {
  state = next;
  updateOverlay();
  const button = document.getElementById('startBtn');
  if (state !== STATE.PLAYING && button) button.focus();
}

function togglePause() {
  if (state === STATE.PLAYING) {
    keysDown.clear();
    setState(STATE.PAUSED);
    announce(t('statusPaused'));
  } else if (state === STATE.PAUSED) {
    setState(STATE.PLAYING);
    announce(t('statusResumed'));
  }
}

function primaryAction() {
  if (state === STATE.START || state === STATE.GAME_OVER || state === STATE.VICTORY) {
    startGame();
  } else if (state === STATE.PLAYING || state === STATE.PAUSED) {
    togglePause();
  }
}

// ----------------------------- Physics -----------------------------

function renormalizeBall() {
  const speed = currentBallSpeed();
  let mag = Math.hypot(ball.vx, ball.vy);
  if (mag === 0) {
    ball.vx = 0;
    ball.vy = -speed;
    mag = speed;
  }
  ball.vx = (ball.vx / mag) * speed;
  ball.vy = (ball.vy / mag) * speed;

  const minVy = speed * MIN_VERTICAL_RATIO;
  if (Math.abs(ball.vy) < minVy) {
    const vySign = ball.vy < 0 ? -1 : 1;
    ball.vy = vySign * minVy;
    const remaining = Math.max(0, speed * speed - ball.vy * ball.vy);
    const vxSign = ball.vx < 0 ? -1 : 1;
    ball.vx = vxSign * Math.sqrt(remaining);
  }
}

function launchBall() {
  const speed = currentBallSpeed();
  const dir = Math.random() < 0.5 ? -1 : 1;
  ball.vx = speed * Math.sin(SERVE_ANGLE) * dir;
  ball.vy = -speed * Math.cos(SERVE_ANGLE);
  ballAttached = false;
  renormalizeBall();
}

function serveBall(dt) {
  ball.x = paddle.x + paddle.width / 2;
  ball.y = paddle.y - ball.radius - 1;
  serveTimer -= dt;
  if (serveTimer <= 0) launchBall();
}

function updatePaddle(dt) {
  let dir = 0;
  if (LEFT_KEYS.some((k) => keysDown.has(k))) dir -= 1;
  if (RIGHT_KEYS.some((k) => keysDown.has(k))) dir += 1;
  if (dir !== 0) {
    paddle.x += dir * PADDLE_SPEED * dt;
    paddle.x = clamp(
      paddle.x,
      PADDLE_EDGE_PADDING,
      FIELD_WIDTH - paddle.width - PADDLE_EDGE_PADDING,
    );
  }
}

function handleWalls() {
  if (ball.x - ball.radius < 0) {
    ball.x = ball.radius;
    ball.vx = Math.abs(ball.vx);
  } else if (ball.x + ball.radius > FIELD_WIDTH) {
    ball.x = FIELD_WIDTH - ball.radius;
    ball.vx = -Math.abs(ball.vx);
  }
  if (ball.y - ball.radius < 0) {
    ball.y = ball.radius;
    ball.vy = Math.abs(ball.vy);
  }
}

function handlePaddle() {
  const overlapX =
    ball.x + ball.radius > paddle.x && ball.x - ball.radius < paddle.x + paddle.width;
  const overlapY =
    ball.y + ball.radius > paddle.y && ball.y - ball.radius < paddle.y + paddle.height;
  if (overlapX && overlapY && ball.vy > 0) {
    const paddleCenter = paddle.x + paddle.width / 2;
    const relative = clamp((ball.x - paddleCenter) / (paddle.width / 2), -1, 1);
    const angle = relative * MAX_BOUNCE_ANGLE;
    const speed = currentBallSpeed();
    ball.vx = speed * Math.sin(angle);
    ball.vy = -speed * Math.cos(angle);
    ball.y = paddle.y - ball.radius;
    spawnParticles(ball.x, ball.y, COLORS.paddle, 4);
  }
}

function rectCircleCollide(rect, cx, cy, r) {
  const closestX = clamp(cx, rect.x, rect.x + rect.w);
  const closestY = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= r * r;
}

/** Returns true when the ball hit this brick. */
function handleBrick(brick) {
  if (!brick.alive) return false;
  if (!rectCircleCollide(brick, ball.x, ball.y, ball.radius)) return false;

  const overlapX = Math.min(
    ball.x + ball.radius - brick.x,
    brick.x + brick.w - (ball.x - ball.radius),
  );
  const overlapY = Math.min(
    ball.y + ball.radius - brick.y,
    brick.y + brick.h - (ball.y - ball.radius),
  );
  if (overlapX < overlapY) ball.vx *= -1;
  else ball.vy *= -1;

  brick.alive = false;
  score += BRICK_SCORE;
  spawnParticles(brick.x + brick.w / 2, brick.y + brick.h / 2, brick.kind.color, PARTICLE_COUNT);
  triggerShake();
  return true;
}

function updateBall(dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  handleWalls();
  handlePaddle();
  // One brick per step: hitting two neighbours would flip the velocity twice and tunnel through.
  for (const brick of bricks) if (handleBrick(brick)) break;
  renormalizeBall();

  if (ball.y - ball.radius > FIELD_HEIGHT) loseLife();
}

function loseLife() {
  lives -= 1;
  spawnParticles(ball.x, FIELD_HEIGHT - BALL_RADIUS, COLORS.hud, PARTICLE_COUNT);
  triggerShake();
  if (lives <= 0) {
    updateHighScore();
    setState(STATE.GAME_OVER);
    announce(t('statusGameOver'));
    return;
  }
  resetBall();
}

function clearLevel() {
  score += LEVEL_CLEAR_BONUS;
  if (level >= TOTAL_LEVELS) {
    updateHighScore();
    setState(STATE.VICTORY);
    announce(t('statusVictory'));
    return;
  }
  level += 1;
  startLevel();
}

function checkLevelCleared() {
  if (state !== STATE.PLAYING) return;
  if (bricks.every((b) => !b.alive)) clearLevel();
}

// ----------------------------- Particles & shake -----------------------------

function spawnParticles(x, y, color, count) {
  if (reducedMotion.matches) return;
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const speed = PARTICLE_SPEED * (0.5 + Math.random() * 0.5);
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: PARTICLE_LIFETIME,
      maxLife: PARTICLE_LIFETIME,
      size: PARTICLE_SIZE,
      color: color ?? COLORS.particleFallback,
    });
  }
}

function triggerShake() {
  if (reducedMotion.matches) return;
  shakeTime = SHAKE_DURATION;
}

function updateParticles(dt) {
  for (const p of particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  particles = particles.filter((p) => p.life > 0);
}

// ----------------------------- Update -----------------------------

function update(dt) {
  updatePaddle(dt);
  if (ballAttached) serveBall(dt);
  else updateBall(dt);
  updateParticles(dt);
  if (shakeTime > 0) shakeTime -= dt;
  checkLevelCleared();
}

// ----------------------------- Rendering -----------------------------

function roundedRect(context, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + w, y, x + w, y + h, radius);
  context.arcTo(x + w, y + h, x, y + h, radius);
  context.arcTo(x, y + h, x, y, radius);
  context.arcTo(x, y, x + w, y, radius);
  context.closePath();
}

function drawField(context) {
  context.fillStyle = COLORS.background;
  context.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

  context.strokeStyle = COLORS.fieldGrid;
  context.lineWidth = 1;
  const gridStep = 40;
  for (let x = gridStep; x < FIELD_WIDTH; x += gridStep) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x, FIELD_HEIGHT);
    context.stroke();
  }
  for (let y = gridStep; y < FIELD_HEIGHT; y += gridStep) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(FIELD_WIDTH, y);
    context.stroke();
  }

  context.strokeStyle = COLORS.fieldBorder;
  context.lineWidth = 2;
  context.strokeRect(1, 1, FIELD_WIDTH - 2, FIELD_HEIGHT - 2);
}

function drawBricks(context) {
  context.font = 'bold 11px system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  for (const brick of bricks) {
    if (!brick.alive) continue;
    roundedRect(context, brick.x, brick.y, brick.w, brick.h, BRICK_RADIUS);
    context.fillStyle = brick.kind.color;
    context.fill();
    context.fillStyle = brick.kind.text;
    context.fillText(
      brick.kind.label,
      brick.x + brick.w / 2,
      brick.y + brick.h / 2 + 0.5,
      brick.w - 6,
    );
  }
}

function drawPaddle(context) {
  roundedRect(context, paddle.x, paddle.y, paddle.width, paddle.height, paddle.height / 2);
  context.fillStyle = COLORS.paddle;
  context.fill();
  context.strokeStyle = COLORS.paddleEdge;
  context.lineWidth = 2;
  context.stroke();
}

function drawBall(context) {
  context.beginPath();
  context.arc(ball.x, ball.y, ball.radius + 3, 0, Math.PI * 2);
  context.fillStyle = COLORS.ballGlow;
  context.fill();

  context.beginPath();
  context.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
  context.fillStyle = COLORS.ball;
  context.fill();
}

function drawParticles(context) {
  for (const p of particles) {
    context.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    context.fillStyle = p.color;
    context.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  context.globalAlpha = 1;
}

function drawLifeIcon(context, x, y) {
  context.beginPath();
  context.arc(x, y, BALL_RADIUS - 2, 0, Math.PI * 2);
  context.fillStyle = COLORS.hud;
  context.fill();
}

function drawHud(context) {
  context.font = 'bold 16px system-ui, sans-serif';
  context.textBaseline = 'middle';
  context.fillStyle = COLORS.hud;

  context.textAlign = 'left';
  context.fillText(`${t('score')}: ${score}`, 16, 28);

  context.textAlign = 'center';
  context.fillText(`${t('level')}: ${level}/${TOTAL_LEVELS}`, FIELD_WIDTH / 2, 28);

  context.textAlign = 'right';
  context.fillText(`${t('highScore')}: ${highScore}`, FIELD_WIDTH - 16, 28);

  context.font = '12px system-ui, sans-serif';
  context.fillStyle = COLORS.hudMuted;
  context.textAlign = 'left';
  context.fillText(t('lives'), 16, 48);
  for (let i = 0; i < lives; i += 1) drawLifeIcon(context, 56 + i * 16, 48);
}

function render() {
  const context = ctx;
  context.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  context.clearRect(0, 0, view.cssW, view.cssH);
  context.fillStyle = COLORS.background;
  context.fillRect(0, 0, view.cssW, view.cssH);

  let shakeX = 0;
  let shakeY = 0;
  if (!reducedMotion.matches && shakeTime > 0 && SHAKE_DURATION > 0) {
    const intensity = (shakeTime / SHAKE_DURATION) * SHAKE_MAGNITUDE;
    shakeX = (Math.random() * 2 - 1) * intensity;
    shakeY = (Math.random() * 2 - 1) * intensity;
  }

  context.translate(view.offsetX + shakeX * view.scale, view.offsetY + shakeY * view.scale);
  context.scale(view.scale, view.scale);

  drawField(context);
  drawBricks(context);
  drawPaddle(context);
  drawBall(context);
  drawParticles(context);
  drawHud(context);
}

// ----------------------------- Sizing -----------------------------

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth || FIELD_WIDTH;
  const cssH = canvas.clientHeight || FIELD_HEIGHT;

  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);

  view.cssW = cssW;
  view.cssH = cssH;
  view.dpr = dpr;
  view.scale = Math.min(cssW / FIELD_WIDTH, cssH / FIELD_HEIGHT);
  view.offsetX = (cssW - FIELD_WIDTH * view.scale) / 2;
  view.offsetY = (cssH - FIELD_HEIGHT * view.scale) / 2;
}

// ----------------------------- Input -----------------------------

function isLeftKey(code) {
  return LEFT_KEYS.includes(code);
}

function isRightKey(code) {
  return RIGHT_KEYS.includes(code);
}

function onKeyDown(event) {
  const code = event.code;

  if (isLeftKey(code) || isRightKey(code)) {
    keysDown.add(code);
    event.preventDefault();
  }

  if (START_KEYS.includes(code)) {
    // Let a focused button use its native activation; handle everywhere else ourselves.
    const onButton = event.target === startButton;
    if (!onButton) event.preventDefault();
    if (!onButton && !event.repeat) primaryAction();
  }

  if (PAUSE_KEYS.includes(code)) {
    event.preventDefault();
    if (!event.repeat) togglePause();
  }
}

function onKeyUp(event) {
  keysDown.delete(event.code);
}

function onWindowBlur() {
  keysDown.clear();
}

function pointerLogicalX(event) {
  const rect = canvas.getBoundingClientRect();
  const cssX = event.clientX - rect.left;
  return (cssX - view.offsetX) / view.scale;
}

function onPointerMove(event) {
  const logicalX = pointerLogicalX(event);
  paddle.x = clamp(
    logicalX - paddle.width / 2,
    PADDLE_EDGE_PADDING,
    FIELD_WIDTH - paddle.width - PADDLE_EDGE_PADDING,
  );
}

function onPointerDown(event) {
  try {
    canvas.setPointerCapture(event.pointerId);
  } catch {
    // pointer capture not available
  }
  onPointerMove(event);
}

function onPointerEnd(event) {
  try {
    canvas.releasePointerCapture(event.pointerId);
  } catch {
    // pointer capture not available
  }
}

function onVisibilityChange() {
  if (document.hidden && state === STATE.PLAYING) {
    keysDown.clear();
    setState(STATE.PAUSED);
    announce(t('statusPaused'));
  }
}

// ----------------------------- Overlay & i18n -----------------------------

function updateOverlay() {
  if (
    !overlay ||
    !overlayTitle ||
    !overlayMessage ||
    !instructions ||
    !scoreSummary ||
    !startButton
  ) {
    return;
  }

  if (state === STATE.PLAYING) {
    overlay.hidden = true;
    return;
  }

  overlay.hidden = false;
  instructions.hidden = state !== STATE.START;
  scoreSummary.hidden = state === STATE.START || state === STATE.PAUSED;

  if (state === STATE.START) {
    overlayTitle.textContent = t('title');
    overlayMessage.textContent = t('subtitle');
    startButton.textContent = t('start');
  } else if (state === STATE.PAUSED) {
    overlayTitle.textContent = t('paused');
    overlayMessage.textContent = t('pausedMessage');
    startButton.textContent = t('resume');
  } else if (state === STATE.GAME_OVER) {
    overlayTitle.textContent = t('gameOver');
    overlayMessage.textContent = t('gameOverMessage');
    startButton.textContent = t('restart');
  } else if (state === STATE.VICTORY) {
    overlayTitle.textContent = t('victory');
    overlayMessage.textContent = t('victoryMessage');
    startButton.textContent = t('restart');
  }

  if (!scoreSummary.hidden) {
    scoreSummary.textContent = `${t('score')}: ${score} · ${t('highScore')}: ${highScore}`;
  }
}

function applyLanguage() {
  document.documentElement.setAttribute('lang', lang);
  document.title = t('title');
  canvas.setAttribute('aria-label', t('canvasLabel'));

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (key) el.textContent = t(key);
  });

  updateOverlay();
}

// ----------------------------- Main loop -----------------------------

function frame(timestamp) {
  if (lastTimestamp === 0) lastTimestamp = timestamp;
  let dt = (timestamp - lastTimestamp) / 1000;
  lastTimestamp = timestamp;
  if (dt > MAX_DT) dt = MAX_DT;
  if (dt < 0) dt = 0;

  if (state === STATE.PLAYING && !document.hidden) update(dt);
  render();

  requestAnimationFrame(frame);
}

function setupEvents() {
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onWindowBlur);

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerEnd);
  canvas.addEventListener('pointercancel', onPointerEnd);

  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('resize', resize);

  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(() => resize());
    observer.observe(canvas);
  }

  if (startButton) startButton.addEventListener('click', primaryAction);
}

function init() {
  highScore = loadHighScore();
  startLevel();
  applyLanguage();
  setupEvents();
  resize();
  updateOverlay();
  if (startButton) startButton.focus();
  announce(t('statusStart'));
  requestAnimationFrame(frame);
}

init();
