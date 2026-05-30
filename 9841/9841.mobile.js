const els = {
  levelScreen: document.getElementById("levelScreen"),
  numberScreen: document.getElementById("numberScreen"),
  gameScreen: document.getElementById("gameScreen"),

  levelValue: document.getElementById("levelValue"),
  numberValue: document.getElementById("numberValue"),
  totalSolvedLevel: document.getElementById("totalSolvedLevel"),
  totalSolvedNumber: document.getElementById("totalSolvedNumber"),
  levelDidItRow: document.getElementById("levelDidItRow"),
  numberDidItRow: document.getElementById("numberDidItRow"),

  startLevelBtn: document.getElementById("startLevelBtn"),
  randomFromLevelBtn: document.getElementById("randomFromLevelBtn"),
  resetProgressBtn: document.getElementById("resetProgressBtn"),

  startNumberBtn: document.getElementById("startNumberBtn"),
  numberBackBtn: document.getElementById("numberBackBtn"),
  randomFromNumberBtn: document.getElementById("randomFromNumberBtn"),
  resetProgressBtn2: document.getElementById("resetProgressBtn2"),

  targetValue: document.getElementById("targetValue"),
  leftLoad: document.getElementById("leftLoad"),
  diffValue: document.getElementById("diffValue"),
  rightLoad: document.getElementById("rightLoad"),

  leftZone: document.getElementById("leftZone"),
  rightZone: document.getElementById("rightZone"),
  storageZone: document.getElementById("storageZone"),

  returnBtn: document.getElementById("returnBtn"),
  soundBtn: document.getElementById("soundBtn"),
  randomInGameBtn: document.getElementById("randomInGameBtn"),

  overlay: document.getElementById("overlay"),
  overlayTitle: document.getElementById("overlayTitle"),
  overlayText: document.getElementById("overlayText"),
  overlayCancelBtn: document.getElementById("overlayCancelBtn"),
  overlayAltBtn: document.getElementById("overlayAltBtn"),
  overlayPrimaryBtn: document.getElementById("overlayPrimaryBtn"),

  confettiLayer: document.getElementById("confettiLayer"),

  wheels: {
    level: {
      1000: document.getElementById("level-wheel-1000"),
      100: document.getElementById("level-wheel-100"),
      10: document.getElementById("level-wheel-10"),
      1: document.getElementById("level-wheel-1"),
    },
    number: {
      1000: document.getElementById("number-wheel-1000"),
      100: document.getElementById("number-wheel-100"),
      10: document.getElementById("number-wheel-10"),
      1: document.getElementById("number-wheel-1"),
    },
  },
};

const STORAGE_KEY = "game-9841-v4";
const MAX_VALUE = 9841;
const MIN_LEVEL = 10;
const MIN_NUMBER = 1;
const DIGIT_MOD = 10000;

const WHEEL_STEP = 36;
const DRAG_ANIM_MS = 1000;
const WIN_FREEZE_MS = 4000;
const CONFETTI_MS = 2400;
const DROP_HIGHLIGHT_MS = 3600;
const CASCADE_MS = 140;

const GRID_SIZE = 3;
const GRID_PAD = 1;
const GRID_GAP = 1;
const MAX_TILES_IN_ZONE = GRID_SIZE * GRID_SIZE;

const MONO_COLOR_STEPS = [
  "#8fe4ff",
  "#86d9ff",
  "#7bcdf9",
  "#6ebef2",
  "#63aae9",
  "#5d93df",
  "#5e79d1",
  "#615bc1",
  "#673cae",
];

const FONT_STEPS = [52, 48, 44, 40, 36, 32, 28, 24, 20];

const state = {
  screen: "level",
  soundOn: true,

  selectedLevel: MIN_LEVEL,
  selectedNumber: 1,

  levelDigits: valueToDigits(MIN_LEVEL),
  numberDigits: { 1000: 0, 100: 0, 10: 0, 1: 1 },

  wheelDrag: null,
  overlayMode: null,
  wonPairs: new Set(),

  drag: null,
  game: null,
  wheelScrollAcc: {
    level: { 1000: 0, 100: 0, 10: 0, 1: 0 },
    number: { 1000: 0, 100: 0, 10: 0, 1: 0 },
  },

  audio: {
    ctx: null,
    master: null,
  },
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function wrapDigit(value) {
  const v = value % 10;
  return v < 0 ? v + 10 : v;
}

function pad4(value) {
  const safe = clamp(Math.floor(Number(value) || 0), 0, 9999);
  return String(safe).padStart(4, "0");
}

function formatInt(value) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(value);
}

function pairKey(level, number) {
  return `${pad4(level)}:${pad4(number)}`;
}

function valueToDigits(value) {
  const text = pad4(value);
  return {
    1000: Number(text[0]),
    100: Number(text[1]),
    10: Number(text[2]),
    1: Number(text[3]),
  };
}

function digitsToValue(digits) {
  return digits[1000] * 1000 + digits[100] * 100 + digits[10] * 10 + digits[1];
}

