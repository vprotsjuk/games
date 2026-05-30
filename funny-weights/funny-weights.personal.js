const els = {
  appRoot: document.getElementById("appRoot"),
  navBackBtn: document.getElementById("navBackBtn"),
  randomFabBtn: document.getElementById("randomFabBtn"),

  screenMax: document.getElementById("screenMax"),
  screenMode: document.getElementById("screenMode"),
  screenGoldSelf: document.getElementById("screenGoldSelf"),
  screenGoldAuto: document.getElementById("screenGoldAuto"),
  screenReady: document.getElementById("screenReady"),
  screenGame: document.getElementById("screenGame"),

  maxInput: document.getElementById("maxInput"),
  maxNextBtn: document.getElementById("maxNextBtn"),
  soundFabBtn: document.getElementById("soundFabBtn"),
  soundFabState: document.getElementById("soundFabState"),
  maxHintWarning: document.getElementById("maxHintWarning"),
  maxError: document.getElementById("maxError"),

  pickSelfBtn: document.getElementById("pickSelfBtn"),
  pickAutoBtn: document.getElementById("pickAutoBtn"),

  goldInput: document.getElementById("goldInput"),
  goldSelfNextBtn: document.getElementById("goldSelfNextBtn"),
  goldSelfError: document.getElementById("goldSelfError"),

  autoGoldText: document.getElementById("autoGoldText"),
  goldAutoNextBtn: document.getElementById("goldAutoNextBtn"),

  readyMaxValue: document.getElementById("readyMaxValue"),
  readyGoldValue: document.getElementById("readyGoldValue"),
  readyHintPrice: document.getElementById("readyHintPrice"),
  playBtn: document.getElementById("playBtn"),
  changeBtn: document.getElementById("changeBtn"),

  reloadBtn: document.getElementById("reloadBtn"),
  solverBtn: document.getElementById("solverBtn"),
  visorHintBtn: document.getElementById("visorHintBtn"),
  currentMaxInfo: document.getElementById("currentMaxInfo"),
  hintPriceInfo: document.getElementById("hintPriceInfo"),
  devInfo: document.getElementById("devInfo"),
  balanceSlider: document.getElementById("balanceSlider"),
  balanceSliderTrack: document.getElementById("balanceSliderTrack"),
  balanceSliderMarker: document.getElementById("balanceSliderMarker"),
  balanceVisor: document.getElementById("balanceVisor"),
  balanceVisorTape: document.getElementById("balanceVisorTape"),
  balanceVisorZero: document.getElementById("balanceVisorZero"),
  balanceVisorValue: document.getElementById("balanceVisorValue"),
  status: document.getElementById("status"),

  scaleZone: document.getElementById("scaleZone"),
  baseAxisV: document.getElementById("baseAxisV"),
  leftGuideLine: document.getElementById("leftGuideLine"),
  rightGuideLine: document.getElementById("rightGuideLine"),

  leftContainer: document.getElementById("leftContainer"),
  rightContainer: document.getElementById("rightContainer"),
  leftField: document.getElementById("leftField"),
  rightField: document.getElementById("rightField"),

  trayZone: document.getElementById("trayZone"),
  trayField: document.getElementById("trayField"),

  totalGoalValue: document.getElementById("totalGoalValue"),
  goldGoalValue: document.getElementById("goldGoalValue"),
  leftLoadValue: document.getElementById("leftLoadValue"),
  rightLoadValue: document.getElementById("rightLoadValue"),
  diffValue: document.getElementById("diffValue"),

  answerBox: document.getElementById("answerBox"),

  winOverlay: document.getElementById("winOverlay"),
  winFlash: document.getElementById("winFlash"),
  confettiLayer: document.getElementById("confettiLayer"),

  payOverlay: document.getElementById("payOverlay"),
  payStepLabel: document.getElementById("payStepLabel"),
  payTitle: document.getElementById("payTitle"),
  payText: document.getElementById("payText"),
  payBackBtn: document.getElementById("payBackBtn"),
  payYesBtn: document.getElementById("payYesBtn"),
  payNoBtn: document.getElementById("payNoBtn"),
};

const MAX_WEIGHT = 1000000;
const VISOR_DIVISION_PX = 8;
const REAL_VISOR_DIFF_LIMIT = 10;
const REAL_VISOR_BLEND_MARGIN = 4;
const DECORATIVE_VISOR_COMPRESS = 4.5;
const SLOWDOWN = 4;
const VISOR_RULER_SPRING = 0.026 / SLOWDOWN;
const VISOR_RULER_DAMPING = 0.86;
const MIN_SEQUENCE_MS = 250 * SLOWDOWN;
const MAX_SEQUENCE_MS = 2000 * SLOWDOWN;
const MOVE_HIGHLIGHT_MS = 3000;
const MIN_HINT_PRICE = 0.01;
const MID_HINT_PRICE = 10.0;
const MAX_HINT_PRICE = 20.0;
const HINT_PRICE_BREAKPOINT = 1000;
const SOLVER_ONE_TIME_PRICE = 100.0;

const fmtInt = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

const fmtMoney = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const flowState = {
  current: "max",
  maxValue: null,
  goldMode: null,
  goldValue: null,
};

const gameState = {
  totalGoal: null,
  goldWeight: null,
  goldPosition: "left",
  goldHighlightUntil: 0,
  answerValues: [],
  weights: [],
  gameWon: false,
  balancePending: false,
  visorUnlocked: false,
  autoMoving: false,
  moveSeq: 0,
  winTimer: null,
  autoTrail: null,
  dragTrailEl: null,
};

const sessionState = {
  solverUnlocked: false,
};

const payState = {
  kind: null, // "visor" | "solver"
};

const keyboardState = {
  mode: 0,
  ready: 0,
};

const motionState = {
  leftTop: 0,
  rightTop: 0,
  markerOffset: 0,
  markerTarget: 0,
  markerVel: 0,
  visorValue: 0,
  visorTapeShift: 0,
  visorTapeVel: 0,
  visorTapeTarget: 0,
  rafId: 0,
  lastTs: 0,
  currentDiff: 0,
};

const soundState = {
  enabled: true,
  ctx: null,
  master: null,
};

