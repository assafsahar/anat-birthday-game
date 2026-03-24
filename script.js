const goodIdeas = [
  "משחק על תקשורת בין אנשים בעולם של חלומות",
  "פאזל שבו פותרים קונפליקטים במקום לפוצץ דברים",
  "סימולטור ג'אם עם רעיונות שמתפתחים תוך כדי משחק",
  "משחק על מישהי שמחברת בין אנשים אבודים בעיר",
  "מערכת דיאלוגים שמופעלת לפי רגש ולא לפי כפתור",
  "משחק קואופ על קריאטיביות שנבנית משני שחקנים",
  "הרפתקה על רעיונות קטנים שהופכים לעולמות",
  "מיני גיים על הקשבה, הומור ותזמון מושלם",
];

const badIdeas = [
  "עוד קלון גנרי בלי טוויסט",
  "באטל פאס למשחק שאין בו בכלל נשמה",
  "זומבים, אבל בלי שום רעיון חדש",
  "משחק מובייל עם רק פרסומות וללא כיף",
  "קופי לפלאפי בירד בלי סיבה אמיתית",
  "עוד משחק חלל בלי אופי ובלי הומור",
  "רעיון שנשמע טוב רק כי יש בו NFT",
  "פרויקט ענק ליום אחד בלי סיכוי לסיים",
];

const scoreEl = document.getElementById("score");
const bestScoreEl = document.getElementById("best-score");
const levelEl = document.getElementById("level");
const timeEl = document.getElementById("time");
const livesEl = document.getElementById("lives");
const comboEl = document.getElementById("combo");
const messageBox = document.getElementById("message-box");
const progressFill = document.getElementById("progress-fill");
const statusPill = document.getElementById("status-pill");
const gameArea = document.getElementById("game-area");
const player = document.getElementById("player");
const noteTemplate = document.getElementById("note-template");
const startOverlay = document.getElementById("start-overlay");
const endOverlay = document.getElementById("end-overlay");
const startButton = document.getElementById("start-button");
const restartButton = document.getElementById("restart-button");
const endTitle = document.getElementById("end-title");
const endText = document.getElementById("end-text");
const finalScoreEl = document.getElementById("final-score");
const finalComboEl = document.getElementById("final-combo");
const fxLayer = document.getElementById("fx-layer");
const moveLeftButton = document.getElementById("move-left-button");
const moveRightButton = document.getElementById("move-right-button");
const anatPhoto = document.getElementById("anat-photo");
const anatFallback = document.getElementById("anat-fallback");
const playerPhoto = document.getElementById("player-photo");
const playerFallback = document.getElementById("player-fallback");
const fullscreenButton = document.getElementById("fullscreen-button");
const soundButton = document.getElementById("sound-button");
const gameShell = document.querySelector(".game-shell");
const BEST_SCORE_KEY = "anat-birthday-best-score";

const state = {
  score: 0,
  bestScore: 0,
  timeLeft: 45,
  lives: 3,
  combo: 1,
  bestCombo: 1,
  streak: 0,
  running: false,
  playerX: 0,
  moveLeft: false,
  moveRight: false,
  notes: [],
  spawnTimer: 0,
  spawnInterval: 0.74,
  countdownId: null,
  animationId: null,
  lastFrameTime: 0,
  soundOn: true,
};

let audioContext = null;

function loadBestScore() {
  try {
    const savedValue = window.localStorage.getItem(BEST_SCORE_KEY);
    const parsedValue = Number.parseInt(savedValue ?? "", 10);
    return Number.isFinite(parsedValue) && parsedValue > 0 ? parsedValue : 0;
  } catch {
    return 0;
  }
}

function persistBestScore() {
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, String(state.bestScore));
  } catch {
    // Ignore storage failures and keep the current session working.
  }
}

function ensureAudioContext() {
  if (!state.soundOn) {
    return null;
  }

  const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextCtor) {
    return null;
  }

  if (!audioContext) {
    audioContext = new AudioContextCtor();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume().catch(() => {});
  }

  return audioContext;
}