function restore() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return;

  try {
    const parsed = JSON.parse(raw);
    state.soundOn = parsed.soundOn !== false;

    if (Array.isArray(parsed.wonPairs)) {
      state.wonPairs = new Set(
        parsed.wonPairs.filter((key) => typeof key === "string" && /^\d{4}:\d{4}$/.test(key))
      );
    }

    const restoredLevel = clamp(Math.floor(Number(parsed.selectedLevel) || MIN_LEVEL), MIN_LEVEL, MAX_VALUE);
    const restoredNumber = clamp(
      Math.floor(Number(parsed.selectedNumber) || MIN_NUMBER),
      MIN_NUMBER,
      restoredLevel
    );

    state.selectedLevel = restoredLevel;
    state.selectedNumber = restoredNumber;
    state.levelDigits = valueToDigits(restoredLevel);
    state.numberDigits = valueToDigits(restoredNumber);
  } catch {
    // ignore malformed storage
  }
}

function persist() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      soundOn: state.soundOn,
      selectedLevel: state.selectedLevel,
      selectedNumber: state.selectedNumber,
      wonPairs: Array.from(state.wonPairs),
    })
  );
}

function isValidLevel(value) {
  return Number.isInteger(value) && value >= MIN_LEVEL && value <= MAX_VALUE;
}

function isValidNumber(value) {
  return Number.isInteger(value) && value >= MIN_NUMBER && value <= state.selectedLevel;
}

function isValidValue(scope, value) {
  return scope === "level" ? isValidLevel(value) : isValidNumber(value);
}

function levelSolvedCount(level) {
  if (!isValidLevel(level)) return 0;
  let solved = 0;
  for (let number = MIN_NUMBER; number <= level; number += 1) {
    if (state.wonPairs.has(pairKey(level, number))) solved += 1;
  }
  return solved;
}

function levelIsDone(level) {
  if (!isValidLevel(level)) return false;
  return levelSolvedCount(level) === level;
}

function findNextValid(scope, startValue, direction) {
  const step = direction >= 0 ? 1 : -1;
  let cursor = ((startValue % DIGIT_MOD) + DIGIT_MOD) % DIGIT_MOD;

  for (let i = 0; i < DIGIT_MOD; i += 1) {
    if (isValidValue(scope, cursor)) return cursor;
    cursor = (cursor + step + DIGIT_MOD) % DIGIT_MOD;
  }

  return scope === "level" ? state.selectedLevel : state.selectedNumber;
}

function wheelDigits(scope) {
  return scope === "level" ? state.levelDigits : state.numberDigits;
}

function renderWheel(scope) {
  const digits = wheelDigits(scope);

  [1000, 100, 10, 1].forEach((place) => {
    const wheel = els.wheels[scope][place];
    const center = digits[place];
    const rows = [];

    for (let offset = -2; offset <= 2; offset += 1) {
      const digit = wrapDigit(center + offset);
      const candidateDigits = { ...digits, [place]: digit };
      const candidateValue = digitsToValue(candidateDigits);
      const valid = isValidValue(scope, candidateValue);

      const classes = ["digit-wheel-row"];
      if (offset === 0) classes.push("center");
      if (!valid) classes.push("invalid");

      rows.push(`<div class="${classes.join(" ")}">${digit}</div>`);
    }

    wheel.innerHTML = rows.join("");
  });
}

function renderLevelScreen() {
  if (state.screen !== "level") return;

  const levelValue = digitsToValue(state.levelDigits);
  const valid = isValidLevel(levelValue);

  els.levelValue.textContent = pad4(levelValue);
  els.startLevelBtn.disabled = !valid;
  els.totalSolvedLevel.textContent = formatInt(state.wonPairs.size);
  els.levelDidItRow.classList.toggle("active", valid && levelIsDone(levelValue));

  renderWheel("level");
}

function renderNumberScreen() {
  if (state.screen !== "number") return;

  const numberValue = digitsToValue(state.numberDigits);
  const valid = isValidNumber(numberValue);

  els.numberValue.textContent = pad4(numberValue);
  els.startNumberBtn.disabled = !valid;
  els.totalSolvedNumber.textContent = formatInt(state.wonPairs.size);
  els.numberDidItRow.classList.toggle(
    "active",
    valid && state.wonPairs.has(pairKey(state.selectedLevel, numberValue))
  );

  renderWheel("number");
}

function setScreen(name) {
  state.screen = name;
  els.levelScreen.hidden = name !== "level";
  els.numberScreen.hidden = name !== "number";
  els.gameScreen.hidden = name !== "game";

  if (name === "level") renderLevelScreen();
  if (name === "number") renderNumberScreen();
  if (name === "game") renderGame();
}

function applyWheelStep(scope, place, step) {
  const digits = wheelDigits(scope);
  // Reversed wheel direction.
  digits[place] = wrapDigit(digits[place] + step);

  if (scope === "level") {
    renderLevelScreen();
  } else {
    renderNumberScreen();
  }
}