const screens = {
  max: els.screenMax,
  mode: els.screenMode,
  goldSelf: els.screenGoldSelf,
  goldAuto: els.screenGoldAuto,
  ready: els.screenReady,
  game: els.screenGame,
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function randomInt(from, to) {
  return Math.floor(Math.random() * (to - from + 1)) + from;
}

function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function formatInt(value) {
  return fmtInt.format(value);
}

function formatSigned(value) {
  const sign = value < 0 ? "-" : "";
  return `${sign}${formatInt(Math.abs(value))}`;
}

function formatMoney(value) {
  return `$${fmtMoney.format(value)}`;
}

function parseGroupedInt(raw) {
  const cleaned = String(raw ?? "").replace(/[^\d]/g, "");
  if (!cleaned) return NaN;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : NaN;
}

function hasAnyDigit(raw) {
  return /\d/.test(String(raw ?? ""));
}

function setMaxInputFormatted() {
  const parsed = parseGroupedInt(els.maxInput.value);
  if (!Number.isFinite(parsed)) {
    els.maxInput.value = "";
    return NaN;
  }

  const bounded = clamp(Math.floor(parsed), 0, MAX_WEIGHT);
  if (bounded === 0) {
    els.maxInput.value = "";
    return NaN;
  }

  els.maxInput.value = formatInt(bounded);
  return bounded;
}

function hintPriceFor(maxValue) {
  const safe = clamp(Number(maxValue) || 1, 1, MAX_WEIGHT);

  let raw = MIN_HINT_PRICE;
  if (safe <= HINT_PRICE_BREAKPOINT) {
    const ratio =
      HINT_PRICE_BREAKPOINT <= 1 ? 0 : (safe - 1) / (HINT_PRICE_BREAKPOINT - 1);
    raw = MIN_HINT_PRICE + ratio * (MID_HINT_PRICE - MIN_HINT_PRICE);
  } else {
    const ratio =
      MAX_WEIGHT <= HINT_PRICE_BREAKPOINT
        ? 1
        : (safe - HINT_PRICE_BREAKPOINT) / (MAX_WEIGHT - HINT_PRICE_BREAKPOINT);
    raw = MID_HINT_PRICE + ratio * (MAX_HINT_PRICE - MID_HINT_PRICE);
  }

  return Math.round(raw * 100) / 100;
}

function normalizeIntInput(input, { min, max }) {
  if (input.value === "") return;
  const cleaned = input.value.replace(/[^\d]/g, "");
  input.value = cleaned;
  if (cleaned === "") return;

  let value = Number(cleaned);
  if (!Number.isFinite(value)) return;
  if (typeof min === "number") value = Math.max(min, value);
  if (typeof max === "number") value = Math.min(max, value);
  input.value = String(value);
}

function setStatus(text, type = "") {
  if (!els.status) return;
  els.status.textContent = text;
  els.status.className = `status ${type}`.trim();
}

function clearStatus() {
  setStatus("");
}

function updateSoundToggleLabel() {
  if (!els.soundFabBtn) return;
  els.soundFabBtn.classList.toggle("is-off", !soundState.enabled);
  const stateLine = soundState.enabled ? "ON" : "OFF";
  if (els.soundFabState) {
    els.soundFabState.textContent = stateLine;
  } else {
    const stateEl = els.soundFabBtn.querySelector(".sound-fab-state");
    if (stateEl) stateEl.textContent = stateLine;
  }
  els.soundFabBtn.setAttribute("aria-label", soundState.enabled ? "Sound on" : "Sound off");
  els.soundFabBtn.title = soundState.enabled ? "Sound on" : "Sound off";
}

function getAudioContext() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!soundState.ctx) {
    const ctx = new Ctx();
    const master = ctx.createGain();
    master.gain.value = 0.92;
    master.connect(ctx.destination);
    soundState.ctx = ctx;
    soundState.master = master;
  }
  return soundState.ctx;
}

function resumeAudioIfNeeded() {
  if (!soundState.enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {});
  }
}

function playDropBlup() {
  if (!soundState.enabled) return;
  const ctx = getAudioContext();
  if (!ctx || !soundState.master) return;
  resumeAudioIfNeeded();

  const t0 = ctx.currentTime;
  const body = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  const bodyFilter = ctx.createBiquadFilter();
  bodyFilter.type = "lowpass";
  bodyFilter.frequency.setValueAtTime(1700, t0);
  bodyFilter.frequency.exponentialRampToValueAtTime(520, t0 + 0.23);

  body.type = "sine";
  body.frequency.setValueAtTime(980, t0);
  body.frequency.exponentialRampToValueAtTime(360, t0 + 0.055);
  body.frequency.exponentialRampToValueAtTime(210, t0 + 0.23);

  bodyGain.gain.setValueAtTime(0.0001, t0);
  bodyGain.gain.linearRampToValueAtTime(0.026, t0 + 0.008);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.26);

  body.connect(bodyFilter);
  bodyFilter.connect(bodyGain);
  bodyGain.connect(soundState.master);
  body.start(t0);
  body.stop(t0 + 0.28);

  const tail = ctx.createOscillator();
  const tailGain = ctx.createGain();
  tail.type = "triangle";
  tail.frequency.setValueAtTime(260, t0 + 0.07);
  tail.frequency.exponentialRampToValueAtTime(145, t0 + 0.23);
  tailGain.gain.setValueAtTime(0.0001, t0 + 0.07);
  tailGain.gain.linearRampToValueAtTime(0.011, t0 + 0.09);
  tailGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
  tail.connect(tailGain);
  tailGain.connect(soundState.master);
  tail.start(t0 + 0.07);
  tail.stop(t0 + 0.3);
}

function playBalancedSalute() {
  if (!soundState.enabled) return;
  const ctx = getAudioContext();
  if (!ctx || !soundState.master) return;
  resumeAudioIfNeeded();

  const t0 = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99];
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = idx === 2 ? "triangle" : "sine";
    osc.frequency.setValueAtTime(freq, t0 + idx * 0.02);
    gain.gain.setValueAtTime(0.0001, t0 + idx * 0.02);
    gain.gain.linearRampToValueAtTime(0.031, t0 + idx * 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.36);
    osc.connect(gain);
    gain.connect(soundState.master);
    osc.start(t0 + idx * 0.02);
    osc.stop(t0 + 0.38);
  });
}

function setSoundEnabled(enabled) {
  soundState.enabled = enabled;
  updateSoundToggleLabel();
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
  if (sum < goal) {
    list.unshift(1);
  }

  let i = 0;
  while (Math.abs(goal - list.reduce((acc, value) => acc + value, 0)) > 0) {
    const idx = list.length - 1 - i;
    list[idx] = list[idx] - 1;
    i += 1;
  }

  return list;
}

const MAX_WEIGHT_COUNT = totalWeightsList(MAX_WEIGHT).length + 1;

function shortList(list, check) {
  const short = [];
  let temp = 0;
  let curr = 0;

  for (let i = 0; i < list.length; i += 1) {
    if (temp < check) {
      temp += list[i];
      curr = i;
    }
  }

  for (let i = 0; i <= curr; i += 1) {
    short.push(list[i]);
  }

  return short;
}

function checkAnswerList(list, check) {
  const total = list.reduce((acc, value) => acc + value, 0);
  if (check > total) return null;

  let short = shortList(list, check);
  const answer = [];
  let target = check;

  while (target !== 0) {
    let last = short[short.length - 1];

    if (target === last) {
      answer.unshift(last);
      return answer;
    }

    if (target > last) {
      answer.unshift(last);
      target -= last;
      short = shortList(short, Math.abs(target));
      continue;
    }

    if (target < last) {
      answer.unshift(last);
      target -= last;
      short = shortList(short, Math.abs(target));
      if (target < 0) {
        last = short[short.length - 1];
        short[short.length - 1] = -last;
      }
    }
  }

  return answer;
}

function showScreen(name) {
  Object.entries(screens).forEach(([key, node]) => {
    node.hidden = key !== name;
  });
  flowState.current = name;
  updateBackButton();
  updateSelectionHighlight();
  updateSingleNextButtons();

  if (name === "game") {
    requestAnimationFrame(() => {
      syncGameView();
    });
  }
}

function updateSingleNextButtons() {
  const onMaxScreen = flowState.current === "max";
  const onGoldSelfScreen = flowState.current === "goldSelf";
  const onGoldAutoScreen = flowState.current === "goldAuto";

  if (els.maxNextBtn) {
    const enabled = hasAnyDigit(els.maxInput.value);
    els.maxNextBtn.disabled = !enabled;
    els.maxNextBtn.classList.toggle("kb-active", onMaxScreen && enabled);
  }
  if (els.goldSelfNextBtn) {
    const enabled = hasAnyDigit(els.goldInput.value);
    els.goldSelfNextBtn.disabled = !enabled;
    els.goldSelfNextBtn.classList.toggle("kb-active", onGoldSelfScreen && enabled);
  }
  if (els.goldAutoNextBtn) {
    els.goldAutoNextBtn.disabled = false;
    els.goldAutoNextBtn.classList.toggle("kb-active", onGoldAutoScreen);
  }
}

function selectionButtonsForScreen(screen) {
  if (screen === "mode") return [els.pickAutoBtn, els.pickSelfBtn];
  if (screen === "ready") return [els.changeBtn, els.playBtn];
  return [];
}

function updateSelectionHighlight() {
  ["mode", "ready"].forEach((screen) => {
    const buttons = selectionButtonsForScreen(screen);
    const activeIdx = keyboardState[screen] ?? 0;
    buttons.forEach((btn, idx) => {
      if (!btn) return;
      btn.classList.toggle("kb-active", flowState.current === screen && idx === activeIdx);
    });
  });
}