function playTone({ frequency, duration = 0.12, type = "sine", volume = 0.05, slideTo = null, delay = 0 }) {
  const context = ensureAudioContext();
  if (!context) {
    return;
  }

  const startAt = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gainNode = context.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  if (slideTo) {
    oscillator.frequency.exponentialRampToValueAtTime(slideTo, startAt + duration);
  }

  gainNode.gain.setValueAtTime(0.0001, startAt);
  gainNode.gain.exponentialRampToValueAtTime(volume, startAt + 0.02);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

  oscillator.connect(gainNode);
  gainNode.connect(context.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.03);
}

function playSound(name) {
  if (!state.soundOn) {
    return;
  }

  if (name === "start") {
    playTone({ frequency: 392, duration: 0.1, type: "triangle", volume: 0.04 });
    playTone({ frequency: 523.25, duration: 0.14, type: "triangle", volume: 0.05, delay: 0.08 });
    return;
  }

  if (name === "good") {
    playTone({ frequency: 659.25, duration: 0.08, type: "triangle", volume: 0.035 });
    playTone({ frequency: 783.99, duration: 0.11, type: "triangle", volume: 0.04, delay: 0.05 });
    return;
  }

  if (name === "bad") {
    playTone({ frequency: 220, duration: 0.12, type: "sawtooth", volume: 0.035, slideTo: 160 });
    return;
  }

  if (name === "tick") {
    playTone({ frequency: 940, duration: 0.05, type: "square", volume: 0.02 });
    return;
  }

  if (name === "win") {
    playTone({ frequency: 523.25, duration: 0.14, type: "triangle", volume: 0.04 });
    playTone({ frequency: 659.25, duration: 0.14, type: "triangle", volume: 0.04, delay: 0.09 });
    playTone({ frequency: 783.99, duration: 0.22, type: "triangle", volume: 0.045, delay: 0.18 });
    return;
  }

  if (name === "lose") {
    playTone({ frequency: 246.94, duration: 0.16, type: "sawtooth", volume: 0.03, slideTo: 196 });
    playTone({ frequency: 174.61, duration: 0.22, type: "sawtooth", volume: 0.028, delay: 0.12, slideTo: 130.81 });
  }
}

function updateLevel() {
  levelEl.textContent = String(1 + Math.min(8, Math.floor(state.score / 40)));
}

function renderHud() {
  const previousLives = livesEl.textContent;
  scoreEl.textContent = String(state.score);
  bestScoreEl.textContent = String(state.bestScore);
  timeEl.textContent = String(state.timeLeft);
  livesEl.textContent = "❤".repeat(state.lives);
  comboEl.textContent = `x${state.combo}`;
  updateLevel();
  progressFill.style.width = `${((45 - state.timeLeft) / 45) * 100}%`;
  if (previousLives !== livesEl.textContent) {
    livesEl.classList.remove("flash");
    void livesEl.offsetWidth;
    livesEl.classList.add("flash");
  }
}

function renderPlayer() {
  player.style.left = `${state.playerX}px`;
}

function setMessage(text, title = "חגיגה קטנה של רעיונות") {
  messageBox.innerHTML = `<h2>${title}</h2><p>${text}</p>`;
}

function setStatus(text) {
  statusPill.textContent = text;
}

function syncSoundButton() {
  soundButton.textContent = state.soundOn ? "צליל פועל" : "צליל כבוי";
  soundButton.classList.toggle("is-muted", !state.soundOn);
}

function pulsePlayer(className) {
  player.classList.remove("is-boosted", "is-hit");
  void player.offsetWidth;
  player.classList.add(className);
  window.setTimeout(() => player.classList.remove(className), 180);
}

function spawnBurst(text, type) {
  const burst = document.createElement("span");
  burst.className = `floating-burst ${type}`;
  burst.textContent = text;
  burst.style.left = `${state.playerX + player.offsetWidth / 2 - 12}px`;
  burst.style.top = `${gameArea.clientHeight - 210}px`;
  fxLayer.appendChild(burst);
  window.setTimeout(() => burst.remove(), 750);
}

