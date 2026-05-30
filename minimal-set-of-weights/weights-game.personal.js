const els = {
  limitInput: document.getElementById("limitInput"),
  customGoal: document.getElementById("customGoal"),
  checkInput: document.getElementById("checkInput"),
  checkBtn: document.getElementById("checkBtn"),
  giveUpBtn: document.getElementById("giveUpBtn"),
  generateBtn: document.getElementById("generateBtn"),
  goalValue: document.getElementById("goalValue"),
  weightsCount: document.getElementById("weightsCount"),
  weightsSum: document.getElementById("weightsSum"),
  weightsDiff: document.getElementById("weightsDiff"),
  weightsInputs: document.getElementById("weightsInputs"),
  status: document.getElementById("status"),
  answerBox: document.getElementById("answerBox"),
  miniWeights: document.getElementById("miniWeights"),
  calcDisplay: document.getElementById("calcDisplay"),
  calcBackBtn: document.getElementById("calcBackBtn"),
  calcGrid: document.querySelector(".calc-grid"),
};

const MAX_GOAL = 1000000000;

const state = {
  goal: null,
  answer: [],
  isCorrect: false,
};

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
  const sum = list.reduce((acc, v) => acc + v, 0);
  if (sum < goal) {
    list.unshift(1);
  }
  let i = 0;
  while (Math.abs(goal - list.reduce((acc, v) => acc + v, 0)) > 0) {
    const idx = list.length - 1 - i;
    list[idx] = list[idx] - 1;
    i += 1;
  }
  return list;
}

function formatNumber(value) {
  return String(value);
}

function setStatus(text, type = "") {
  els.status.textContent = text;
  els.status.className = `status ${type}`;
}

function randomGoal(limit) {
  return Math.floor(Math.random() * limit) + 1;
}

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
  const total = list.reduce((acc, v) => acc + v, 0);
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