function handleStartScreenKeys(event) {
  if (
    (flowState.current === "max" || flowState.current === "goldSelf" || flowState.current === "goldAuto")
    && event.key === "Enter"
  ) {
    if (!els.payOverlay.hidden) return;
    const btn =
      flowState.current === "max"
        ? els.maxNextBtn
        : flowState.current === "goldSelf"
          ? els.goldSelfNextBtn
          : els.goldAutoNextBtn;
    if (btn && !btn.disabled) {
      event.preventDefault();
      btn.click();
    }
    return;
  }

  if (flowState.current !== "mode" && flowState.current !== "ready") return;
  if (!els.payOverlay.hidden) return;

  const buttons = selectionButtonsForScreen(flowState.current);
  if (!buttons.length) return;
  const current = keyboardState[flowState.current] ?? 0;

  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    const delta = event.key === "ArrowRight" ? 1 : -1;
    const next = (current + delta + buttons.length) % buttons.length;
    keyboardState[flowState.current] = next;
    updateSelectionHighlight();
    return;
  }

  if (event.key === "Enter") {
    event.preventDefault();
    const target = buttons[current];
    if (target && !target.disabled) target.click();
  }
}

function uiLocked() {
  return gameState.autoMoving || gameState.balancePending;
}

function applyUiLockState() {
  const locked = uiLocked();
  els.solverBtn.disabled = locked;
  els.reloadBtn.disabled = locked;
  if (els.randomFabBtn) els.randomFabBtn.disabled = locked;
  if (els.visorHintBtn) els.visorHintBtn.disabled = locked || !gameState.totalGoal;
  if (els.soundFabBtn) els.soundFabBtn.disabled = locked;
  updateBackButton();
}

function updateBackButton() {
  els.navBackBtn.disabled = flowState.current === "max" || uiLocked();
}

function handleBack() {
  if (!els.payOverlay.hidden) {
    closePayOverlay();
    return;
  }

  if (uiLocked()) return;

  if (flowState.current === "mode") {
    showScreen("max");
    return;
  }

  if (flowState.current === "goldSelf" || flowState.current === "goldAuto") {
    showScreen("mode");
    return;
  }

  if (flowState.current === "ready") {
    showScreen(flowState.goldMode === "self" ? "goldSelf" : "goldAuto");
    return;
  }

  if (flowState.current === "game") {
    showScreen("ready");
  }
}

function updateMaxWarning() {
  const value = parseGroupedInt(els.maxInput.value);
  if (!Number.isFinite(value) || value < 1) {
    els.maxHintWarning.textContent = "Fun note: hint has a direct price in dollars.";
    return;
  }

  const safe = Math.floor(clamp(value, 1, MAX_WEIGHT));
  const price = hintPriceFor(safe);
  els.maxHintWarning.textContent = `Fun note: hint price for this max is ${formatMoney(price)}.`;
}

function goNextFromMax() {
  const value = parseGroupedInt(els.maxInput.value);
  if (!Number.isFinite(value) || value < 1) {
    els.maxError.textContent = "Please type a valid max weight.";
    return;
  }
  if (value > MAX_WEIGHT) {
    els.maxError.textContent = `Maximum allowed is ${formatInt(MAX_WEIGHT)}.`;
    return;
  }

  flowState.maxValue = Math.floor(value);
  flowState.goldMode = null;
  flowState.goldValue = null;
  els.maxError.textContent = "";
  showScreen("mode");
}

function chooseGoldSelf() {
  flowState.goldMode = "self";
  els.goldInput.value = "";
  els.goldInput.max = String(flowState.maxValue);
  els.goldSelfError.textContent = "";
  updateSingleNextButtons();
  showScreen("goldSelf");
}

function chooseGoldAuto() {
  flowState.goldMode = "auto";
  flowState.goldValue = randomInt(1, flowState.maxValue);
  els.autoGoldText.textContent = `Gold bar: ${formatInt(flowState.goldValue)}`;
  showScreen("goldAuto");
}

function goNextFromGoldSelf() {
  const value = Number(els.goldInput.value);
  if (!Number.isFinite(value) || value < 1) {
    els.goldSelfError.textContent = "Please type a valid gold bar weight.";
    return;
  }
  if (value > flowState.maxValue) {
    els.goldSelfError.textContent =
      `Gold must be less than or equal to ${formatInt(flowState.maxValue)}.`;
    return;
  }

  flowState.goldValue = Math.floor(value);
  els.goldSelfError.textContent = "";
  updateReadyScreen();
  showScreen("ready");
}

function goNextFromGoldAuto() {
  updateReadyScreen();
  showScreen("ready");
}

function chooseRandomSetupAndPlay() {
  if (uiLocked()) return;
  if (!els.payOverlay.hidden) closePayOverlay();

  const maxValue = randomInt(1, MAX_WEIGHT);
  const goldValue = randomInt(1, maxValue);

  flowState.maxValue = maxValue;
  flowState.goldMode = "auto";
  flowState.goldValue = goldValue;

  els.maxInput.value = formatInt(maxValue);
  els.maxError.textContent = "";
  els.goldSelfError.textContent = "";
  els.goldInput.value = "";
  els.goldInput.max = String(maxValue);
  els.autoGoldText.textContent = `Gold bar: ${formatInt(goldValue)}`;

  updateMaxWarning();
  updateSingleNextButtons();
  updateReadyScreen();
  playRound();
}

function updateReadyScreen() {
  els.readyMaxValue.textContent = formatInt(flowState.maxValue);
  els.readyGoldValue.textContent = formatInt(flowState.goldValue);
  els.readyHintPrice.textContent = formatMoney(hintPriceFor(flowState.maxValue));
}

function updateSolverButtonLabel() {
  if (!els.solverBtn) return;
  if (sessionState.solverUnlocked) {
    els.solverBtn.textContent = "Solution unlocked for this session. Click to solve now.";
    return;
  }
  els.solverBtn.textContent =
    "Solution for any puzzle is available after one-time payment of $100.";
}

function updateVisorLockUI() {
  if (!els.balanceVisor) return;
  const locked = !gameState.visorUnlocked;
  els.balanceVisor.classList.toggle("locked", locked);
  if (els.visorHintBtn) {
    els.visorHintBtn.hidden = !locked;
  }
}

function changeFromReady() {
  showScreen("mode");
}

function resetWinOverlay() {
  if (gameState.winTimer) {
    clearTimeout(gameState.winTimer);
    gameState.winTimer = null;
  }
  els.winOverlay.classList.remove("active");
  els.winOverlay.hidden = true;
  els.confettiLayer.innerHTML = "";
}

function resetGameState() {
  gameState.totalGoal = null;
  gameState.goldWeight = null;
  gameState.goldPosition = "left";
  gameState.goldHighlightUntil = 0;
  gameState.answerValues = [];
  gameState.weights = [];
  gameState.gameWon = false;
  gameState.balancePending = false;
  gameState.visorUnlocked = false;
  gameState.autoMoving = false;
  gameState.moveSeq = 0;
  gameState.autoTrail = null;

  resetWinOverlay();
  removeDragTrail();
  stopContainerMotion();
  resetContainerMotion();
  applyUiLockState();
  updateVisorLockUI();
  updateSolverButtonLabel();
}

function reloadToStart() {
  if (gameState.autoMoving) return;
  resetGameState();
  flowState.maxValue = null;
  flowState.goldMode = null;
  flowState.goldValue = null;
  els.maxInput.value = "";
  els.goldInput.value = "";
  updateMaxWarning();
  updateSingleNextButtons();
  if (els.currentMaxInfo) els.currentMaxInfo.textContent = "";
  els.hintPriceInfo.textContent = "";
  if (els.devInfo) els.devInfo.textContent = "PROTSIUK DEVELOPMENT";
  if (els.answerBox) {
    els.answerBox.hidden = true;
    els.answerBox.textContent = "";
  }
  clearStatus();
  showScreen("max");
}