function resetState() {
  state.score = 0;
  state.timeLeft = 45;
  state.lives = 3;
  state.combo = 1;
  state.bestCombo = 1;
  state.streak = 0;
  state.bestScore = Math.max(state.bestScore, loadBestScore());
  state.running = true;
  state.moveLeft = false;
  state.moveRight = false;
  state.notes.forEach(({ element }) => element.remove());
  state.notes = [];
  state.spawnTimer = 0;
  state.spawnInterval = 0.78;
  state.lastFrameTime = 0;
  state.playerX = (gameArea.clientWidth - player.offsetWidth) / 2;
  player.classList.remove("is-boosted", "is-hit");
  gameShell.classList.add("is-playing");
  startOverlay.classList.add("hidden");
  endOverlay.classList.add("hidden");
  renderHud();
  renderPlayer();
  setMessage(
    "ענת נכנסת לזירה. אוספים רעיונות מבריקים, בונים רצף, ומסננים כל מה שמרגיש גנרי.",
    "הסיבוב התחיל"
  );
  setStatus("הציד התחיל");
  playSound("start");
}

function createNote() {
  const isGood = Math.random() > 0.38;
  const pool = isGood ? goodIdeas : badIdeas;
  const text = pool[Math.floor(Math.random() * pool.length)];
  const fragment = noteTemplate.content.cloneNode(true);
  const element = fragment.querySelector(".idea-note");
  const tag = fragment.querySelector(".idea-tag");
  const body = fragment.querySelector(".idea-text");

  element.classList.add(isGood ? "good" : "bad");
  tag.textContent = isGood ? "רעיון מעולה" : "רעיון גנרי";
  body.textContent = text;

  const maxX = gameArea.clientWidth - 174;
  const x = Math.max(10, Math.random() * Math.max(20, maxX));
  const y = -110;
  const speedBoost = Math.max(0, (45 - state.timeLeft) * 1.5);
  const speed = (isGood ? 145 + Math.random() * 45 : 165 + Math.random() * 55) + speedBoost;

  element.style.left = `${x}px`;
  element.style.top = `${y}px`;
  gameArea.appendChild(fragment);

  state.notes.push({
    element: gameArea.lastElementChild,
    y,
    speed,
    type: isGood ? "good" : "bad",
  });
}

function updatePlayer(deltaSeconds) {
  const speed = 340;
  if (state.moveLeft) {
    state.playerX -= speed * deltaSeconds;
  }
  if (state.moveRight) {
    state.playerX += speed * deltaSeconds;
  }

  const maxX = gameArea.clientWidth - player.offsetWidth;
  state.playerX = Math.max(0, Math.min(maxX, state.playerX));
  renderPlayer();
}

function intersects(aRect, bRect) {
  return !(
    aRect.right < bRect.left ||
    aRect.left > bRect.right ||
    aRect.bottom < bRect.top ||
    aRect.top > bRect.bottom
  );
}

function updateNotes(deltaSeconds) {
  const playerRect = player.getBoundingClientRect();

  for (let i = state.notes.length - 1; i >= 0; i -= 1) {
    const note = state.notes[i];
    note.y += note.speed * deltaSeconds;
    note.element.style.top = `${note.y}px`;

    const noteRect = note.element.getBoundingClientRect();
    if (intersects(playerRect, noteRect)) {
      if (note.type === "good") {
        state.streak += 1;
        state.combo = Math.min(5, 1 + Math.floor(state.streak / 3));
        state.bestCombo = Math.max(state.bestCombo, state.combo);
        const scoreGain = 10 * state.combo;
        state.score += scoreGain;
        state.bestScore = Math.max(state.bestScore, state.score);
        persistBestScore();
        setMessage(
          state.combo >= 4
            ? "ענת ברצף מעולה. זה כבר נראה כמו סשן קריאייטיב אמיתי."
            : "עוד רעיון טוב נתפס בזמן. ממשיכים לבנות מומנטום.",
          state.combo >= 4 ? "קומבו לוהט" : "קליטה נקייה"
        );
        setStatus(state.combo >= 4 ? "קומבו לוהט" : "רצף טוב");
        pulsePlayer("is-boosted");
        spawnBurst(`+${scoreGain}`, "good");
        playSound("good");
      } else {
        state.lives -= 1;
        state.streak = 0;
        state.combo = 1;
        setMessage(
          "רעיון גנרי התגנב פנימה. לא נורא, מאפסים קצב וחוזרים ללכוד רק את הדברים ששווים משחק.",
          "פגיעה קלה"
        );
        setStatus("נכנס רעיון חלש");
        pulsePlayer("is-hit");
        spawnBurst("-לב", "bad");
        playSound("bad");
      }

      note.element.remove();
      state.notes.splice(i, 1);
      renderHud();
      if (state.lives <= 0) {
        endGame();
      }
      continue;
    }

    if (note.y > gameArea.clientHeight + 24) {
      note.element.remove();
      state.notes.splice(i, 1);
    }
  }
}