function snapScope(scope, direction = 1, place = null) {
  const isLevel = scope === "level";
  const digits = wheelDigits(scope);
  const isValidFn = isLevel ? isValidLevel : isValidNumber;
  const currentSelected = isLevel ? state.selectedLevel : state.selectedNumber;
  let fixed = digitsToValue(digits);

  if (!isValidFn(fixed)) {
    if (place !== null) {
      let found = false;
      for (let i = 1; i <= 9; i += 1) {
        const nextDigit = wrapDigit(digits[place] + direction * i);
        const probe = { ...digits, [place]: nextDigit };
        const probeValue = digitsToValue(probe);
        if (isValidFn(probeValue)) {
          digits[place] = nextDigit;
          fixed = probeValue;
          found = true;
          break;
        }
      }

      if (!found) {
        for (let i = 1; i <= 9; i += 1) {
          const nextDigit = wrapDigit(digits[place] - direction * i);
          const probe = { ...digits, [place]: nextDigit };
          const probeValue = digitsToValue(probe);
          if (isValidFn(probeValue)) {
            digits[place] = nextDigit;
            fixed = probeValue;
            found = true;
            break;
          }
        }
      }

      if (!found) {
        const selectedDigits = valueToDigits(currentSelected);
        digits[place] = selectedDigits[place];
        fixed = digitsToValue(digits);
      }
    } else {
      fixed = findNextValid(scope, fixed, direction) || currentSelected;
      const snapped = valueToDigits(fixed);
      digits[1000] = snapped[1000];
      digits[100] = snapped[100];
      digits[10] = snapped[10];
      digits[1] = snapped[1];
    }
  }

  if (isLevel) {
    state.selectedLevel = fixed;
    if (state.selectedNumber > state.selectedLevel) {
      state.selectedNumber = state.selectedLevel;
      state.numberDigits = valueToDigits(state.selectedNumber);
    }
    persist();
    renderLevelScreen();
    if (state.screen === "number") renderNumberScreen();
    return;
  }

  state.selectedNumber = fixed;
  persist();
  renderNumberScreen();
}

function randomUnsolvedPair() {
  for (let i = 0; i < 20000; i += 1) {
    const level = Math.floor(Math.random() * (MAX_VALUE - MIN_LEVEL + 1)) + MIN_LEVEL;
    const number = Math.floor(Math.random() * level) + 1;
    if (!state.wonPairs.has(pairKey(level, number))) {
      return { level, number };
    }
  }

  return { level: state.selectedLevel, number: state.selectedNumber };
}

function randomNumberInLevel(level) {
  const unsolved = [];
  for (let number = MIN_NUMBER; number <= level; number += 1) {
    if (!state.wonPairs.has(pairKey(level, number))) unsolved.push(number);
  }
  if (unsolved.length) {
    return unsolved[Math.floor(Math.random() * unsolved.length)];
  }
  return Math.floor(Math.random() * level) + 1;
}

function nextUnsolvedPair(currentLevel, currentNumber) {
  let level = currentLevel;
  let number = currentNumber;

  for (let i = 0; i < 80000; i += 1) {
    number += 1;
    if (number > level) {
      level += 1;
      if (level > MAX_VALUE) level = MIN_LEVEL;
      number = 1;
    }

    if (!state.wonPairs.has(pairKey(level, number))) {
      return { level, number };
    }
  }

  return randomUnsolvedPair();
}

function totalWeightsList(goal) {
  let goalTemp = goal;
  const list = [];

  if (goalTemp % 3 === 0) {
    list.unshift((goalTemp / 3) * 2);
    goalTemp = (goalTemp / 3) * 2;
  } else {
    list.unshift(Math.floor(goalTemp / 3) * 2 + 1);
    goalTemp = Math.floor(goalTemp / 3) * 2 + 1;
  }

  while (goalTemp > 1) {
    if (goalTemp % 3 === 0) {
      list.unshift(goalTemp / 3);
      goalTemp = goalTemp / 3;
    } else {
      list.unshift(Math.floor(goalTemp / 3) + 1);
      goalTemp = Math.floor(goalTemp / 3) + 1;
    }
  }

  const sum = list.reduce((acc, value) => acc + value, 0);
  if (sum < goal) list.unshift(1);

  let i = 0;
  while (Math.abs(goal - list.reduce((acc, value) => acc + value, 0)) > 0) {
    const idx = list.length - 1 - i;
    list[idx] -= 1;
    i += 1;
  }

  return list.filter((v) => v > 0);
}

function setSelectedPair(level, number) {
  state.selectedLevel = clamp(Math.floor(level) || MIN_LEVEL, MIN_LEVEL, MAX_VALUE);
  state.selectedNumber = clamp(Math.floor(number) || MIN_NUMBER, MIN_NUMBER, state.selectedLevel);
  state.levelDigits = valueToDigits(state.selectedLevel);
  state.numberDigits = valueToDigits(state.selectedNumber);
}

function clearGameDom() {
  [els.leftZone, els.rightZone, els.storageZone].forEach((zone) => zone.replaceChildren());
  document.querySelectorAll(".drag-ghost").forEach((node) => node.remove());
}

function createGame(level, number) {
  const baseValues = totalWeightsList(level).slice(0, 9);
  const baseWeights = baseValues.map((value, idx) => ({ id: `w-${idx}`, value, isGold: false, styleRank: 0 }));
  [...baseWeights]
    .sort((a, b) => a.value - b.value)
    .forEach((w, rank) => {
      const original = baseWeights.find((item) => item.id === w.id);
      if (original) original.styleRank = rank;
    });
  const shuffled = [...baseWeights].sort(() => Math.random() - 0.5);

  const goldSide = Math.random() < 0.5 ? "left" : "right";
  const goldWeight = { id: "gold", value: number, isGold: true };

  const weights = [...shuffled, goldWeight];
  const zoneSlots = {
    left: Array(MAX_TILES_IN_ZONE).fill(null),
    right: Array(MAX_TILES_IN_ZONE).fill(null),
    storage: Array(MAX_TILES_IN_ZONE).fill(null),
  };

  shuffled.forEach((w, index) => {
    if (index < MAX_TILES_IN_ZONE) zoneSlots.storage[index] = w.id;
  });
  zoneSlots[goldSide][1] = "gold";

  state.game = {
    level,
    number,
    weights,
    zoneSlots,
    tileEls: {},
    locked: false,
    phase: "play", // play | win-freeze | win-actions
  };

  setGamePhase("play");
}

