const els = {
  limitInput: document.getElementById("limitInput"),
  customGoal: document.getElementById("customGoal"),
  checkInput: document.getElementById("checkInput"),
  checkBtn: document.getElementById("checkBtn"),
  generateBtn: document.getElementById("generateBtn"),
  goalValue: document.getElementById("goalValue"),
  weightsCount: document.getElementById("weightsCount"),
  weightsSum: document.getElementById("weightsSum"),
  weightsDiff: document.getElementById("weightsDiff"),
  weightsInputs: document.getElementById("weightsInputs"),
  status: document.getElementById("status"),
  answerBox: document.getElementById("answerBox"),
  weightsExplanation: document.getElementById("weightsExplanation"),
  miniWeights: document.getElementById("miniWeights"),
};

const MAX_GOAL = 1000000000;
const numberFormatter = new Intl.NumberFormat("en-US");
const goalLogic = window.WeightGameLogic;

if (!goalLogic) {
  throw new Error("weights-game.logic.js must load before weights-game.personal.js");
}

const {
  MAX_SCALED_GOAL: MAX_GOAL_SCALED,
  formatScaledValue,
  parseGoalInputText,
  parseSignedCheckInput,
  sanitizeDecimalText,
  resolveDecimalPointInsertion,
  resolveGoalSelection,
  stepDecimalText,
  totalWeightsList: goalTotalWeightsList,
  checkAnswerList: goalCheckAnswerList,
} = goalLogic;

const state = {
  goal: null,
  precision: 0,
  answer: [],
  isCorrect: false,
};

function formatNumber(value) {
  return numberFormatter.format(value);
}

function formatValue(value, precision = state.precision ?? 0) {
  return formatScaledValue(value, precision);
}

function parseDisplayedNumber(value) {
  const cleaned = String(value ?? "").replace(/[^\d]/g, "");
  if (cleaned === "") return NaN;
  return Number(cleaned);
}

function parseSignedDisplayedNumber(value) {
  const raw = String(value ?? "").trim();
  if (raw === "") return NaN;
  const cleaned = raw.replace(/[^\d-]/g, "");
  const signed = cleaned.startsWith("-")
    ? `-${cleaned.slice(1).replace(/-/g, "")}`
    : cleaned.replace(/-/g, "");
  if (signed === "" || signed === "-") return NaN;
  return Number(signed);
}

function configureNumericInput(input) {
  if (!input) return;
  input.inputMode = "decimal";
}

function countGroupingSeparatorsBefore(text, index) {
  return String(text ?? "")
    .slice(0, index)
    .split(",").length - 1;
}

function setDecimalEditingState(input, editing) {
  if (!input) return;

  if (editing) {
    input.dataset.decimalEditing = "true";
    const rules = getDecimalRulesForInput(input);
    const current = String(input.value ?? "");
    const raw = sanitizeDecimalText(current, rules);
    if (raw !== current) {
      const start = Number.isInteger(input.selectionStart) ? input.selectionStart : null;
      const end = Number.isInteger(input.selectionEnd) ? input.selectionEnd : null;
      input.value = raw;
      if (
        typeof input.setSelectionRange === "function" &&
        start !== null &&
        end !== null
      ) {
        const rawStart = start - countGroupingSeparatorsBefore(current, start);
        const rawEnd = end - countGroupingSeparatorsBefore(current, end);
        input.setSelectionRange(Math.max(0, rawStart), Math.max(0, rawEnd));
      }
    }
    return;
  }

  delete input.dataset.decimalEditing;
}

function ensureRawDecimalEditingState(input) {
  if (!input || input.dataset.decimalEditing !== "true") return;

  const current = String(input.value ?? "");
  if (current.includes(",")) {
    setDecimalEditingState(input, true);
  }
}

function getDecimalRulesForInput(input) {
  if (input === els.checkInput) {
    return {
      signed: true,
      maxFractionDigits: state.goal ? state.precision : Infinity,
    };
  }

  return {
    signed: false,
    maxFractionDigits: Infinity,
  };
}

function buildDecimalNextValue(input, insertion) {
  const current = String(input.value ?? "");
  const start = Number.isInteger(input.selectionStart) ? input.selectionStart : current.length;
  const end = Number.isInteger(input.selectionEnd) ? input.selectionEnd : current.length;
  return `${current.slice(0, start)}${insertion}${current.slice(end)}`;
}

function allowsDecimalInsertion(input, insertion) {
  const next = buildDecimalNextValue(input, insertion);
  const rules = getDecimalRulesForInput(input);
  return sanitizeDecimalText(next, rules) === next;
}