function gameLoop(timestamp) {
  if (!state.running) {
    return;
  }

  if (!state.lastFrameTime) {
    state.lastFrameTime = timestamp;
  }

  const deltaSeconds = Math.min((timestamp - state.lastFrameTime) / 1000, 0.032);
  state.lastFrameTime = timestamp;
  state.spawnTimer += deltaSeconds;
  state.spawnInterval = Math.max(0.36, 0.82 - (45 - state.timeLeft) * 0.012);

  if (state.spawnTimer >= state.spawnInterval) {
    createNote();
    state.spawnTimer = 0;
  }

  updatePlayer(deltaSeconds);
  updateNotes(deltaSeconds);

  state.animationId = window.requestAnimationFrame(gameLoop);
}

function showEndPopup(title, text) {
  endTitle.textContent = title;
  endText.textContent = text;
  finalScoreEl.textContent = String(state.score);
  finalComboEl.textContent = `x${state.bestCombo}`;
  endOverlay.classList.remove("hidden");
}

function endGame() {
  state.running = false;
  window.clearInterval(state.countdownId);
  window.cancelAnimationFrame(state.animationId);
  state.countdownId = null;
  state.animationId = null;
  state.moveLeft = false;
  state.moveRight = false;
  gameShell.classList.remove("is-playing");

  if (state.score >= 180) {
    setStatus("חגיגה מושלמת");
    playSound("win");
    showEndPopup(
      "יום הולדת שמח ענת",
      "אספת את הרעיונות הנכונים, שמרת על הסטנדרט, והוכחת שוב שיש לך גם חדות, גם לב וגם טעם מצוין. מגיעה לך שנה מלאה ברעיונות גדולים, משחקים טובים והרבה רגעים שמחים."
    );
  } else if (state.score >= 120) {
    setStatus("סיום מלא השראה");
    playSound("win");
    showEndPopup(
      "יום הולדת שמח ענת",
      "סיימת עם ערימה יפה של רעיונות מעולים, שזה בעצם הכי את. יצירתית, חכמה, מצחיקה, ומישהי שיודעת להפוך כיוון טוב למשהו שאנשים באמת אוהבים."
    );
  } else if (state.timeLeft === 0 || state.score >= 80) {
    setStatus("המסע הושלם");
    playSound("win");
    showEndPopup(
      "יום הולדת שמח ענת",
      "גם כשלא כל רעיון נחת בדיוק במקום, עדיין נשאר כאן מסך מלא השראה. שתהיה לך שנה של סקרנות, דיוק, הומור ואינסוף רעיונות טובים בדרך."
    );
  } else {
    setStatus("עוד ניסיון קטן");
    playSound("lose");
    showEndPopup(
      "יום הולדת שמח ענת",
      "הפעם הזירה הייתה קשוחה, אבל המסר נשאר פשוט: את מיוחדת, יצירתית, ומביאה לעולם משהו חד פעמי. אז ברור שמגיע לך עוד סיבוב, ועוד חגיגה."
    );
  }
}

function beginCountdown() {
  window.clearInterval(state.countdownId);
  state.countdownId = window.setInterval(() => {
    state.timeLeft -= 1;
    renderHud();

    if (state.timeLeft <= 10 && state.timeLeft > 0) {
      setStatus("הישורת האחרונה");
      setMessage("עשר השניות האחרונות. זה הזמן להחזיק קצב, לסגור קומבו, ולתת פיניש חזק.", "סיום באופק");
      playSound("tick");
    }

    if (state.timeLeft <= 0) {
      endGame();
    }
  }, 1000);
}

function startGame() {
  if (!document.fullscreenElement) {
    toggleFullscreen().catch(() => {});
  }
  resetState();
  beginCountdown();
  state.animationId = window.requestAnimationFrame(gameLoop);
}