function getWeightById(id) {
  return state.game?.weights.find((w) => w.id === id) || null;
}

function getZoneEl(zone) {
  if (zone === "left") return els.leftZone;
  if (zone === "right") return els.rightZone;
  return els.storageZone;
}

function zoneMetrics(zone) {
  const el = getZoneEl(zone);
  const width = el.clientWidth;
  const height = el.clientHeight;
  const slotW = (width - GRID_PAD * 2 - GRID_GAP * (GRID_SIZE - 1)) / GRID_SIZE;
  const slotH = (height - GRID_PAD * 2 - GRID_GAP * (GRID_SIZE - 1)) / GRID_SIZE;
  return { width, height, slotW, slotH };
}

function slotRect(zone, slotIndex) {
  const m = zoneMetrics(zone);
  const row = Math.floor(slotIndex / GRID_SIZE);
  const col = slotIndex % GRID_SIZE;
  return {
    x: GRID_PAD + col * (m.slotW + GRID_GAP),
    y: GRID_PAD + row * (m.slotH + GRID_GAP),
    w: m.slotW,
    h: m.slotH,
  };
}

function findWeightPosition(id) {
  if (!state.game) return null;
  for (const zone of ["left", "right", "storage"]) {
    const slot = state.game.zoneSlots[zone].indexOf(id);
    if (slot >= 0) return { zone, slot };
  }
  return null;
}

function removeWeightFromZoneSlots(id) {
  for (const zone of ["left", "right", "storage"]) {
    const slot = state.game.zoneSlots[zone].indexOf(id);
    if (slot >= 0) state.game.zoneSlots[zone][slot] = null;
  }
}

function slotFromPoint(zone, clientX, clientY) {
  const zoneEl = getZoneEl(zone);
  const rect = zoneEl.getBoundingClientRect();
  const m = zoneMetrics(zone);
  const px = clamp(clientX - rect.left, 0, rect.width - 1);
  const py = clamp(clientY - rect.top, 0, rect.height - 1);

  const col = clamp(Math.floor((px - GRID_PAD) / (m.slotW + GRID_GAP)), 0, GRID_SIZE - 1);
  const row = clamp(Math.floor((py - GRID_PAD) / (m.slotH + GRID_GAP)), 0, GRID_SIZE - 1);
  return row * GRID_SIZE + col;
}

function nearestFreeSlotSameRowFirst(zone, targetSlot) {
  const slots = state.game.zoneSlots[zone];
  const free = [];
  for (let i = 0; i < slots.length; i += 1) {
    if (!slots[i]) free.push(i);
  }
  if (!free.length) return -1;

  const targetRow = Math.floor(targetSlot / GRID_SIZE);
  const targetCol = targetSlot % GRID_SIZE;

  const sameRow = free
    .filter((slot) => Math.floor(slot / GRID_SIZE) === targetRow)
    .sort((a, b) => Math.abs((a % GRID_SIZE) - targetCol) - Math.abs((b % GRID_SIZE) - targetCol));

  if (sameRow.length) return sameRow[0];

  return free
    .sort((a, b) => {
      const ra = Math.floor(a / GRID_SIZE);
      const rb = Math.floor(b / GRID_SIZE);
      const ca = a % GRID_SIZE;
      const cb = b % GRID_SIZE;
      const da = Math.abs(ra - targetRow) + Math.abs(ca - targetCol);
      const db = Math.abs(rb - targetRow) + Math.abs(cb - targetCol);
      return da - db || Math.abs(ca - targetCol) - Math.abs(cb - targetCol);
    })[0];
}

function pushDownInColumn(zone, startSlot) {
  const slots = state.game.zoneSlots[zone];
  const col = startSlot % GRID_SIZE;
  const startRow = Math.floor(startSlot / GRID_SIZE);
  let freeRow = -1;

  for (let row = GRID_SIZE - 1; row > startRow; row -= 1) {
    const slot = row * GRID_SIZE + col;
    if (!slots[slot]) {
      freeRow = row;
      break;
    }
  }

  if (freeRow < 0) return false;

  for (let row = freeRow; row > startRow; row -= 1) {
    const to = row * GRID_SIZE + col;
    const from = (row - 1) * GRID_SIZE + col;
    slots[to] = slots[from];
    slots[from] = null;
  }

  return true;
}

