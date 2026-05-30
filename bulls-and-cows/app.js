const TOTAL_DIGITS = 4;

const state = {
  candidates: [],
  step: 1,
  currentGuess: "",
  locked: false,
};

const els = {
  step: document.getElementById("step"),
  guess: document.getElementById("guess"),
  remaining: document.getElementById("remaining"),
  form: document.getElementById("answerForm"),
  input: document.getElementById("answerInput"),
  message: document.getElementById("message"),
  log: document.getElementById("log"),
  nextBtn: document.getElementById("nextBtn"),
  resetBtn: document.getElementById("resetBtn"),
};

function generateAll() {
  const digits = "0123456789".split("");
  const results = [];

  for (let a = 0; a < digits.length; a += 1) {
    for (let b = 0; b < digits.length; b += 1) {
      if (b === a) continue;
      for (let c = 0; c < digits.length; c += 1) {
        if (c === a || c === b) continue;
        for (let d = 0; d < digits.length; d += 1) {
          if (d === a || d === b || d === c) continue;
          results.push(`${digits[a]}${digits[b]}${digits[c]}${digits[d]}`);
        }
      }
    }
  }

  return results;
}

function score(guess, secret) {
  let x = 0;
  let y = 0;
  for (let i = 0; i < TOTAL_DIGITS; i += 1) {
    if (secret.includes(guess[i])) x += 1;
    if (secret[i] === guess[i]) y += 1;
  }
  return [x, y];
}

function filterCandidates(candidates, guess, x, y) {
  return candidates.filter((s) => {
    const [sx, sy] = score(guess, s);
    return sx === x && sy === y;
  });
}

function render() {
  els.step.textContent = String(state.step);
  els.guess.textContent = state.currentGuess || "----";
  els.remaining.textContent = String(state.candidates.length);
  els.nextBtn.disabled = state.locked || state.candidates.length <= 1;
  els.input.disabled = state.locked;
}

function pushLog(guess, x, y, remaining) {
  const item = document.createElement("div");
  item.className = "log-item";
  item.innerHTML = `
    <strong>Ход ${state.step} — ${guess}</strong>
    <span>X:Y = ${x}:${y}</span>
    <span>Осталось: ${remaining}</span>
  `;
  els.log.prepend(item);
}

function setMessage(text, type = "") {
  els.message.textContent = text;
  els.message.className = `message ${type}`;
}

function parseAnswer(value) {
  const cleaned = value.replace(/\s+/g, "");
  const parts = cleaned.split(":");
  if (parts.length !== 2) return null;
  const x = Number(parts[0]);
  const y = Number(parts[1]);
  if (!Number.isInteger(x) || !Number.isInteger(y)) return null;
  if (x < 0 || y < 0 || x > TOTAL_DIGITS || y > TOTAL_DIGITS) return null;
  if (y > x) return null;
  return [x, y];
}

function nextGuess() {
  state.currentGuess = state.candidates[0] || "";
  render();
}

function startGame() {
  state.candidates = generateAll();
  state.step = 1;
  state.currentGuess = "";
  state.locked = false;
  els.log.innerHTML = "";
  setMessage("Игра началась. Загадай число и дай первый ответ.", "");
  nextGuess();
  els.input.value = "";
  els.input.focus();
}

function handleAnswerSubmit(event) {
  event.preventDefault();
  if (state.locked) return;

  const parsed = parseAnswer(els.input.value);
  if (!parsed) {
    setMessage("Неверный формат. Используй X:Y, например 2:1.", "error");
    return;
  }

  const [x, y] = parsed;
  const prevCount = state.candidates.length;
  state.candidates = filterCandidates(state.candidates, state.currentGuess, x, y);

  pushLog(state.currentGuess, x, y, state.candidates.length);
  state.step += 1;
  els.input.value = "";

  if (state.candidates.length === 0) {
    setMessage("Противоречие в ответах. Проверь прошлые ответы.", "error");
    state.locked = true;
    render();
    return;
  }

  if (state.candidates.length === 1) {
    state.currentGuess = state.candidates[0];
    setMessage(`Число найдено: ${state.currentGuess}`, "success");
    state.locked = true;
    render();
    return;
  }

  if (state.candidates.length === prevCount) {
    setMessage("Ответ принят. Вариантов не убавилось — проверь внимательнее.", "");
  } else {
    setMessage("Ответ принят. Жду следующий ход.", "");
  }

  nextGuess();
}

function handleNext() {
  if (state.locked || state.candidates.length <= 1) return;
  setMessage("Готов к следующему ответу.", "");
  nextGuess();
}

els.form.addEventListener("submit", handleAnswerSubmit);
els.nextBtn.addEventListener("click", handleNext);
els.resetBtn.addEventListener("click", startGame);

startGame();