function startRound() {
  resetGameState();

  const answerValues = totalWeightsList(flowState.maxValue);
  const shuffled = shuffle(answerValues);

  gameState.totalGoal = flowState.maxValue;
  gameState.goldWeight = flowState.goldValue;
  gameState.goldPosition = "left";
  gameState.goldHighlightUntil = 0;
  gameState.autoTrail = null;
  gameState.balancePending = false;
  gameState.visorUnlocked = false;
  gameState.answerValues = [...answerValues];
  gameState.weights = shuffled.map((value, idx) => ({
    id: `w-${idx}`,
    value,
    position: "tray",
    movedAt: 0,
    highlightUntil: 0,
    seed: Math.random(),
  }));

  if (els.totalGoalValue) els.totalGoalValue.textContent = formatInt(gameState.totalGoal);
  if (els.goldGoalValue) els.goldGoalValue.textContent = formatInt(gameState.goldWeight);
  if (els.currentMaxInfo) els.currentMaxInfo.textContent = `Playing max: ${formatInt(gameState.totalGoal)}`;
  els.hintPriceInfo.textContent = `Hint price: ${formatMoney(hintPriceFor(gameState.totalGoal))}`;
  if (els.devInfo) els.devInfo.textContent = "PROTSIUK DEVELOPMENT";

  if (els.answerBox) {
    els.answerBox.hidden = true;
    els.answerBox.textContent = "";
  }
  updateVisorLockUI();
  updateSolverButtonLabel();
  applyUiLockState();
  clearStatus();
  syncGameView();
}

function playRound() {
  showScreen("game");
  requestAnimationFrame(() => {
    startRound();
  });
}

function canDrag() {
  return flowState.current === "game" && !uiLocked();
}

function getLoads() {
  let leftWeights = 0;
  let rightWeights = 0;

  gameState.weights.forEach((weight) => {
    if (weight.position === "left") leftWeights += weight.value;
    if (weight.position === "right") rightWeights += weight.value;
  });

  let leftTotal = leftWeights;
  let rightTotal = rightWeights;

  if (gameState.goldWeight !== null) {
    if (gameState.goldPosition === "left") leftTotal += gameState.goldWeight;
    if (gameState.goldPosition === "right") rightTotal += gameState.goldWeight;
  }

  return { leftTotal, rightTotal };
}

function getDomainValues() {
  const values = gameState.weights.map((weight) => weight.value);
  if (gameState.goldWeight !== null) values.push(gameState.goldWeight);
  return values.length ? values : [1];
}

function valueRatio(value, values) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) return 1;
  const minLog = Math.log10(min);
  const maxLog = Math.log10(max);
  const valueLog = Math.log10(value);
  return clamp((valueLog - minLog) / (maxLog - minLog), 0, 1);
}

function baseSize(value, kind, values) {
  const ratio = valueRatio(value, values);
  const widthCurve = Math.pow(ratio, 0.86);
  const heightCurve = Math.pow(ratio, 1.14);

  const wMin = kind === "gold" ? 62 : 40;
  const wMax = kind === "gold" ? 248 : 200;
  const hMin = kind === "gold" ? 28 : 20;
  const hMax = kind === "gold" ? 104 : 88;

  return {
    width: Math.round(wMin + widthCurve * (wMax - wMin)),
    height: Math.round(hMin + heightCurve * (hMax - hMin)),
  };
}

function packAtScale(descriptors, width, height, gap, scale) {
  const rows = [];
  let row = { items: [], width: 0, height: 0 };

  descriptors.forEach((descriptor) => {
    const w = clamp(Math.round(descriptor.baseW * scale), 14, width);
    const h = clamp(Math.round(descriptor.baseH * scale), 12, height);

    const nextWidth = row.items.length === 0 ? w : row.width + gap + w;
    if (row.items.length > 0 && nextWidth > width) {
      rows.push(row);
      row = { items: [], width: 0, height: 0 };
    }

    row.items.push({ descriptor, width: w, height: h });
    row.width = row.items.length === 1 ? w : row.width + gap + w;
    row.height = Math.max(row.height, h);
  });

  if (row.items.length) rows.push(row);

  const totalHeight =
    rows.reduce((acc, current) => acc + current.height, 0) +
    Math.max(0, rows.length - 1) * gap;

  return { rows, totalHeight, fits: totalHeight <= height };
}

function buildLayout(descriptors, width, height, align) {
  const gap = 6;
  let attempt = null;

  for (let scale = 1; scale >= 0.15; scale -= 0.04) {
    const packed = packAtScale(descriptors, width, height, gap, scale);
    attempt = { ...packed, scale };
    if (packed.fits) break;
  }

  if (!attempt) return [];

  const yStart =
    align === "center"
      ? Math.max(0, Math.floor((height - attempt.totalHeight) / 2))
      : Math.max(0, height - attempt.totalHeight - 4);

  const layout = [];
  let yCursor = yStart;

  attempt.rows.forEach((row) => {
    let xCursor = Math.max(0, Math.floor((width - row.width) / 2));

    row.items.forEach((item) => {
      const y = yCursor + (row.height - item.height);
      layout.push({
        descriptor: item.descriptor,
        x: xCursor,
        y,
        width: item.width,
        height: item.height,
      });
      xCursor += item.width + gap;
    });

    yCursor += row.height + gap;
  });

  return layout;
}

function sortZoneWeights(zone) {
  const list = gameState.weights.filter((weight) => weight.position === zone);
  if (zone === "tray") {
    return list.sort((a, b) => a.seed - b.seed);
  }

  return list.sort((a, b) => {
    if (a.movedAt === b.movedAt) return a.seed - b.seed;
    return a.movedAt - b.movedAt;
  });
}

function zoneDescriptors(zone) {
  const values = getDomainValues();
  const descriptors = [];

  if (gameState.goldWeight !== null && gameState.goldPosition === zone) {
    const size = baseSize(gameState.goldWeight, "gold", values);
    descriptors.push({
      kind: "gold",
      key: "gold",
      baseW: size.width,
      baseH: size.height,
    });
  }

  sortZoneWeights(zone).forEach((weight) => {
    const size = baseSize(weight.value, "weight", values);
    descriptors.push({
      kind: "weight",
      key: weight.id,
      weight,
      baseW: size.width,
      baseH: size.height,
    });
  });

  return descriptors;
}

function clearDropReady() {
  [els.leftContainer, els.rightContainer, els.trayZone].forEach((zone) => {
    zone.classList.remove("drop-ready");
  });
}

function fieldByZone(zone) {
  if (zone === "left") return els.leftField;
  if (zone === "right") return els.rightField;
  return els.trayField;
}

function removeDragTrail() {
  if (gameState.dragTrailEl && gameState.dragTrailEl.isConnected) {
    gameState.dragTrailEl.remove();
  }
  gameState.dragTrailEl = null;
}

function makeTrailTileFromElement(sourceEl, isGold) {
  const trail = sourceEl.cloneNode(true);
  trail.removeAttribute("data-item-id");
  trail.classList.remove("dragging", "just-moved");
  trail.classList.add("trail-tile");
  if (isGold) trail.classList.add("trail-gold");
  trail.draggable = false;
  trail.tabIndex = -1;
  return trail;
}

function buildStaticTrailTile(trail) {
  const tile = document.createElement("div");
  tile.className = `tile ${trail.isGold ? "gold-tile trail-gold" : "weight-tile"} trail-tile`;
  tile.style.left = `${trail.left}px`;
  tile.style.top = `${trail.top}px`;
  tile.style.width = `${trail.width}px`;
  tile.style.height = `${trail.height}px`;
  tile.textContent = trail.label;
  return tile;
}

function onDragStart(event, itemId) {
  if (!canDrag()) {
    event.preventDefault();
    return;
  }

  removeDragTrail();
  const isGold = itemId === "gold";
  const trail = makeTrailTileFromElement(event.target, isGold);
  event.target.parentElement.appendChild(trail);
  gameState.dragTrailEl = trail;

  event.dataTransfer.setData("text/plain", itemId);
  event.dataTransfer.effectAllowed = "move";
  requestAnimationFrame(() => {
    event.target.classList.add("dragging");
  });
}

function onDragEnd(event) {
  event.target.classList.remove("dragging");
  clearDropReady();
  removeDragTrail();
}