function pushHorizontalInRow(zone, startSlot) {
  const slots = state.game.zoneSlots[zone];
  const row = Math.floor(startSlot / GRID_SIZE);
  const col = startSlot % GRID_SIZE;
  const rowSlots = [row * GRID_SIZE, row * GRID_SIZE + 1, row * GRID_SIZE + 2];
  const freeCols = rowSlots
    .filter((slot) => !slots[slot])
    .map((slot) => slot % GRID_SIZE);

  if (!freeCols.length) return false;

  const nearest = freeCols.sort((a, b) => Math.abs(a - col) - Math.abs(b - col))[0];

  if (nearest > col) {
    for (let c = nearest; c > col; c -= 1) {
      const to = row * GRID_SIZE + c;
      const from = row * GRID_SIZE + (c - 1);
      slots[to] = slots[from];
      slots[from] = null;
    }
    return true;
  }

  if (nearest < col) {
    for (let c = nearest; c < col; c += 1) {
      const to = row * GRID_SIZE + c;
      const from = row * GRID_SIZE + (c + 1);
      slots[to] = slots[from];
      slots[from] = null;
    }
    return true;
  }

  return false;
}

function buildTileStyleMaps() {
  const colorMap = new Map();
  const fontMap = new Map();

  state.game.weights
    .filter((w) => !w.isGold)
    .forEach((weight) => {
      const step = clamp(weight.styleRank ?? 0, 0, 8);
      colorMap.set(weight.id, MONO_COLOR_STEPS[step]);
      fontMap.set(weight.id, FONT_STEPS[step]);
    });

  return { colorMap, fontMap };
}

function fitFontSize(text, preferred, slotW, slotH) {
  const fitWidth = Math.floor((slotW * 0.88) / Math.max(1, text.length * 0.64));
  const fitHeight = Math.floor(slotH * 0.52);
  return clamp(Math.min(preferred, fitWidth, fitHeight), 12, 52);
}

function ensureTileElements() {
  if (!state.game) return;

  const { colorMap } = buildTileStyleMaps();

  state.game.weights.forEach((weight) => {
    if (state.game.tileEls[weight.id]) return;

    const tile = document.createElement("div");
    tile.className = "tile";
    if (weight.isGold) tile.classList.add("gold");

    tile.dataset.id = weight.id;
    tile.textContent = formatInt(weight.value);

    if (!weight.isGold) {
      tile.style.background = colorMap.get(weight.id) || MONO_COLOR_STEPS[0];
    }

    tile.addEventListener("pointerdown", (event) => onTilePointerDown(event, weight.id));
    state.game.tileEls[weight.id] = tile;
  });
}

function renderTiles() {
  if (!state.game) return;

  ensureTileElements();
  const { colorMap, fontMap } = buildTileStyleMaps();

  ["left", "right", "storage"].forEach((zone) => {
    const zoneEl = getZoneEl(zone);
    for (let slot = 0; slot < MAX_TILES_IN_ZONE; slot += 1) {
      const id = state.game.zoneSlots[zone][slot];
      if (!id) continue;
      const tile = state.game.tileEls[id];
      const weight = getWeightById(id);
      if (!tile || !weight) continue;

      if (tile.parentElement !== zoneEl) zoneEl.appendChild(tile);

      const rect = slotRect(zone, slot);
      tile.style.width = `${rect.w}px`;
      tile.style.height = `${rect.h}px`;
      tile.style.transform = `translate(${rect.x}px, ${rect.y}px)`;
      tile.style.transitionDelay = "0ms";

      if (weight.isGold) {
        tile.classList.add("gold");
      } else {
        tile.style.background = colorMap.get(weight.id) || MONO_COLOR_STEPS[0];
      }

      const preferred = weight.isGold ? 30 : fontMap.get(weight.id) || 24;
      tile.style.fontSize = `${fitFontSize(formatInt(weight.value), preferred, rect.w, rect.h)}px`;
    }
  });
}

function computeLoads() {
  let left = 0;
  let right = 0;

  state.game.zoneSlots.left.forEach((id) => {
    if (!id) return;
    const weight = getWeightById(id);
    if (weight) left += weight.value;
  });

  state.game.zoneSlots.right.forEach((id) => {
    if (!id) return;
    const weight = getWeightById(id);
    if (weight) right += weight.value;
  });

  return { left, right };
}

function updateStatsAndDynamics() {
  const { left, right } = computeLoads();
  const diff = Math.abs(left - right);

  els.targetValue.textContent = `LEVEL ${pad4(state.game.level)}`;
  els.leftLoad.textContent = formatInt(left);
  els.rightLoad.textContent = formatInt(right);
  els.diffValue.textContent = formatInt(diff);

  [els.leftZone, els.rightZone].forEach((zoneEl) => {
    zoneEl.classList.remove("heavy-zone", "light-zone", "blink-help");
  });
  els.diffValue.classList.remove("blink-help");

  if (left > right) {
    els.leftZone.classList.add("heavy-zone");
    els.rightZone.classList.add("light-zone", "blink-help");
    els.diffValue.classList.add("blink-help");
  } else if (right > left) {
    els.rightZone.classList.add("heavy-zone");
    els.leftZone.classList.add("light-zone", "blink-help");
    els.diffValue.classList.add("blink-help");
  }

  return diff;
}

function renderGame() {
  if (state.screen !== "game" || !state.game) return;
  renderTiles();

  const diff = updateStatsAndDynamics();
  if (state.game.phase === "play" && diff === 0) {
    onRoundWin();
  }
}