function insertDecimalText(input, insertion) {
  if (!allowsDecimalInsertion(input, insertion)) {
    return false;
  }

  const next = buildDecimalNextValue(input, insertion);
  if (next === String(input.value ?? "")) {
    return false;
  }

  input.value = next;
  input.dispatchEvent(new Event("input", { bubbles: true }));

  input.focus();
  if (typeof input.setSelectionRange === "function") {
    const end = input.value.length;
    input.setSelectionRange(end, end);
  }

  return true;
}

function normalizeLiveDecimalInput(input) {
  const rules = getDecimalRulesForInput(input);
  const sanitized = sanitizeDecimalText(input.value, rules);
  if (sanitized !== input.value) {
    input.value = sanitized;
  }
}

function stepDecimalInput(input, direction) {
  const rules = getDecimalRulesForInput(input);
  const current = String(input.value ?? "").trim();
  let next = "";

  if (!current) {
    if (direction > 0) {
      next = "1";
    } else if (rules.signed) {
      next = "-1";
    }
  } else {
    next = stepDecimalText(current, direction, rules);
  }

  if (next === String(input.value ?? "")) {
    return;
  }

  input.value = next;
  input.dataset.stepperDisplay = "true";
  try {
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus();
  } finally {
    delete input.dataset.stepperDisplay;
  }

  if (typeof input.setSelectionRange === "function") {
    const end = input.value.length;
    input.setSelectionRange(end, end);
  }
}

function handleDecimalFieldBeforeInput(input, event) {
  if (event.isComposing) return;
  if (event.inputType && event.inputType.startsWith("delete")) return;
  if (event.inputType === "historyUndo" || event.inputType === "historyRedo") return;

  ensureRawDecimalEditingState(input);

  const insertion = typeof event.data === "string" ? event.data : "";
  if (!insertion) return;

  if (!allowsDecimalInsertion(input, insertion)) {
    event.preventDefault();
  }
}

function setupDecimalField(input, { onInput, onBlur } = {}) {
  if (!input) return;

  configureNumericInput(input);
  input.addEventListener("focus", () => {
    if (input.dataset.stepperDisplay !== "true") {
      setDecimalEditingState(input, true);
    }
  });
  input.addEventListener("beforeinput", (event) => handleDecimalFieldBeforeInput(input, event));
  input.addEventListener("paste", (event) => {
    const text = event.clipboardData?.getData("text") ?? "";
    ensureRawDecimalEditingState(input);
    if (text && !allowsDecimalInsertion(input, text)) {
      event.preventDefault();
    }
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      stepDecimalInput(input, event.key === "ArrowUp" ? 1 : -1);
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    ensureRawDecimalEditingState(input);
    const decimalInsertion = resolveDecimalPointInsertion(event);
    if (decimalInsertion) {
      event.preventDefault();
      insertDecimalText(input, decimalInsertion);
      return;
    }
    if (event.key.length === 1 && !allowsDecimalInsertion(input, event.key)) {
      event.preventDefault();
    }
  });
  input.addEventListener("input", () => {
    if (input.dataset.stepperDisplay !== "true") {
      normalizeLiveDecimalInput(input);
    }
    if (onInput) onInput();
  });
  if (onBlur) {
    input.addEventListener("blur", () => {
      setDecimalEditingState(input, false);
      onBlur();
    });
  }
}

function syncStepperButtons() {
  document.querySelectorAll("[data-step-target]").forEach((button) => {
    const target = document.getElementById(button.dataset.stepTarget);
    button.disabled = !target || target.disabled;
  });
}

function setupDecimalSteppers() {
  document.querySelectorAll("[data-step-target]").forEach((button) => {
    button.addEventListener("mousedown", (event) => event.preventDefault());
    button.addEventListener("pointerdown", (event) => event.preventDefault());
    button.addEventListener("click", () => {
      const target = document.getElementById(button.dataset.stepTarget);
      if (!target || target.disabled) return;
      stepDecimalInput(target, button.dataset.stepDir === "down" ? -1 : 1);
    });
  });

  syncStepperButtons();
}

function setStatus(text, type = "") {
  els.status.textContent = text;
  els.status.className = `status ${type}`;
}

function clearStatus() {
  setStatus("", "");
}

function updateMaxWarning() {}

function updateCustomGoalPriorityUI() {}

function randomGoal(limit) {
  return Math.floor(Math.random() * limit) + 1;
}

function getCanonicalAnswer(goal) {
  return [...goalTotalWeightsList(goal)].sort((a, b) => a - b);
}

function getExplanationTarget() {
  return els.answerBox;
}