function onKeyChange(event, isPressed) {
  const key = event.key.toLowerCase();
  if (key === "arrowleft" || key === "a") {
    state.moveRight = false;
    state.moveLeft = isPressed;
  }

  if (key === "arrowright" || key === "d") {
    state.moveLeft = false;
    state.moveRight = isPressed;
  }
}

function bindPress(button, onStart, onEnd) {
  ["pointerdown", "touchstart"].forEach((eventName) => {
    button.addEventListener(eventName, (event) => {
      event.preventDefault();
      onStart();
    });
  });

  ["pointerup", "pointercancel", "pointerleave", "touchend"].forEach((eventName) => {
    button.addEventListener(eventName, (event) => {
      event.preventDefault();
      onEnd();
    });
  });
}

function tryLoadAnatPhoto() {
  const candidates = ["anat.png", "anat.jpg", "anat.jpeg", "assets/anat.png", "assets/anat.jpg", "assets/anat.jpeg"];
  let index = 0;

  function tryNext() {
    if (index >= candidates.length) {
      anatFallback.classList.remove("hidden");
      anatPhoto.classList.add("hidden");
      playerFallback.classList.remove("hidden");
      playerPhoto.classList.add("hidden");
      return;
    }

    const image = new Image();
    const candidate = candidates[index];
    image.onload = () => {
      anatPhoto.src = candidate;
      anatPhoto.classList.remove("hidden");
      anatFallback.classList.add("hidden");
      playerPhoto.src = candidate;
      playerPhoto.classList.remove("hidden");
      playerFallback.classList.add("hidden");
    };
    image.onerror = () => {
      index += 1;
      tryNext();
    };
    image.src = candidate;
  }

  tryNext();
}

async function toggleFullscreen() {
  if (!document.fullscreenElement) {
    await gameShell.requestFullscreen?.();
    return;
  }

  await document.exitFullscreen?.();
}

function syncFullscreenButton() {
  fullscreenButton.textContent = document.fullscreenElement ? "צא ממסך מלא" : "מסך מלא";
}

function toggleSound() {
  state.soundOn = !state.soundOn;
  syncSoundButton();
  if (state.soundOn) {
    ensureAudioContext();
    playTone({ frequency: 523.25, duration: 0.08, type: "triangle", volume: 0.03 });
  }
}

window.addEventListener("keydown", (event) => {
  if (event.code === "Space" && !state.running) {
    startGame();
    return;
  }

  onKeyChange(event, true);
});

window.addEventListener("keyup", (event) => {
  onKeyChange(event, false);
});

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);
fullscreenButton.addEventListener("click", () => {
  toggleFullscreen().catch(() => {
    setMessage("הדפדפן חסם מעבר למסך מלא. אפשר לנסות שוב או להשתמש ב-F11.", "מסך מלא");
  });
});
soundButton.addEventListener("click", toggleSound);

document.addEventListener("fullscreenchange", syncFullscreenButton);

bindPress(
  moveLeftButton,
  () => {
    state.moveLeft = true;
    state.moveRight = false;
  },
  () => {
    state.moveLeft = false;
  }
);

bindPress(
  moveRightButton,
  () => {
    state.moveRight = true;
    state.moveLeft = false;
  },
  () => {
    state.moveRight = false;
  }
);

gameArea.addEventListener("pointermove", (event) => {
  if (!state.running) {
    return;
  }

  const bounds = gameArea.getBoundingClientRect();
  state.playerX = event.clientX - bounds.left - player.offsetWidth / 2;
  const maxX = gameArea.clientWidth - player.offsetWidth;
  state.playerX = Math.max(0, Math.min(maxX, state.playerX));
  renderPlayer();
});

window.addEventListener("resize", () => {
  if (!state.running) {
    state.playerX = (gameArea.clientWidth - player.offsetWidth) / 2;
    renderPlayer();
  }
});

state.playerX = (gameArea.clientWidth - player.offsetWidth) / 2;
state.bestScore = loadBestScore();
renderPlayer();
renderHud();
tryLoadAnatPhoto();
syncFullscreenButton();
syncSoundButton();