function spawnConfettiFrom(element) {
  const rect = element.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const colors = ["#6ce9ff", "#87d8ff", "#c2a7ff", "#8b7cff", "#f8de78"];
  const nodes = [];

  for (let i = 0; i < 36; i += 1) {
    const piece = document.createElement("div");
    piece.className = "confetti";
    piece.style.left = `${x}px`;
    piece.style.top = `${y}px`;
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty("--dx", `${Math.round((Math.random() - 0.5) * 260)}px`);
    piece.style.setProperty("--dy", `${Math.round((Math.random() - 0.1) * 220)}px`);
    piece.style.setProperty("--rot", `${Math.round((Math.random() - 0.5) * 700)}deg`);
    piece.style.setProperty("--dur", `${CONFETTI_MS}ms`);
    nodes.push(piece);
  }

  els.confettiLayer.append(...nodes);
  setTimeout(() => nodes.forEach((node) => node.remove()), CONFETTI_MS + 180);
}

function setGamePhase(phase) {
  if (!state.game) return;
  state.game.phase = phase;

  if (phase === "play") {
    state.game.locked = false;
    els.returnBtn.disabled = false;
    els.randomInGameBtn.disabled = false;
    updateSoundButton();
    els.soundBtn.disabled = false;
    return;
  }

  if (phase === "win-freeze") {
    state.game.locked = true;
    els.returnBtn.disabled = true;
    els.randomInGameBtn.disabled = true;
    els.soundBtn.disabled = true;
    return;
  }

  if (phase === "win-actions") {
    state.game.locked = true;
    els.returnBtn.disabled = false;
    els.randomInGameBtn.disabled = false;
    els.soundBtn.disabled = false;
    els.soundBtn.classList.remove("btn-sound", "off");
    els.soundBtn.classList.add("btn-next");
    els.soundBtn.textContent = "Next";
  }
}

function onRoundWin() {
  if (!state.game || state.game.phase !== "play") return;

  state.wonPairs.add(pairKey(state.game.level, state.game.number));
  persist();

  playWinSound();
  spawnConfettiFrom(els.diffValue);
  setGamePhase("win-freeze");

  setTimeout(() => {
    if (!state.game) return;
    setGamePhase("win-actions");
  }, WIN_FREEZE_MS);
}

function zoneFromPoint(clientX, clientY) {
  const hit = document.elementFromPoint(clientX, clientY);
  const zone = hit?.closest?.("[data-zone]");
  return zone?.dataset?.zone || null;
}

function moveWeightToZoneWithSlotRules(id, targetZone, preferredSlot, sourceZone, sourceSlot) {
  removeWeightFromZoneSlots(id);

  const slots = state.game.zoneSlots[targetZone];
  if (!slots[preferredSlot]) {
    slots[preferredSlot] = id;
    return true;
  }

  if (pushHorizontalInRow(targetZone, preferredSlot)) {
    slots[preferredSlot] = id;
    return true;
  }

  if (pushDownInColumn(targetZone, preferredSlot)) {
    slots[preferredSlot] = id;
    return true;
  }

  const freeSlot = nearestFreeSlotSameRowFirst(targetZone, preferredSlot);
  if (freeSlot >= 0) {
    slots[freeSlot] = id;
    return true;
  }

  state.game.zoneSlots[sourceZone][sourceSlot] = id;
  return false;
}

function animateGhost(ghost, targetRect, done) {
  ghost.style.transition = `left ${DRAG_ANIM_MS}ms ease, top ${DRAG_ANIM_MS}ms ease`;
  ghost.style.left = `${targetRect.left}px`;
  ghost.style.top = `${targetRect.top}px`;
  setTimeout(done, DRAG_ANIM_MS + 40);
}

function onTilePointerDown(event, id) {
  if (!state.game || state.game.locked || state.drag) return;
  if (!event.isPrimary) return;

  event.preventDefault();

  const sourceEl = event.currentTarget;
  const sourceRect = sourceEl.getBoundingClientRect();
  const sourcePos = findWeightPosition(id);
  if (!sourcePos) return;

  const ghost = document.createElement("div");
  ghost.className = "drag-ghost";
  ghost.textContent = sourceEl.textContent;
  const cs = window.getComputedStyle(sourceEl);
  ghost.style.background = cs.background;
  ghost.style.color = cs.color;
  ghost.style.fontSize = cs.fontSize;
  ghost.style.fontWeight = cs.fontWeight;
  ghost.style.border = cs.border;
  ghost.style.borderRadius = cs.borderRadius;
  ghost.style.transition = "none";
  ghost.style.left = `${sourceRect.left}px`;
  ghost.style.top = `${sourceRect.top}px`;
  ghost.style.width = `${sourceRect.width}px`;
  ghost.style.height = `${sourceRect.height}px`;
  ghost.style.transform = "none";
  document.body.appendChild(ghost);

  sourceEl.classList.add("drag-source-hidden");

  state.drag = {
    id,
    pointerId: event.pointerId,
    sourceEl,
    sourceZone: sourcePos.zone,
    sourceSlot: sourcePos.slot,
    ghost,
    dx: event.clientX - sourceRect.left,
    dy: event.clientY - sourceRect.top,
  };

  document.addEventListener("pointermove", onDragMove);
  document.addEventListener("pointerup", onDragEnd);
  document.addEventListener("pointercancel", onDragEnd);
}