function clearExplanation() {
  const target = getExplanationTarget();
  if (!target) return;
  target.hidden = true;
  target.textContent = "";
  target.innerHTML = "";
}

function hasNumericContent(input) {
  return Boolean(input?.value.trim());
}

function syncGoalInputs(source) {
  if (source === "custom" && hasNumericContent(els.customGoal) && els.limitInput) {
    els.limitInput.value = "";
  }
  if (source === "limit" && hasNumericContent(els.limitInput) && els.customGoal) {
    els.customGoal.value = "";
  }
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
  if (check === 0) return [];
  if (check < 0) {
    const positive = checkAnswerList(list, Math.abs(check));
    if (!positive) return null;
    return positive.map((value) => -value);
  }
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

function renderWeightsInputs(valuesOrCount, { readOnly = false } = {}) {
  els.weightsInputs.innerHTML = "";
  const values = Array.isArray(valuesOrCount)
    ? valuesOrCount
    : Array.from({ length: valuesOrCount }, () => "");
  const inputs = [];
  for (let i = 0; i < values.length; i += 1) {
    const input = document.createElement("input");
    input.type = "text";
    input.min = "1";
    input.step = "1";
    input.inputMode = "numeric";
    input.max = String(state.goal ?? MAX_GOAL);
    input.placeholder = `Weight ${i + 1}`;
    input.readOnly = readOnly;
    if (!readOnly) {
      input.addEventListener("input", () =>
        normalizeIntInput(input, { min: 1, max: state.goal })
      );
      input.addEventListener("input", handleWeightsInput);
    }
    if (values[i] !== "") {
      input.value = formatValue(values[i]);
      input.dataset.weight = String(values[i]);
    }
    inputs.push(input);
    els.weightsInputs.appendChild(input);
  }
  return inputs;
}

function normalizeIntInput(input, { min, max }) {
  if (input.value === "") return;
  const cleaned = String(input.value).replace(/[^\d]/g, "");
  input.value = cleaned;
  if (cleaned === "") return;
  let value = Number(cleaned);
  if (!Number.isFinite(value)) return;
  if (typeof min === "number") value = Math.max(min, value);
  if (typeof max === "number") value = Math.min(max, value);
  input.value = input.type === "number" ? String(value) : formatNumber(value);
}

function normalizeSignedIntInput(input, { min, max }) {
  if (input.value === "") return;
  const cleaned = String(input.value).replace(/[^\d-]/g, "");
  const signed = cleaned.startsWith("-")
    ? `-${cleaned.slice(1).replace(/-/g, "")}`
    : cleaned.replace(/-/g, "");
  input.value = signed;
  if (signed === "" || signed === "-") return;
  let value = Number(signed);
  if (!Number.isFinite(value)) return;
  if (typeof min === "number") value = Math.max(min, value);
  if (typeof max === "number") value = Math.min(max, value);
  input.value = input.type === "number" ? String(value) : formatNumber(value);
}

function getEnteredWeights() {
  const values = [];
  const inputs = els.weightsInputs.querySelectorAll("input");
  inputs.forEach((input) => {
    const value = parseDisplayedNumber(input.value);
    if (Number.isFinite(value)) {
      values.push(value);
    }
  });
  return values;
}

function handleWeightsInput() {
  syncWeightDatasets();
  const entered = getEnteredWeights();
  const sum = entered.reduce((acc, v) => acc + v, 0);
  els.weightsSum.textContent = formatNumber(sum);
  els.weightsSum.classList.remove("delta-ok", "delta-low", "delta-high");
  if (els.weightsDiff) {
    els.weightsDiff.classList.remove("delta-ok", "delta-low", "delta-high");
  }
  clearCheckHighlights();

  if (!state.goal) return;

  const diff = sum - state.goal;
  const diffAbs = Math.abs(diff);
  if (diff === 0) {
    if (els.weightsDiff) {
      els.weightsDiff.textContent = formatNumber(0);
      els.weightsDiff.className = "value delta-ok";
    }
    els.weightsSum.classList.add("delta-ok");
  } else if (diff < 0) {
    if (els.weightsDiff) {
      els.weightsDiff.textContent = `missing ${formatNumber(diffAbs)}`;
      els.weightsDiff.className = "value delta-low";
    }
    els.weightsSum.classList.add("delta-low");
  } else {
    if (els.weightsDiff) {
      els.weightsDiff.textContent = `extra ${formatNumber(diffAbs)}`;
      els.weightsDiff.className = "value delta-high";
    }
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

  clearExplanation();
}

function updateWeightsSummary(values) {
  const total = values.reduce((acc, value) => acc + value, 0);
  const diff = total - state.goal;
  els.weightsCount.textContent = formatNumber(values.length);
  els.weightsSum.textContent = formatValue(total);
  els.weightsSum.classList.remove("delta-ok", "delta-low", "delta-high");

  if (diff === 0) {
    if (els.weightsDiff) {
      els.weightsDiff.textContent = formatValue(0);
      els.weightsDiff.className = "value delta-ok";
    }
    els.weightsSum.classList.add("delta-ok");
  } else if (diff < 0) {
    if (els.weightsDiff) {
      els.weightsDiff.textContent = `missing ${formatValue(Math.abs(diff))}`;
      els.weightsDiff.className = "value delta-low";
    }
    els.weightsSum.classList.add("delta-low");
  } else {
    if (els.weightsDiff) {
      els.weightsDiff.textContent = `extra ${formatValue(Math.abs(diff))}`;
      els.weightsDiff.className = "value delta-high";
    }
    els.weightsSum.classList.add("delta-high");
  }
}

function describeCheckResult(result) {
  const add = [];
  const subtract = [];
  const usedCounts = new Map();

  result.forEach((value) => {
    const absolute = Math.abs(value);
    if (value >= 0) {
      add.push(absolute);
    } else {
      subtract.push(absolute);
    }
    usedCounts.set(absolute, (usedCounts.get(absolute) || 0) + 1);
  });

  const unused = [];
  state.answer.forEach((value) => {
    const used = usedCounts.get(value) || 0;
    if (used > 0) {
      usedCounts.set(value, used - 1);
    } else {
      unused.push(value);
    }
  });

  add.sort((a, b) => a - b);
  subtract.sort((a, b) => a - b);
  unused.sort((a, b) => a - b);

  return { add, subtract, unused };
}

function formatWeightList(values) {
  return values.length ? values.map((value) => formatValue(value)).join(", ") : "none";
}

function renderCheckExplanation(result, check) {
  const target = getExplanationTarget();
  if (!target) return;

  const { add, subtract, unused } = describeCheckResult(result);
  target.hidden = false;
  target.innerHTML = [
    `<div><strong>Formula:</strong> ${renderFormula(result, check)}</div>`,
    `<div><strong>Add:</strong> ${formatWeightList(add)}</div>`,
    `<div><strong>Subtract:</strong> ${formatWeightList(subtract)}</div>`,
    `<div><strong>Unused:</strong> ${formatWeightList(unused)}</div>`,
  ].join('');
}

function normalizeGoalField(input) {
  if (!input) return null;
  setDecimalEditingState(input, false);
  const parsed = parseGoalInputText(input.value);
  if (!parsed.ok) return parsed;
  input.value = parsed.display;
  return parsed;
}

function normalizeCheckField(input) {
  if (!input || !state.goal || !Number.isInteger(state.precision)) return null;
  setDecimalEditingState(input, false);
  const parsed = parseSignedCheckInput(input.value, {
    scaled: state.goal,
    precision: state.precision,
  });
  if (!parsed.ok) return parsed;
  input.value = parsed.display;
  return parsed;
}

function resetCheckerStateForGenerate() {
  els.checkInput.value = "";
  els.checkInput.disabled = false;
  els.checkBtn.disabled = false;
  clearExplanation();
  hideMiniWeights();
  clearCheckHighlights();
  state.isCorrect = false;
}

function generateGame() {
  resetCheckerStateForGenerate();

  const resolved = resolveGoalSelection({
    limitRaw: els.limitInput.value,
    customRaw: els.customGoal.value,
    rng: (from, to) => randomGoal(to - from + 1) + from - 1,
  });

  if (!resolved.ok) {
    setStatus(resolved.message || "Enter a random window or type a custom goal.", "error");
    return;
  }

  const goalSpec = resolved.goal;
  state.goal = goalSpec.scaled;
  state.precision = goalSpec.precision;
  state.answer = getCanonicalAnswer(state.goal);

  syncGoalInputs(resolved.source);
  normalizeGoalField(resolved.source === "custom" ? els.customGoal : els.limitInput);
  els.goalValue.textContent = goalSpec.display;
  renderWeightsInputs(state.answer, { readOnly: true });
  updateWeightsSummary(state.answer);
  state.isCorrect = true;
  syncWeightDatasets();
  setStatus("", "");
  syncStepperButtons();
}

els.generateBtn.addEventListener("click", generateGame);
setupDecimalField(els.limitInput, {
  onInput: () => {
    syncGoalInputs("limit");
    updateMaxWarning();
    clearStatus();
  },
  onBlur: () => {
    normalizeGoalField(els.limitInput);
    updateMaxWarning();
  },
});
setupDecimalField(els.customGoal, {
  onInput: () => {
    syncGoalInputs("custom");
    updateCustomGoalPriorityUI();
    clearStatus();
  },
  onBlur: () => {
    normalizeGoalField(els.customGoal);
    updateCustomGoalPriorityUI();
  },
});
setupDecimalField(els.checkInput, {
  onInput: () => {
    clearStatus();
  },
  onBlur: () => {
    normalizeCheckField(els.checkInput);
  },
});
setupDecimalSteppers();

els.checkBtn.addEventListener("click", () => {
  if (!state.goal || !state.answer.length) {
    setStatus("Generate a goal first.", "error");
    return;
  }
  const parsed = parseSignedCheckInput(els.checkInput.value, {
    scaled: state.goal,
    precision: state.precision,
  });
  if (!parsed.ok) {
    setStatus(parsed.message, "error");
    return;
  }
  els.checkInput.value = parsed.display;
  const check = parsed.scaled;
  const result = goalCheckAnswerList(state.answer, check);
  if (!result) {
    setStatus("No solution found. Check the input.", "error");
    return;
  }
  const ordered = orderByEntered(result);
  renderCheckExplanation(ordered, check);
  renderMiniWeights(state.answer);
  syncWeightDatasets();
  highlightCheckResult(ordered);
  setStatus("", "");
});

function clearCheckHighlights() {
  const items = [
    ...els.weightsInputs.querySelectorAll("input"),
    ...els.miniWeights.querySelectorAll(".mini-weight"),
  ];
  items.forEach((item) => {
    item.classList.remove("pos", "neg", "unused");
    delete item.dataset.checkRole;
  });
}

function applyCheckRole(item, role) {
  item.classList.remove("pos", "neg", "unused");
  if (role === "add") {
    item.classList.add("pos");
  } else if (role === "subtract") {
    item.classList.add("neg");
  } else {
    item.classList.add("unused");
  }
  item.dataset.checkRole = role;
}

function highlightCheckResultInItems(items, result) {
  const byValue = new Map();
  items.forEach((item, idx) => {
    const value = Number(item.dataset.weight);
    if (!Number.isFinite(value)) return;
    if (!byValue.has(value)) byValue.set(value, []);
    byValue.get(value).push(idx);
    applyCheckRole(item, "unused");
  });

  result.forEach((signed) => {
    const value = Math.abs(signed);
    const indices = byValue.get(value);
    if (!indices || indices.length === 0) return;
    const idx = indices.shift();
    applyCheckRole(items[idx], signed >= 0 ? "add" : "subtract");
  });
}

function highlightCheckResult(result) {
  clearCheckHighlights();
  highlightCheckResultInItems(
    Array.from(els.weightsInputs.querySelectorAll("input")),
    result
  );
  highlightCheckResultInItems(
    Array.from(els.miniWeights.querySelectorAll(".mini-weight")),
    result
  );
}

function syncWeightDatasets() {
  const inputs = els.weightsInputs.querySelectorAll("input");
  inputs.forEach((input, idx) => {
    const value = state.answer[idx];
    if (Number.isSafeInteger(value)) {
      input.dataset.weight = String(value);
    } else {
      delete input.dataset.weight;
    }
  });
}

function renderMiniWeights(values) {
  const inputs = Array.from(els.weightsInputs.querySelectorAll("input"));
  const ordered = values.length
    ? values
    : inputs.map((i) => Number(i.dataset.weight));
  els.miniWeights.innerHTML = "";
  ordered.forEach((value) => {
    if (!Number.isFinite(value)) return;
    const item = document.createElement("div");
    item.className = "mini-weight";
    item.dataset.weight = String(value);
    item.textContent = formatValue(value);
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
  const entered = inputs.map((i) => Number(i.dataset.weight));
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
  if (!list.length) {
    return target === 0
      ? `${formatValue(0)} = ${formatValue(0)}`
      : formatValue(target);
  }
  const parts = list.map((value, idx) => {
    if (idx === 0) return formatValue(value);
    return value >= 0
      ? `+ ${formatValue(value)}`
      : `- ${formatValue(Math.abs(value))}`;
  });
  return `${parts.join(" ")} = ${formatValue(target)}`;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    els,
    state,
    generateGame,
    normalizeGoalField,
    resetCheckerStateForGenerate,
    clearCheckHighlights,
    clearExplanation,
    hideMiniWeights,
  };
}