function applyMoveGlow(tile, untilTs) {
  const now = Date.now();
  if (!untilTs || untilTs <= now) return;
  tile.style.setProperty("--move-glow-ms", `${Math.max(120, untilTs - now)}ms`);
  tile.classList.add("just-moved");
}

function createWeightTile(weight, item) {
  const tile = document.createElement("button");
  tile.type = "button";
  tile.className = "tile weight-tile";
  tile.dataset.itemId = weight.id;
  tile.textContent = formatInt(weight.value);
  tile.title = formatInt(weight.value);

  tile.style.left = `${item.x}px`;
  tile.style.top = `${item.y}px`;
  tile.style.width = `${item.width}px`;
  tile.style.height = `${item.height}px`;

  tile.draggable = canDrag();
  tile.addEventListener("dragstart", (event) => onDragStart(event, weight.id));
  tile.addEventListener("dragend", onDragEnd);
  applyMoveGlow(tile, weight.highlightUntil);

  return tile;
}

function createGoldTile(item) {
  const tile = document.createElement("button");
  tile.type = "button";
  tile.className = "tile gold-tile";
  tile.dataset.itemId = "gold";
  tile.textContent = `Gold ${formatInt(gameState.goldWeight)}`;
  tile.title = `Gold ${formatInt(gameState.goldWeight)}`;

  tile.style.left = `${item.x}px`;
  tile.style.top = `${item.y}px`;
  tile.style.width = `${item.width}px`;
  tile.style.height = `${item.height}px`;

  tile.draggable = canDrag();
  tile.addEventListener("dragstart", (event) => onDragStart(event, "gold"));
  tile.addEventListener("dragend", onDragEnd);
  applyMoveGlow(tile, gameState.goldHighlightUntil);

  return tile;
}

function renderZone(fieldEl, zone, align) {
  fieldEl.innerHTML = "";

  if (gameState.autoTrail && gameState.autoTrail.zone === zone) {
    fieldEl.appendChild(buildStaticTrailTile(gameState.autoTrail));
  }

  const width = Math.max(44, fieldEl.clientWidth - 8);
  const fullHeight = Math.max(44, fieldEl.clientHeight - 8);
  const layoutHeight = zone === "tray" ? Math.max(44, Math.min(fullHeight, 134)) : fullHeight;
  const topOffset = zone === "tray" ? Math.max(0, Math.round((fullHeight - layoutHeight) / 2)) : 0;

  const descriptors = zoneDescriptors(zone);
  const layout = buildLayout(descriptors, width, layoutHeight, align);

  layout.forEach((item) => {
    const shifted = topOffset > 0 ? { ...item, y: item.y + topOffset } : item;
    if (item.descriptor.kind === "gold") {
      fieldEl.appendChild(createGoldTile(shifted));
      return;
    }

    fieldEl.appendChild(createWeightTile(item.descriptor.weight, shifted));
  });
}

function renderAllZones() {
  renderZone(els.leftField, "left", "bottom");
  renderZone(els.rightField, "right", "bottom");
  renderZone(els.trayField, "tray", "center");
}

function containerBounds() {
  const zoneHeight = els.scaleZone.clientHeight;
  const leftHeight = els.leftContainer.offsetHeight;

  const minTop = Math.round(zoneHeight * 0.08);
  const maxTop = zoneHeight - leftHeight - 8;
  const centerTop = clamp(Math.round(zoneHeight * 0.5 - leftHeight / 2), minTop, maxTop);
  const travel = Math.max(0, Math.min(centerTop - minTop, maxTop - centerTop));

  return { minTop, maxTop, centerTop, travel };
}

function maxSwingWeight() {
  return Math.max(1, (gameState.totalGoal || 0) + (gameState.goldWeight || 0));
}