function onDragMove(event) {
  if (!state.drag || event.pointerId !== state.drag.pointerId) return;
  state.drag.ghost.style.left = `${event.clientX - state.drag.dx}px`;
  state.drag.ghost.style.top = `${event.clientY - state.drag.dy}px`;
}

function clearDragListeners() {
  document.removeEventListener("pointermove", onDragMove);
  document.removeEventListener("pointerup", onDragEnd);
  document.removeEventListener("pointercancel", onDragEnd);
}

function onDragEnd(event) {
  if (!state.drag || event.pointerId !== state.drag.pointerId) return;
  clearDragListeners();

  const drag = state.drag;
  const weight = getWeightById(drag.id);
  const zoneAtPointer = zoneFromPoint(event.clientX, event.clientY);

  let targetZone = zoneAtPointer || drag.sourceZone;

  if (weight?.isGold && targetZone !== "left" && targetZone !== "right") {
    targetZone = drag.sourceZone;
  }

  const occupancy = state.game.zoneSlots[targetZone].filter(Boolean).length;
  if (targetZone !== drag.sourceZone && occupancy >= MAX_TILES_IN_ZONE) {
    targetZone = drag.sourceZone;
  }

  const preferredSlot = slotFromPoint(targetZone, event.clientX, event.clientY);
  moveWeightToZoneWithSlotRules(
    drag.id,
    targetZone,
    preferredSlot,
    drag.sourceZone,
    drag.sourceSlot
  );
  const finalPos = findWeightPosition(drag.id) || { zone: drag.sourceZone, slot: drag.sourceSlot };
  const zoneEl = getZoneEl(finalPos.zone);
  const zoneRect = zoneEl.getBoundingClientRect();
  const slot = slotRect(finalPos.zone, finalPos.slot);
  const targetRect = {
    left: zoneRect.left + slot.x,
    top: zoneRect.top + slot.y,
  };

  animateGhost(drag.ghost, targetRect, () => {
    drag.ghost.remove();
    drag.sourceEl.classList.remove("drag-source-hidden");
    renderGame();

    const tile = state.game?.tileEls?.[drag.id];
    if (tile) {
      tile.classList.add("drop-highlight");
      setTimeout(() => tile.classList.remove("drop-highlight"), DROP_HIGHLIGHT_MS);
    }

    state.drag = null;
    playDropSound();
  });
}

function getAudioCtx() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;

  if (!state.audio.ctx) {
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 0.74;
    master.connect(ctx.destination);
    state.audio.ctx = ctx;
    state.audio.master = master;
  }

  if (state.audio.ctx.state === "suspended") {
    state.audio.ctx.resume().catch(() => {});
  }

  return state.audio.ctx;
}

function playDropSound() {
  if (!state.soundOn) return;
  const ctx = getAudioCtx();
  if (!ctx || !state.audio.master) return;

  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(690, t0);
  osc.frequency.exponentialRampToValueAtTime(305, t0 + 0.18);

  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(0.035, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);

  osc.connect(gain);
  gain.connect(state.audio.master);
  osc.start(t0);
  osc.stop(t0 + 0.24);
}

function playWinSound() {
  if (!state.soundOn) return;
  const ctx = getAudioCtx();
  if (!ctx || !state.audio.master) return;

  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(560, t0);
  osc.frequency.exponentialRampToValueAtTime(980, t0 + 0.24);

  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.linearRampToValueAtTime(0.04, t0 + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.36);

  osc.connect(gain);
  gain.connect(state.audio.master);
  osc.start(t0);
  osc.stop(t0 + 0.38);
}

function updateSoundButton() {
  els.soundBtn.classList.remove("btn-next");
  els.soundBtn.classList.add("btn-sound");
  els.soundBtn.classList.toggle("off", !state.soundOn);
  els.soundBtn.textContent = `Sound ${state.soundOn ? "ON" : "OFF"}`;
}

function openOverlay(mode) {
  state.overlayMode = mode;
  els.overlay.hidden = false;
  els.overlayCancelBtn.hidden = false;
  els.overlayAltBtn.hidden = true;

  if (mode === "reset") {
    els.overlayTitle.textContent = "Reset progress?";
    els.overlayText.textContent = "This will erase all solved level:number results.";
    els.overlayPrimaryBtn.textContent = "Reset";
  }
}

function closeOverlay() {
  state.overlayMode = null;
  els.overlay.hidden = true;
}

function onOverlayPrimary() {
  if (state.overlayMode !== "reset") return;

  state.wonPairs.clear();
  persist();
  closeOverlay();
  renderLevelScreen();
  renderNumberScreen();
}

function openNumberScreenForLevel() {
  snapScope("level", 1);

  if (state.selectedNumber > state.selectedLevel) {
    state.selectedNumber = state.selectedLevel;
    state.numberDigits = valueToDigits(state.selectedNumber);
  }

  setScreen("number");
  persist();
}

function startRound(level, number) {
  const safeLevel = clamp(Math.floor(level) || MIN_LEVEL, MIN_LEVEL, MAX_VALUE);
  const safeNumber = clamp(Math.floor(number) || MIN_NUMBER, MIN_NUMBER, safeLevel);

  setSelectedPair(safeLevel, safeNumber);
  clearGameDom();
  createGame(safeLevel, safeNumber);
  setScreen("game");
  persist();
}