function shuffle(array) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function renderWeightsInputs(count) {
  els.weightsInputs.innerHTML = "";
  const inputs = [];
  for (let i = 0; i < count; i += 1) {
    const input = document.createElement("input");
    input.type = "number";
    input.min = "1";
    input.step = "1";
    input.inputMode = "numeric";
    input.placeholder = `Weight ${i + 1}`;
    input.addEventListener("input", () =>
      normalizeIntInput(input, { min: 1, max: state.goal })
    );
    input.addEventListener("input", handleWeightsInput);
    inputs.push(input);
    els.weightsInputs.appendChild(input);
  }
  return inputs;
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

function getEnteredWeights() {
  const values = [];
  const inputs = els.weightsInputs.querySelectorAll("input");
  inputs.forEach((input) => {
    const value = Number(input.value);
    if (Number.isFinite(value) && input.value !== "") {
      values.push(value);
    }
  });
  return values;
}

function handleWeightsInput() {
  syncWeightDatasets();
  const entered = getEnteredWeights();
  const sum = entered.reduce((acc, v) => acc + v, 0);
  els.weightsSum.textContent = String(sum);
  els.weightsSum.classList.remove("delta-ok", "delta-low", "delta-high");
  clearCheckHighlights();

  if (!state.goal) return;

  const diff = sum - state.goal;
  const diffAbs = Math.abs(diff);
  if (diff === 0) {
    els.weightsDiff.textContent = "0";
    els.weightsDiff.className = "value delta-ok";
    els.weightsSum.classList.add("delta-ok");
  } else if (diff < 0) {
    els.weightsDiff.textContent = `missing ${diffAbs}`;
    els.weightsDiff.className = "value delta-low";
    els.weightsSum.classList.add("delta-low");
  } else {
    els.weightsDiff.textContent = `extra ${diffAbs}`;
    els.weightsDiff.className = "value delta-high";
    els.weightsSum.classList.add("delta-high");
  }

  const inputs = els.weightsInputs.querySelectorAll("input");
  const allFilled = Array.from(inputs).every((input) => input.value !== "");

  if (!allFilled) {
    setStatus("Fill all weights. Use the difference hint.", "");
    return;
  }

  const target = [...state.answer].sort((a, b) => a - b);
  const candidate = [...entered].sort((a, b) => a - b);

  const isMatch =
    target.length === candidate.length &&
    target.every((value, idx) => value === candidate[idx]);

  state.isCorrect = isMatch;

  if (isMatch) {
    setStatus("Success! The set of weights is correct.", "success");
    renderMiniWeights(entered);
  } else {
    setStatus("Not yet. Try again.", "error");
    hideMiniWeights();
  }

  els.answerBox.hidden = true;
  els.answerBox.textContent = "";
}

function generateGame() {
  const custom = Number(els.customGoal.value);
  if (Number.isFinite(custom) && custom >= 1) {
    if (custom > MAX_GOAL) {
      setStatus(`Maximum allowed is ${formatNumber(MAX_GOAL)}.`, "error");
      return;
    }
    state.goal = Math.floor(custom);
  } else {
    const limit = Number(els.limitInput.value);
    if (!Number.isFinite(limit) || limit < 1) {
      setStatus("Enter a random window or type a custom goal.", "error");
      return;
    }
    if (limit > MAX_GOAL) {
      setStatus(`Maximum allowed is ${formatNumber(MAX_GOAL)}.`, "error");
      return;
    }
    state.goal = randomGoal(Math.floor(limit));
  }
  state.answer = totalWeightsList(state.goal);

  els.goalValue.textContent = formatNumber(state.goal);
  els.weightsCount.textContent = String(state.answer.length);
  els.weightsSum.textContent = "0";
  els.weightsSum.classList.remove("delta-ok", "delta-low", "delta-high");
  els.weightsDiff.textContent = `missing ${formatNumber(state.goal)}`;
  els.weightsDiff.className = "value delta-low";
  renderWeightsInputs(state.answer.length);
  els.answerBox.hidden = true;
  els.answerBox.textContent = "";
  els.checkInput.value = "";
  els.checkInput.max = String(state.goal);
  els.checkInput.disabled = false;
  els.checkBtn.disabled = false;
  state.isCorrect = false;
  hideMiniWeights();
  syncWeightDatasets();
  clearCheckHighlights();
  setStatus("Enter the weights. Order does not matter.", "");
}

const calcState = {
  display: "0",
  first: null,
  op: null,
  waiting: false,
};

function updateCalcDisplay() {
  els.calcDisplay.value = calcState.display;
}

function sanitizeCalcValue(raw) {
  let value = String(raw ?? "")
    .replace(/,/g, ".")
    .replace(/\s+/g, "");
  if (!value) return "0";

  let sign = "";
  if (value.startsWith("-")) {
    sign = "-";
    value = value.slice(1);
  }

  value = value.replace(/[^0-9.]/g, "");
  const dotIdx = value.indexOf(".");
  if (dotIdx !== -1) {
    value = `${value.slice(0, dotIdx + 1)}${value.slice(dotIdx + 1).replace(/\./g, "")}`;
  }

  if (value === "") return "0";
  if (value.startsWith(".")) value = `0${value}`;

  const normalized = `${sign}${value}`;
  if (normalized === "-" || normalized === "-0") return "0";
  return normalized;
}

function syncCalcFromDisplay() {
  calcState.display = sanitizeCalcValue(els.calcDisplay.value);
  calcState.waiting = false;
  updateCalcDisplay();
}

function inputDigit(digit) {
  if (calcState.waiting) {
    calcState.display = digit;
    calcState.waiting = false;
  } else if (calcState.display === "-0") {
    calcState.display = `-${digit}`;
  } else {
    calcState.display =
      calcState.display === "0" ? digit : calcState.display + digit;
  }
  updateCalcDisplay();
}

function inputDot() {
  if (calcState.waiting) {
    calcState.display = "0.";
    calcState.waiting = false;
  } else if (!calcState.display.includes(".")) {
    calcState.display += ".";
  }
  updateCalcDisplay();
}

function clearCalc() {
  calcState.display = "0";
  calcState.first = null;
  calcState.op = null;
  calcState.waiting = false;
  updateCalcDisplay();
}

function backspaceCalc() {
  calcState.waiting = false;
  if (calcState.display.length <= 1) {
    calcState.display = "0";
  } else {
    const next = calcState.display.slice(0, -1);
    calcState.display = next === "" || next === "-" || next === "-0" ? "0" : next;
  }
  updateCalcDisplay();
}

function toggleSign() {
  if (calcState.display === "0") return;
  calcState.display =
    calcState.display[0] === "-"
      ? calcState.display.slice(1)
      : `-${calcState.display}`;
  updateCalcDisplay();
}

function percent() {
  const value = parseFloat(calcState.display);
  if (!Number.isFinite(value)) return;
  calcState.display = String(value / 100);
  updateCalcDisplay();
}

function performOperation(nextOp) {
  const value = parseFloat(calcState.display);
  if (!Number.isFinite(value)) return;

  if (calcState.first === null) {
    calcState.first = value;
  } else if (calcState.op && !calcState.waiting) {
    const result = calculate(calcState.first, value, calcState.op);
    calcState.first = result;
    calcState.display = String(result);
  }

  calcState.op = nextOp;
  calcState.waiting = true;
  updateCalcDisplay();
}

function calculate(a, b, op) {
  if (op === "+") return a + b;
  if (op === "-") return a - b;
  if (op === "*") return a * b;
  if (op === "/") return b === 0 ? 0 : a / b;
  return b;
}

function handleEquals() {
  const value = parseFloat(calcState.display);
  if (!Number.isFinite(value) || calcState.op === null) return;
  const result = calculate(calcState.first ?? value, value, calcState.op);
  calcState.display = String(result);
  calcState.first = null;
  calcState.op = null;
  calcState.waiting = false;
  updateCalcDisplay();
}

els.generateBtn.addEventListener("click", generateGame);
els.limitInput.addEventListener("input", () =>
  normalizeIntInput(els.limitInput, { min: 1, max: MAX_GOAL })
);
els.customGoal.addEventListener("input", () =>
  normalizeIntInput(els.customGoal, { min: 1, max: MAX_GOAL })
);
els.checkInput.addEventListener("input", () =>
  normalizeIntInput(els.checkInput, { min: 1, max: state.goal })
);
els.giveUpBtn.addEventListener("click", () => {
  if (!state.goal || !state.answer.length) {
    setStatus("Generate a goal first.", "error");
    return;
  }

  const randomized = shuffle(state.answer);
  const inputs = Array.from(els.weightsInputs.querySelectorAll("input"));
  inputs.forEach((input, idx) => {
    input.value = randomized[idx] ? String(randomized[idx]) : "";
  });
  handleWeightsInput();
  renderMiniWeights(randomized);
  setStatus("Answer shown in random order.", "success");
});


els.checkBtn.addEventListener("click", () => {
  if (!state.goal || !state.answer.length) {
    setStatus("Generate a goal first.", "error");
    return;
  }
  const inputs = Array.from(els.weightsInputs.querySelectorAll("input"));
  const allFilled = inputs.every((input) => input.value !== "");
  if (!allFilled) {
    setStatus("Fill in all weights first.", "error");
    return;
  }
  if (!state.isCorrect) {
    setStatus("Enter the correct weights first.", "error");
    return;
  }
  const check = Number(els.checkInput.value);
  if (!Number.isFinite(check) || check < 1) {
    setStatus("Enter a valid number to check.", "error");
    return;
  }
  if (check > state.goal) {
    setStatus("Check number must be <= goal.", "error");
    return;
  }
  const result = checkAnswerList(state.answer, check);
  if (!result) {
    setStatus("No solution found. Check the input.", "error");
    return;
  }
  const ordered = orderByEntered(result);
  els.answerBox.hidden = false;
  els.answerBox.innerHTML = `Solution: ${renderFormula(ordered, check)}`;
  syncWeightDatasets();
  highlightCheckResult(ordered);
  setStatus("", "");
});

els.calcGrid.addEventListener("click", (event) => {
  const btn = event.target.closest("button");
  if (!btn) return;

  if (btn.dataset.digit) {
    inputDigit(btn.dataset.digit);
  } else if (btn.dataset.action === "dot") {
    inputDot();
  } else if (btn.dataset.action === "clear") {
    clearCalc();
  } else if (btn.dataset.action === "sign") {
    toggleSign();
  } else if (btn.dataset.action === "percent") {
    percent();
  } else if (btn.dataset.action === "equals") {
    handleEquals();
  } else if (btn.dataset.op) {
    performOperation(btn.dataset.op);
  }
});
els.calcBackBtn.addEventListener("click", backspaceCalc);
els.calcDisplay.addEventListener("input", syncCalcFromDisplay);
els.calcDisplay.addEventListener("paste", () => {
  requestAnimationFrame(syncCalcFromDisplay);
});

function clearCheckHighlights() {
  const items = els.miniWeights.querySelectorAll(".mini-weight");
  items.forEach((item) => {
    item.classList.remove("pos", "neg");
  });
}

function highlightCheckResult(result) {
  clearCheckHighlights();
  const items = Array.from(els.miniWeights.querySelectorAll(".mini-weight"));
  const byValue = new Map();
  items.forEach((item, idx) => {
    const value = Number(item.dataset.weight);
    if (!Number.isFinite(value)) return;
    if (!byValue.has(value)) byValue.set(value, []);
    byValue.get(value).push(idx);
  });

  result.forEach((signed) => {
    const value = Math.abs(signed);
    const indices = byValue.get(value);
    if (!indices || indices.length === 0) return;
    const idx = indices.shift();
    const item = items[idx];
    item.classList.add(signed >= 0 ? "pos" : "neg");
  });
}

function syncWeightDatasets() {
  const inputs = els.weightsInputs.querySelectorAll("input");
  inputs.forEach((input) => {
    const value = Number(input.value);
    if (Number.isFinite(value)) {
      input.dataset.weight = String(value);
    } else {
      delete input.dataset.weight;
    }
  });
}

function renderMiniWeights(values) {
  const inputs = Array.from(els.weightsInputs.querySelectorAll("input"));
  const ordered = values.length ? values : inputs.map((i) => Number(i.value));
  els.miniWeights.innerHTML = "";
  ordered.forEach((value) => {
    if (!Number.isFinite(value)) return;
    const item = document.createElement("div");
    item.className = "mini-weight";
    item.dataset.weight = String(value);
    item.textContent = String(value);
    els.miniWeights.appendChild(item);
  });
  els.miniWeights.hidden = ordered.length === 0;
}

function hideMiniWeights() {
  els.miniWeights.innerHTML = "";
  els.miniWeights.hidden = true;
}

function orderByEntered(result) {
  const inputs = Array.from(els.weightsInputs.querySelectorAll("input"));
  const entered = inputs.map((i) => Number(i.value));
  const pool = result.slice();
  const ordered = [];
  entered.forEach((v) => {
    if (!Number.isFinite(v)) return;
    const idx = pool.findIndex((s) => Math.abs(s) === v);
    if (idx != -1) {
      ordered.push(pool[idx]);
      pool.splice(idx, 1);
    }
  });
  return ordered;
}

function renderFormula(list, target) {
  if (!list.length) return target.toString();
  const parts = list.map((value, idx) => {
    if (idx === 0) return String(value);
    return value >= 0 ? `+ ${value}` : `- ${Math.abs(value)}`;
  });
  return `${parts.join(' ')} = ${target}`;
}