function smoothStep(edge0, edge1, x) {
  if (edge1 <= edge0) return x >= edge1 ? 1 : 0;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function smallProfileWeight(maxSwing) {
  const low = Math.log10(100 + 1);
  const high = Math.log10(160000 + 1);
  const sx = Math.log10(maxSwing + 1);
  return 1 - smoothStep(low, high, sx);
}

function sliderGeometry() {
  const scaleRect = els.scaleZone.getBoundingClientRect();
  const trackRect = els.balanceSliderTrack.getBoundingClientRect();
  const axisRect = els.baseAxisV.getBoundingClientRect();
  if (trackRect.width <= 0 || scaleRect.width <= 0) return null;

  const toSliderX = (scaleX) => clamp(scaleRect.left + scaleX - trackRect.left, 0, trackRect.width);
  const axisX = axisRect.left - scaleRect.left + axisRect.width / 2;
  const axisSlider = toSliderX(axisX);
  const markerHalf = Math.max(1, els.balanceSliderMarker.offsetWidth / 2);

  const leftEdge = toSliderX(0) + 2;
  const rightEdge = toSliderX(scaleRect.width) - 2;
  const minSlider = Math.max(leftEdge, markerHalf + 1);
  const maxSlider = Math.min(rightEdge, trackRect.width - markerHalf - 1);
  const maxRange = Math.max(0, Math.min(axisSlider - minSlider, maxSlider - axisSlider));

  return {
    scaleRect,
    trackRect,
    axisX,
    axisSlider,
    minSlider,
    maxSlider,
    maxRange,
  };
}

function markerTargetOffset(diff, maxRange) {
  if (!diff || maxRange <= 0) return 0;

  const absDiff = Math.abs(diff);
  const sign = diff > 0 ? -1 : 1;
  const maxSwing = maxSwingWeight();
  const microPx = Math.min(absDiff, 3);

  // Big profile: keeps tiny-diff behavior stable for large max values.
  let bigPx = microPx;
  if (absDiff > 3) {
    const cap = Math.max(1, maxSwing - 3);
    const ratio = clamp((absDiff - 3) / cap, 0, 1);
    const curved = Math.pow(ratio, 0.68);
    bigPx = 3 + curved * Math.max(0, maxRange - 3);
  }

  // Small profile: visually full-amplitude response on low max rounds.
  let smallPx = 0;
  if (maxSwing > 0) {
    const smallRatio = clamp(absDiff / maxSwing, 0, 1);
    smallPx = Math.pow(smallRatio, 0.74) * maxRange;
  }

  const smallW = smallProfileWeight(maxSwing);
  const px = smallPx * smallW + bigPx * (1 - smallW);
  return sign * clamp(px, 0, maxRange);
}

function setMotionTargets(diff) {
  motionState.currentDiff = diff;
  if (!motionState.rafId) {
    motionState.lastTs = 0;
    motionState.rafId = requestAnimationFrame(stepMotion);
  }
}

function setGuideLine(el, x1, y, x2) {
  const left = Math.min(x1, x2);
  const width = Math.abs(x2 - x1);
  el.style.left = `${left}px`;
  el.style.top = `${y}px`;
  el.style.width = `${width}px`;
}

function decorativeVisorDivisions(absDiff) {
  if (absDiff <= REAL_VISOR_DIFF_LIMIT) return absDiff;
  const extra = absDiff - REAL_VISOR_DIFF_LIMIT;
  return REAL_VISOR_DIFF_LIMIT + Math.log10(extra + 1) * DECORATIVE_VISOR_COMPRESS;
}

function applyVisorTapeShift(shiftPx) {
  if (!els.balanceVisorTape) return;
  const shift = `${shiftPx.toFixed(2)}px`;
  els.balanceVisorTape.style.backgroundPosition = `${shift} 0px`;
}

function applyVisorZeroShift(offsetPx) {
  if (!els.balanceVisorZero) return;
  els.balanceVisorZero.style.transform = `translateX(calc(-50% + ${offsetPx.toFixed(2)}px))`;
}

function snapToVisorDivision(px) {
  if (!VISOR_DIVISION_PX) return px;
  return Math.round(px / VISOR_DIVISION_PX) * VISOR_DIVISION_PX;
}

function setVisorZeroVisible(visible) {
  if (!els.balanceVisorZero) return;
  els.balanceVisorZero.style.visibility = visible ? "visible" : "hidden";
}

function visorRealBlend(absDiff) {
  const blendOut = REAL_VISOR_DIFF_LIMIT + REAL_VISOR_BLEND_MARGIN;
  return 1 - smoothStep(REAL_VISOR_DIFF_LIMIT, blendOut, absDiff);
}

function updateVisor(step) {
  const follow = clamp(0.16 * step, 0.08, 0.42);
  motionState.visorValue += (motionState.currentDiff - motionState.visorValue) * follow;

  if (Math.abs(motionState.currentDiff - motionState.visorValue) < 0.05) {
    motionState.visorValue = motionState.currentDiff;
  }

  const realDiff = Math.round(motionState.currentDiff);
  const realMode = Math.abs(realDiff) <= REAL_VISOR_DIFF_LIMIT;
  const springDiff = motionState.visorValue;
  const absSpringDiff = Math.abs(springDiff);
  const worldLockedShift = -motionState.markerOffset;
  const magnifiedShift = -clamp(springDiff, -REAL_VISOR_DIFF_LIMIT, REAL_VISOR_DIFF_LIMIT) * VISOR_DIVISION_PX;
  const blend = visorRealBlend(absSpringDiff);
  motionState.visorTapeTarget = worldLockedShift * (1 - blend) + magnifiedShift * blend;

  const visorAcc = (motionState.visorTapeTarget - motionState.visorTapeShift) * VISOR_RULER_SPRING * 16;
  motionState.visorTapeVel =
    (motionState.visorTapeVel + visorAcc) * Math.pow(VISOR_RULER_DAMPING, step);
  motionState.visorTapeShift += motionState.visorTapeVel * step;

  if (realMode) {
    applyVisorTapeShift(snapToVisorDivision(motionState.visorTapeShift));
    applyVisorZeroShift(realDiff * VISOR_DIVISION_PX);
    setVisorZeroVisible(true);
  } else {
    applyVisorTapeShift(motionState.visorTapeShift);
    applyVisorZeroShift(motionState.visorTapeShift);
    setVisorZeroVisible(false);
  }
  if (els.balanceVisor) {
    els.balanceVisor.classList.toggle("is-decorative", !realMode);
  }
  els.balanceVisorValue.textContent = formatSigned(realDiff);
}

function updateBalanceSlider(baseX, markerOffset) {
  const geometry = sliderGeometry();
  if (!geometry) return;

  const axisSnap = Math.round(geometry.axisSlider * 2) / 2;
  const centered = Math.abs(markerOffset) < 0.08;
  const markerSlider = centered
    ? axisSnap
    : clamp(geometry.axisSlider + markerOffset, geometry.minSlider, geometry.maxSlider);

  const markerHeight = Math.max(34, Math.round(geometry.scaleRect.top - geometry.trackRect.top + 6));
  els.balanceSliderMarker.style.height = `${markerHeight}px`;
  els.balanceSliderMarker.style.top = "0px";
  els.balanceSliderMarker.style.left = `${markerSlider}px`;
}

function applyContainerLines() {
  const scaleRect = els.scaleZone.getBoundingClientRect();
  const axisRect = els.baseAxisV.getBoundingClientRect();
  const baseX = axisRect.left - scaleRect.left + axisRect.width / 2;

  const leftCx = els.leftContainer.offsetLeft + els.leftContainer.offsetWidth / 2;
  const rightCx = els.rightContainer.offsetLeft + els.rightContainer.offsetWidth / 2;
  const leftCy = motionState.leftTop + els.leftContainer.offsetHeight / 2;
  const rightCy = motionState.rightTop + els.rightContainer.offsetHeight / 2;

  const leftInnerX =
    els.leftContainer.offsetLeft + els.leftField.offsetLeft + els.leftField.offsetWidth;
  const rightInnerX =
    els.rightContainer.offsetLeft + els.rightField.offsetLeft;

  setGuideLine(els.leftGuideLine, leftInnerX, leftCy, baseX);
  setGuideLine(els.rightGuideLine, baseX, rightCy, rightInnerX);

  updateBalanceSlider(baseX, motionState.markerOffset);
}

function stepMotion(ts) {
  if (!motionState.lastTs) motionState.lastTs = ts;
  const dt = clamp(ts - motionState.lastTs, 8, 34);
  motionState.lastTs = ts;
  const step = dt / 16;

  const bounds = containerBounds();
  if (motionState.leftTop === 0 && motionState.rightTop === 0) {
    motionState.leftTop = bounds.centerTop;
    motionState.rightTop = bounds.centerTop;
  }

  const geometry = sliderGeometry();
  const maxRange = geometry ? geometry.maxRange : 0;
  motionState.markerTarget = markerTargetOffset(motionState.currentDiff, maxRange);

  const spring = 0.011 / SLOWDOWN;
  const damping = 0.895;
  const markerAcc = (motionState.markerTarget - motionState.markerOffset) * spring * dt;
  motionState.markerVel = (motionState.markerVel + markerAcc) * Math.pow(damping, step);
  motionState.markerOffset += motionState.markerVel * step;

  if (maxRange > 0) {
    motionState.markerOffset = clamp(motionState.markerOffset, -maxRange, maxRange);
  } else {
    motionState.markerOffset = 0;
  }

  const markerRatio = maxRange > 0 ? clamp(motionState.markerOffset / maxRange, -1, 1) : 0;
  const containerTravel = bounds.travel * 0.62;
  motionState.leftTop = clamp(
    bounds.centerTop - markerRatio * containerTravel,
    bounds.minTop,
    bounds.maxTop,
  );
  motionState.rightTop = clamp(
    bounds.centerTop + markerRatio * containerTravel,
    bounds.minTop,
    bounds.maxTop,
  );

  els.leftContainer.style.top = `${motionState.leftTop}px`;
  els.rightContainer.style.top = `${motionState.rightTop}px`;
  updateVisor(step);
  applyContainerLines();

  const done =
    Math.abs(motionState.markerTarget - motionState.markerOffset) < 0.06 &&
    Math.abs(motionState.markerVel) < 0.02 &&
    Math.abs(motionState.currentDiff - motionState.visorValue) < 0.35 &&
    Math.abs(motionState.visorTapeTarget - motionState.visorTapeShift) < 0.35 &&
    Math.abs(motionState.visorTapeVel) < 0.04;

  if (done) {
    motionState.markerOffset = motionState.markerTarget;
    motionState.markerVel = 0;
    motionState.visorValue = motionState.currentDiff;
    motionState.visorTapeShift = motionState.visorTapeTarget;
    motionState.visorTapeVel = 0;

    const settledRatio = maxRange > 0 ? clamp(motionState.markerOffset / maxRange, -1, 1) : 0;
    motionState.leftTop = clamp(
      bounds.centerTop - settledRatio * containerTravel,
      bounds.minTop,
      bounds.maxTop,
    );
    motionState.rightTop = clamp(
      bounds.centerTop + settledRatio * containerTravel,
      bounds.minTop,
      bounds.maxTop,
    );

    els.leftContainer.style.top = `${motionState.leftTop}px`;
    els.rightContainer.style.top = `${motionState.rightTop}px`;
    updateVisor(1);
    applyContainerLines();
    applyBalancedStateWhenLocked();

    motionState.rafId = 0;
    motionState.lastTs = 0;
    return;
  }

  motionState.rafId = requestAnimationFrame(stepMotion);
}

function stopContainerMotion() {
  if (motionState.rafId) {
    cancelAnimationFrame(motionState.rafId);
  }
  motionState.rafId = 0;
  motionState.lastTs = 0;
}

function resetContainerMotion() {
  motionState.leftTop = 0;
  motionState.rightTop = 0;
  motionState.markerOffset = 0;
  motionState.markerTarget = 0;
  motionState.markerVel = 0;
  motionState.visorValue = 0;
  motionState.visorTapeShift = 0;
  motionState.visorTapeVel = 0;
  motionState.visorTapeTarget = 0;
  motionState.currentDiff = 0;
  applyVisorTapeShift(0);
  applyVisorZeroShift(0);
  setVisorZeroVisible(true);
  if (els.balanceVisor) els.balanceVisor.classList.remove("is-decorative");
  if (els.balanceVisorValue) els.balanceVisorValue.textContent = "0";
}

function initVisorTape() {
  if (!els.balanceVisorTape || !els.balanceVisor) return;
  motionState.visorTapeShift = 0;
  motionState.visorTapeVel = 0;
  motionState.visorTapeTarget = 0;
  applyVisorTapeShift(0);
  applyVisorZeroShift(0);
  setVisorZeroVisible(true);
}

function triggerWinOverlay() {
  resetWinOverlay();

  els.winOverlay.hidden = false;
  els.winOverlay.classList.add("active");
  const cheers = ["Balanced!", "Great job!", "You did it!"];
  els.winFlash.textContent = cheers[randomInt(0, cheers.length - 1)];

  const colors = ["#ffd95f", "#61d7ff", "#7fff9a", "#ff8bd2", "#fff2a6"];
  for (let i = 0; i < 88; i += 1) {
    const piece = document.createElement("div");
    piece.className = "confetti-piece";
    piece.style.left = `${48 + Math.random() * 4}%`;
    piece.style.top = `${28 + Math.random() * 8}%`;
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    const angle = Math.random() * Math.PI * 2;
    const distance = 120 + Math.random() * 480;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance + 120;
    piece.style.setProperty("--dx", `${dx}px`);
    piece.style.setProperty("--dy", `${dy}px`);
    piece.style.setProperty("--rot", `${-540 + Math.random() * 1080}deg`);
    piece.style.setProperty("--dur", "3s");
    els.confettiLayer.appendChild(piece);
  }

  gameState.winTimer = setTimeout(() => {
    resetWinOverlay();
  }, 3200);
}

function markerLockedAtBalance() {
  return (
    motionState.currentDiff === 0 &&
    gameState.goldPosition !== "tray" &&
    Math.abs(motionState.markerOffset) < 0.1 &&
    Math.abs(motionState.markerTarget) < 0.1 &&
    Math.abs(motionState.markerVel) < 0.015
  );
}

function triggerBalancedNow() {
  if (gameState.gameWon) return;
  gameState.gameWon = true;
  gameState.balancePending = true;
  applyUiLockState();
  if (flowState.current === "game") renderAllZones();
  playBalancedSalute();
  setStatus("Perfect balance!", "success");
  triggerWinOverlay();
}

function applyBalancedStateWhenLocked() {
  if (!gameState.balancePending) return;
  if (!markerLockedAtBalance()) return;
  gameState.balancePending = false;
  applyUiLockState();
  if (flowState.current === "game") renderAllZones();
}

function updateBalance() {
  const { leftTotal, rightTotal } = getLoads();
  const diff = leftTotal - rightTotal;

  if (els.leftLoadValue) els.leftLoadValue.textContent = formatInt(leftTotal);
  if (els.rightLoadValue) els.rightLoadValue.textContent = formatInt(rightTotal);
  if (els.diffValue) els.diffValue.textContent = formatSigned(diff);

  setMotionTargets(diff);

  const candidate = diff === 0 && gameState.goldPosition !== "tray";
  if (candidate && !gameState.gameWon) {
    triggerBalancedNow();
  } else if (!candidate && gameState.gameWon) {
    gameState.gameWon = false;
    gameState.balancePending = false;
    applyUiLockState();
    if (flowState.current === "game") renderAllZones();
    clearStatus();
  }
}

function syncGameView() {
  if (flowState.current !== "game") return;
  updateVisorLockUI();
  updateSolverButtonLabel();
  renderAllZones();
  updateBalance();
}

function clearAutoTrail(itemId = null) {
  if (!gameState.autoTrail) return;
  if (itemId && gameState.autoTrail.itemId !== itemId) return;
  gameState.autoTrail = null;
}

function setAutoTrail(itemId, fromZone, sourceEl) {
  const zoneField = fieldByZone(fromZone);
  if (!zoneField) return;

  const fieldRect = zoneField.getBoundingClientRect();
  const tileRect = sourceEl.getBoundingClientRect();
  gameState.autoTrail = {
    itemId,
    zone: fromZone,
    left: tileRect.left - fieldRect.left,
    top: tileRect.top - fieldRect.top,
    width: tileRect.width,
    height: tileRect.height,
    label: sourceEl.textContent || "",
    isGold: itemId === "gold",
  };
}

function markItemLanded(itemId) {
  if (itemId === "gold") {
    gameState.goldHighlightUntil = Date.now() + MOVE_HIGHLIGHT_MS;
    return;
  }
  const weight = gameState.weights.find((item) => item.id === itemId);
  if (!weight) return;
  weight.highlightUntil = Date.now() + MOVE_HIGHLIGHT_MS;
}

function getItemZone(itemId) {
  if (itemId === "gold") return gameState.goldPosition;
  const weight = gameState.weights.find((item) => item.id === itemId);
  return weight ? weight.position : "tray";
}

function setItemZone(itemId, zone, options = {}) {
  const keepTrail = options.keepTrail === true;
  const skipHighlight = options.skipHighlight === true;
  const currentZone = getItemZone(itemId);
  const changed = currentZone !== zone;

  if (itemId === "gold") {
    gameState.goldPosition = zone;
  } else {
    const weight = gameState.weights.find((item) => item.id === itemId);
    if (!weight) return;
    weight.position = zone;
    weight.movedAt = ++gameState.moveSeq;
  }

  if (changed && !skipHighlight) {
    markItemLanded(itemId);
  }
  if (!keepTrail) {
    clearAutoTrail(itemId);
  }
  removeDragTrail();
}

function setupDropZone(zoneNode) {
  const zone = zoneNode.dataset.zone;

  zoneNode.addEventListener("dragover", (event) => {
    if (!canDrag()) return;
    event.preventDefault();
    zoneNode.classList.add("drop-ready");
  });

  zoneNode.addEventListener("dragleave", () => {
    zoneNode.classList.remove("drop-ready");
  });

  zoneNode.addEventListener("drop", (event) => {
    if (!canDrag()) return;
    event.preventDefault();
    clearDropReady();

    const itemId = event.dataTransfer.getData("text/plain");
    if (!itemId) return;

    setItemZone(itemId, zone);
    playDropBlup();
    syncGameView();
  });
}

function easing(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function bezierPoint(t, p0, p1, p2) {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
}

function totalSequenceMsForCount(count) {
  if (MAX_WEIGHT_COUNT <= 2) return MIN_SEQUENCE_MS;
  const ratio = clamp((count - 2) / (MAX_WEIGHT_COUNT - 2), 0, 1);
  return MIN_SEQUENCE_MS + ratio * (MAX_SEQUENCE_MS - MIN_SEQUENCE_MS);
}

function findTileByItemId(itemId) {
  return document.querySelector(`[data-item-id="${itemId}"]`);
}

async function animateItemMove(itemId, targetZone, durationMs, zIndex) {
  const startEl = findTileByItemId(itemId);
  if (!startEl) {
    setItemZone(itemId, targetZone);
    syncGameView();
    return;
  }

  const startRect = startEl.getBoundingClientRect();
  const startZone = getItemZone(itemId);
  setAutoTrail(itemId, startZone, startEl);

  setItemZone(itemId, targetZone, { keepTrail: true, skipHighlight: true });
  syncGameView();

  const endEl = findTileByItemId(itemId);
  if (!endEl) return;

  const endRect = endEl.getBoundingClientRect();
  endEl.style.visibility = "hidden";

  const ghost = startEl.cloneNode(true);
  ghost.classList.remove("dragging");
  ghost.classList.add("flying-tile");
  ghost.style.left = `${startRect.left}px`;
  ghost.style.top = `${startRect.top}px`;
  ghost.style.width = `${startRect.width}px`;
  ghost.style.height = `${startRect.height}px`;
  ghost.style.zIndex = String(8000 + zIndex);
  document.body.appendChild(ghost);

  const p0 = { x: startRect.left, y: startRect.top };
  const p2 = { x: endRect.left, y: endRect.top };
  const dx = p2.x - p0.x;
  const dy = p2.y - p0.y;

  const side = Math.random() < 0.5 ? -1 : 1;
  const cx = p0.x + dx * (0.3 + Math.random() * 0.45) + side * (16 + Math.random() * 72);
  const cy = p0.y + dy * (0.35 + Math.random() * 0.3) - (20 + Math.random() * 110);
  const p1 = { x: cx, y: cy };

  const w0 = startRect.width;
  const h0 = startRect.height;
  const w1 = endRect.width;
  const h1 = endRect.height;

  await new Promise((resolve) => {
    const startTime = performance.now();

    function tick(now) {
      const t = clamp((now - startTime) / durationMs, 0, 1);
      const e = easing(t);
      const point = bezierPoint(e, p0, p1, p2);

      ghost.style.left = `${point.x}px`;
      ghost.style.top = `${point.y}px`;
      ghost.style.width = `${w0 + (w1 - w0) * e}px`;
      ghost.style.height = `${h0 + (h1 - h0) * e}px`;

      if (t < 1) {
        requestAnimationFrame(tick);
        return;
      }

      resolve();
    }

    requestAnimationFrame(tick);
  });

  ghost.remove();
  clearAutoTrail(itemId);
  markItemLanded(itemId);
  syncGameView();
}

function openPayOverlay(kind) {
  payState.kind = kind;
  if (kind === "solver") {
    els.payStepLabel.textContent = "Solution";
    els.payTitle.textContent = "Unlock full solution?";
    els.payText.textContent = "One-time payment is $100. Continue?";
    els.payOverlay.hidden = false;
    return;
  }

  const price = formatMoney(hintPriceFor(gameState.totalGoal));
  els.payStepLabel.textContent = "Hint";
  els.payTitle.textContent = "Open visor hint?";
  els.payText.textContent = `This hint costs ${price}. Continue?`;
  els.payOverlay.hidden = false;
}

function closePayOverlay() {
  payState.kind = null;
  els.payOverlay.hidden = true;
}

function buildTargetMap(signedList) {
  const byValue = new Map();
  gameState.weights.forEach((weight) => {
    if (!byValue.has(weight.value)) byValue.set(weight.value, []);
    byValue.get(weight.value).push(weight);
  });

  const map = new Map();
  map.set("gold", "left");

  signedList.forEach((signedValue) => {
    const value = Math.abs(signedValue);
    const pool = byValue.get(value);
    if (!pool || pool.length === 0) return;
    const weight = pool.shift();
    map.set(weight.id, signedValue >= 0 ? "right" : "left");
  });

  gameState.weights.forEach((weight) => {
    if (!map.has(weight.id)) map.set(weight.id, "tray");
  });

  return map;
}

function setMovingLock(locked) {
  gameState.autoMoving = locked;
  applyUiLockState();
}

async function runHintAnimation() {
  if (!gameState.totalGoal || gameState.goldWeight === null) {
    setStatus("Start a round first.", "error");
    return;
  }

  const signed = checkAnswerList(gameState.answerValues, gameState.goldWeight);
  if (!signed) {
    setStatus("No hint found for this setup.", "error");
    return;
  }

  const targetMap = buildTargetMap(signed);
  const allIds = ["gold", ...gameState.weights.map((weight) => weight.id)];
  const moveIds = allIds.filter((itemId) => targetMap.get(itemId) !== getItemZone(itemId));

  setMovingLock(true);

  const sequenceMs = totalSequenceMsForCount(gameState.weights.length + 1);
  const perMove = moveIds.length > 0 ? Math.max(120, sequenceMs / moveIds.length) : 0;

  for (let i = 0; i < moveIds.length; i += 1) {
    const itemId = moveIds[i];
    const targetZone = targetMap.get(itemId);
    await animateItemMove(itemId, targetZone, perMove, i);
  }

  setMovingLock(false);
  setStatus("Hint placed all pieces!", "success");
  if (els.answerBox) {
    els.answerBox.hidden = true;
    els.answerBox.textContent = "";
  }
  syncGameView();
}

function onVisorHintClick() {
  if (!gameState.totalGoal || gameState.goldWeight === null) {
    setStatus("Start a round first.", "error");
    return;
  }
  if (uiLocked()) return;
  if (gameState.visorUnlocked) return;
  openPayOverlay("visor");
}

function onSolverClick() {
  if (!gameState.totalGoal || gameState.goldWeight === null) {
    setStatus("Start a round first.", "error");
    return;
  }
  if (uiLocked()) return;
  if (sessionState.solverUnlocked) {
    void runHintAnimation();
    return;
  }
  openPayOverlay("solver");
}

function setupEvents() {
  els.navBackBtn.addEventListener("click", handleBack);

  els.maxInput.addEventListener("input", () => {
    setMaxInputFormatted();
    updateMaxWarning();
    updateSingleNextButtons();
    els.maxError.textContent = "";
  });

  els.maxInput.addEventListener("blur", () => {
    setMaxInputFormatted();
    updateSingleNextButtons();
  });

  if (els.soundFabBtn) {
    els.soundFabBtn.addEventListener("click", () => {
      setSoundEnabled(!soundState.enabled);
      resumeAudioIfNeeded();
    });
  }
  if (els.randomFabBtn) {
    els.randomFabBtn.addEventListener("click", chooseRandomSetupAndPlay);
  }

  els.maxNextBtn.addEventListener("click", goNextFromMax);
  els.pickSelfBtn.addEventListener("click", () => {
    keyboardState.mode = 1;
    chooseGoldSelf();
  });
  els.pickAutoBtn.addEventListener("click", () => {
    keyboardState.mode = 0;
    chooseGoldAuto();
  });

  els.goldInput.addEventListener("input", () => {
    normalizeIntInput(els.goldInput, { min: 1, max: flowState.maxValue ?? MAX_WEIGHT });
    updateSingleNextButtons();
    els.goldSelfError.textContent = "";
  });

  els.goldSelfNextBtn.addEventListener("click", goNextFromGoldSelf);
  els.goldAutoNextBtn.addEventListener("click", goNextFromGoldAuto);

  els.playBtn.addEventListener("click", () => {
    keyboardState.ready = 1;
    playRound();
  });
  els.changeBtn.addEventListener("click", () => {
    keyboardState.ready = 0;
    changeFromReady();
  });

  els.reloadBtn.addEventListener("click", reloadToStart);
  els.solverBtn.addEventListener("click", onSolverClick);
  if (els.visorHintBtn) {
    els.visorHintBtn.addEventListener("click", onVisorHintClick);
  }

  els.payBackBtn.addEventListener("click", closePayOverlay);
  els.payNoBtn.addEventListener("click", closePayOverlay);
  els.payYesBtn.addEventListener("click", async () => {
    const payKind = payState.kind;
    closePayOverlay();
    if (payKind === "solver") {
      sessionState.solverUnlocked = true;
      updateSolverButtonLabel();
      await runHintAnimation();
      return;
    }

    gameState.visorUnlocked = true;
    updateVisorLockUI();
    setStatus("Visor hint unlocked.", "success");
  });

  setupDropZone(els.leftContainer);
  setupDropZone(els.rightContainer);
  setupDropZone(els.trayZone);

  document.addEventListener("pointerdown", () => {
    resumeAudioIfNeeded();
  });

  document.addEventListener("keydown", handleStartScreenKeys);

  window.addEventListener("resize", () => {
    initVisorTape();
    if (flowState.current === "game") {
      syncGameView();
    }
  });
}

function init() {
  initVisorTape();
  updateBackButton();
  updateMaxWarning();
  updateSingleNextButtons();
  updateSoundToggleLabel();
  updateSolverButtonLabel();
  updateVisorLockUI();
  if (els.devInfo) els.devInfo.textContent = "PROTSIUK DEVELOPMENT";
  clearStatus();
  showScreen("max");
  setupEvents();
}

init();