function onWheelPointerDown(event) {
  const scope = event.currentTarget.dataset.scope;
  const place = Number(event.currentTarget.dataset.place);
  if (!scope || !place) return;

  event.preventDefault();
  state.wheelDrag = {
    scope,
    place,
    pointerId: event.pointerId,
    lastY: event.clientY,
    acc: 0,
    direction: 1,
  };

  event.currentTarget.setPointerCapture(event.pointerId);
}

function onWheelPointerMove(event) {
  if (!state.wheelDrag || event.pointerId !== state.wheelDrag.pointerId) return;

  const dy = event.clientY - state.wheelDrag.lastY;
  state.wheelDrag.lastY = event.clientY;
  state.wheelDrag.acc += dy;

  const steps = (state.wheelDrag.acc / WHEEL_STEP) | 0;
  if (steps === 0) return;

  state.wheelDrag.acc -= steps * WHEEL_STEP;
  state.wheelDrag.direction = steps > 0 ? 1 : -1;
  applyWheelStep(state.wheelDrag.scope, state.wheelDrag.place, steps);
}

function onWheelPointerUp(event) {
  if (!state.wheelDrag || event.pointerId !== state.wheelDrag.pointerId) return;

  const wheel = event.currentTarget;
  if (wheel.hasPointerCapture(event.pointerId)) {
    wheel.releasePointerCapture(event.pointerId);
  }

  snapScope(state.wheelDrag.scope, state.wheelDrag.direction, state.wheelDrag.place);
  state.wheelDrag = null;
}

function onWheelScroll(event) {
  event.preventDefault();

  const scope = event.currentTarget.dataset.scope;
  const place = Number(event.currentTarget.dataset.place);
  if (!scope || !place) return;

  const isTrackpad = event.deltaMode === 0 && Math.abs(event.deltaY) < 50;
  const factor = isTrackpad ? 0.5 : 1;
  state.wheelScrollAcc[scope][place] += event.deltaY * factor;

  const steps = (state.wheelScrollAcc[scope][place] / WHEEL_STEP) | 0;
  if (steps === 0) return;

  state.wheelScrollAcc[scope][place] -= steps * WHEEL_STEP;
  applyWheelStep(scope, place, steps);
  snapScope(scope, steps > 0 ? 1 : -1, place);
}

function wireWheels() {
  ["level", "number"].forEach((scope) => {
    [1000, 100, 10, 1].forEach((place) => {
      const wheel = els.wheels[scope][place];
      wheel.addEventListener("pointerdown", onWheelPointerDown);
      wheel.addEventListener("pointermove", onWheelPointerMove);
      wheel.addEventListener("pointerup", onWheelPointerUp);
      wheel.addEventListener("pointercancel", onWheelPointerUp);
      wheel.addEventListener("wheel", onWheelScroll, { passive: false });
    });
  });
}

function wireSelectorEvents() {
  els.startLevelBtn.addEventListener("click", openNumberScreenForLevel);

  els.randomFromLevelBtn.addEventListener("click", () => {
    const random = randomUnsolvedPair();
    startRound(random.level, random.number);
  });

  els.startNumberBtn.addEventListener("click", () => {
    snapScope("number", 1);
    startRound(state.selectedLevel, state.selectedNumber);
  });

  els.numberBackBtn.addEventListener("click", () => {
    setScreen("level");
  });

  els.randomFromNumberBtn.addEventListener("click", () => {
    const level = state.selectedLevel;
    const number = randomNumberInLevel(level);
    setSelectedPair(level, number);
    startRound(level, number);
  });

  els.resetProgressBtn.addEventListener("click", () => openOverlay("reset"));
  els.resetProgressBtn2.addEventListener("click", () => openOverlay("reset"));
}

function wireGameEvents() {
  els.returnBtn.addEventListener("click", () => {
    if (!state.game) return;
    if (state.game.phase === "win-freeze") return;
    setSelectedPair(state.game.level, state.game.number);
    setScreen("number");
    persist();
  });

  els.soundBtn.addEventListener("click", () => {
    if (!state.game) return;

    if (state.game.phase === "win-actions") {
      const next = nextUnsolvedPair(state.game.level, state.game.number);
      startRound(next.level, next.number);
      return;
    }

    if (state.game.phase !== "play") return;

    state.soundOn = !state.soundOn;
    updateSoundButton();
    persist();
    if (state.soundOn) getAudioCtx();
  });

  els.randomInGameBtn.addEventListener("click", () => {
    if (!state.game) return;

    if (state.game.phase !== "play" && state.game.phase !== "win-actions") return;

    const random = randomUnsolvedPair();
    startRound(random.level, random.number);
  });
}

function wireOverlayEvents() {
  els.overlayCancelBtn.addEventListener("click", closeOverlay);
  els.overlayPrimaryBtn.addEventListener("click", onOverlayPrimary);
}

function init() {
  restore();
  updateSoundButton();

  wireWheels();
  wireSelectorEvents();
  wireGameEvents();
  wireOverlayEvents();

  setScreen("level");

  document.addEventListener("pointerdown", () => {
    if (state.soundOn) getAudioCtx();
  });

  window.addEventListener("resize", () => {
    if (state.screen === "game") renderGame();
  });
}

init();
