(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    root.WeightGameLogic = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  const MAX_SCALED_GOAL = 1_000_000_000;
  const numberFormatter = new Intl.NumberFormat("en-US");

  function formatScaledValue(scaledValue, precision, { preserveTrailingZeros = false } = {}) {
    if (!Number.isSafeInteger(scaledValue) || !Number.isInteger(precision) || precision < 0) {
      return "";
    }

    const sign = scaledValue < 0 ? "-" : "";
    let digits = String(Math.abs(scaledValue));

    if (precision === 0) {
      return `${sign}${numberFormatter.format(Number(digits))}`;
    }

    if (digits.length <= precision) {
      digits = digits.padStart(precision + 1, "0");
    }

    const wholeDigits = digits.slice(0, digits.length - precision) || "0";
    const fracDigits = preserveTrailingZeros
      ? digits.slice(-precision)
      : digits.slice(-precision).replace(/0+$/, "");
    const whole = numberFormatter.format(Number(wholeDigits));
    return fracDigits ? `${sign}${whole}.${fracDigits}` : `${sign}${whole}`;
  }

  function buildFailure(message, code) {
    return {
      ok: false,
      code,
      message,
      scaled: NaN,
      precision: NaN,
      display: "",
      raw: "",
    };
  }

  function normalizeDecimalText(raw, { signed }) {
    const text = String(raw ?? "").trim();
    if (!text) {
      return buildFailure("Enter a number.", "empty");
    }

    if (text.includes(",")) {
      return buildFailure("Use a dot as the decimal separator, not a comma.", "comma");
    }

    if (/[eE]/.test(text)) {
      return buildFailure("Scientific notation is not allowed. Use plain digits and a dot.", "scientific");
    }

    let body = text;
    let sign = "";
    if (body[0] === "+" || body[0] === "-") {
      sign = body[0];
      body = body.slice(1);
    }

    if (!signed && sign === "-") {
      return buildFailure("Goal must be positive.", "negative");
    }

    if (!body || !/^\d+(?:\.\d+)?$/.test(body)) {
      return buildFailure("Enter a plain decimal number like 54.5.", "invalid");
    }

    const [wholeRaw, fracRaw = ""] = body.split(".");
    const whole = wholeRaw.replace(/^0+(?=\d)/, "") || "0";
    const frac = fracRaw.replace(/0+$/, "");
    const precision = frac.length;
    const scaledText = `${whole}${frac}`;
    const scaled = Number(scaledText);

    if (!Number.isSafeInteger(scaled)) {
      return buildFailure("That value is too large to use safely.", "unsafe");
    }

    if (scaled < 0 || scaled > MAX_SCALED_GOAL) {
      return buildFailure(`Maximum allowed is ${numberFormatter.format(MAX_SCALED_GOAL)}.`, "too-large");
    }

    const display = formatScaledValue(scaled, precision);
    return {
      ok: true,
      code: "ok",
      message: "",
      scaled: sign === "-" ? -scaled : scaled,
      precision,
      hasDecimalPoint: body.includes("."),
      display: sign === "-" && scaled !== 0 ? `-${display}` : display,
      raw: text,
    };
  }

  function sanitizeDecimalText(raw, { signed = false, maxFractionDigits = Infinity } = {}) {
    const text = String(raw ?? "");
    let cleaned = "";
    let sawDot = false;
    let sawMinus = false;
    let fractionDigits = 0;
    const hasFractionLimit = Number.isFinite(maxFractionDigits) && maxFractionDigits >= 0;

    for (const char of text) {
      if (char >= "0" && char <= "9") {
        if (sawDot && hasFractionLimit && fractionDigits >= maxFractionDigits) {
          continue;
        }
        cleaned += char;
        if (sawDot) {
          fractionDigits += 1;
        }
        continue;
      }

      if (char === ".") {
        if (sawDot) continue;
        if (hasFractionLimit && maxFractionDigits === 0) continue;
        cleaned += char;
        sawDot = true;
        continue;
      }

      if (char === "-" && signed && !sawMinus && cleaned.length === 0) {
        cleaned += char;
        sawMinus = true;
      }
    }

    return cleaned;
  }

  function resolveDecimalPointInsertion({ code } = {}) {
    return code === "Period" || code === "NumpadDecimal" ? "." : "";
  }

  function parseStepDecimalText(raw, { signed = false } = {}) {
    const cleaned = sanitizeDecimalText(raw, { signed, maxFractionDigits: Infinity });
    if (!cleaned || cleaned === "-" || cleaned === "." || cleaned === "-.") {
      return null;
    }

    let body = cleaned;
    let sign = 1;
    if (body[0] === "-") {
      sign = -1;
      body = body.slice(1);
    }

    const [wholeRaw = "0", fracRaw = ""] = body.split(".");
    const whole = wholeRaw.replace(/^0+(?=\d)/, "") || "0";
    const precision = fracRaw.length;
    const digits = `${whole}${fracRaw}`;
    const scaled = Number(digits);

    if (!Number.isSafeInteger(scaled)) {
      return null;
    }

    return {
      scaled: sign * scaled,
      precision,
    };
  }

  function stepDecimalText(raw, direction, { signed = false } = {}) {
    const parsed = parseStepDecimalText(raw, { signed });
    if (!parsed || !Number.isFinite(direction) || direction === 0) {
      return sanitizeDecimalText(raw, { signed, maxFractionDigits: Infinity });
    }

    let nextScaled = parsed.scaled + Math.sign(direction);
    if (!signed && nextScaled < 1) {
      nextScaled = 1;
    }

    return formatScaledValue(nextScaled, parsed.precision, {
      preserveTrailingZeros: parsed.precision > 0,
    });
  }

  function parsePositiveGoalInput(raw) {
    const parsed = normalizeDecimalText(raw, { signed: false });
    if (!parsed.ok) return parsed;
    if (parsed.scaled < 1) {
      return buildFailure("Goal must be greater than 0.", "zero");
    }
    return parsed;
  }

  function parseGoalInputText(raw) {
    const parsed = parsePositiveGoalInput(raw);
    if (parsed.ok) {
      return parsed;
    }

    const text = String(raw ?? "").trim();
    if (!text.includes(",")) {
      return parsed;
    }

    const match = text.match(/^([+-]?)(\d{1,3}(?:,\d{3})*|\d+)(?:\.(\d+))?$/);
    if (!match) {
      return parsed;
    }

    const [, sign, whole, frac = ""] = match;
    const canonical = `${sign}${whole.replace(/,/g, "")}${frac ? `.${frac}` : ""}`;
    return parsePositiveGoalInput(canonical);
  }

  function parseAppGroupedDecimalText(raw, { signed = false } = {}) {
    const text = String(raw ?? "").trim();
    const match = text.match(/^([+-]?)(\d{1,3}(?:,\d{3})*|\d+)(?:\.(\d+))?$/);
    if (!match) {
      return null;
    }

    const [, sign, whole, frac = ""] = match;
    const canonical = `${sign}${whole.replace(/,/g, "")}${frac ? `.${frac}` : ""}`;
    const parsed = normalizeDecimalText(canonical, { signed });
    return parsed.ok ? parsed : null;
  }

  function parseSignedCheckInput(raw, goalSpec) {
    let parsed = normalizeDecimalText(raw, { signed: true });
    if (!parsed.ok && parsed.code === "comma") {
      const grouped = parseAppGroupedDecimalText(raw, { signed: true });
      if (grouped) {
        parsed = grouped;
      }
    }
    if (!parsed.ok) return parsed;

    const goalPrecision = goalSpec?.precision;
    const goalScaled = goalSpec?.scaled;
    if (!Number.isInteger(goalPrecision) || goalPrecision < 0 || !Number.isSafeInteger(goalScaled)) {
      return buildFailure("Generate a goal first.", "no-goal");
    }

    if (goalPrecision === 0 && parsed.hasDecimalPoint) {
      return buildFailure("This goal is whole-number only, so checker decimals are not allowed.", "precision");
    }

    if (parsed.precision > goalPrecision) {
      if (goalPrecision === 0) {
        return buildFailure("This goal is whole-number only, so checker decimals are not allowed.", "precision");
      }
      return buildFailure(
        `This checker is more precise than the goal. It allows at most ${goalPrecision} decimal place${goalPrecision === 1 ? "" : "s"}.`,
        "precision"
      );
    }

    const sign = parsed.scaled < 0 ? -1 : 1;
    const absScaled = Math.abs(parsed.scaled);
    const padding = goalPrecision - parsed.precision;
    const scaledWithinGoal = Number(`${absScaled}${"0".repeat(padding)}`);

    if (!Number.isSafeInteger(scaledWithinGoal)) {
      return buildFailure("That check value is too large to use safely.", "unsafe");
    }

    if (scaledWithinGoal > goalScaled) {
      return buildFailure(
        `Check number must be between ${formatScaledValue(-goalScaled, goalPrecision)} and ${formatScaledValue(goalScaled, goalPrecision)}.`,
        "range"
      );
    }

    return {
      ok: true,
      code: "ok",
      message: "",
      scaled: sign * scaledWithinGoal,
      precision: goalPrecision,
      display:
        sign < 0 && scaledWithinGoal !== 0
          ? `-${formatScaledValue(scaledWithinGoal, goalPrecision)}`
          : formatScaledValue(scaledWithinGoal, goalPrecision),
      raw: parsed.raw,
    };
  }

  function randomInt(fromInclusive, toInclusive) {
    return Math.floor(Math.random() * (toInclusive - fromInclusive + 1)) + fromInclusive;
  }

  function resolveGoalSelection({ limitRaw, customRaw, rng = randomInt } = {}) {
    const customText = String(customRaw ?? "").trim();
    if (customText) {
      const custom = parseGoalInputText(customText);
      if (!custom.ok) return { ok: false, source: "custom", ...custom };
      return {
        ok: true,
        source: "custom",
        goal: custom,
      };
    }

    const limitText = String(limitRaw ?? "").trim();
    if (!limitText) {
      return buildFailure("Enter a random window or type a custom goal.", "empty-limit");
    }

    const limit = parseGoalInputText(limitText);
    if (!limit.ok) return { ok: false, source: "limit", ...limit };

    const goalScaled = rng(1, limit.scaled);
    if (!Number.isSafeInteger(goalScaled) || goalScaled < 1 || goalScaled > limit.scaled) {
      return buildFailure("Random goal generation failed.", "random");
    }

    return {
      ok: true,
      source: "random",
      goal: {
        ok: true,
        code: "ok",
        message: "",
        scaled: goalScaled,
        precision: limit.precision,
        display: formatScaledValue(goalScaled, limit.precision),
        raw: String(goalScaled),
      },
    };
  }

  function totalWeightsList(goalScaled) {
    if (!Number.isSafeInteger(goalScaled) || goalScaled < 1 || goalScaled > MAX_SCALED_GOAL) {
      throw new RangeError("Goal must be a safe integer between 1 and 1,000,000,000.");
    }

    let goalTemp = goalScaled;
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
    if (sum < goalScaled) {
      list.unshift(1);
    }

    let i = 0;
    while (Math.abs(goalScaled - list.reduce((acc, value) => acc + value, 0)) > 0) {
      const idx = list.length - 1 - i;
      list[idx] = list[idx] - 1;
      i += 1;
    }

    return list;
  }

  function checkAnswerList(list, checkScaled) {
    if (checkScaled === 0) return [];
    if (checkScaled < 0) {
      const positive = checkAnswerList(list, Math.abs(checkScaled));
      if (!positive) return null;
      return positive.map((value) => -value);
    }

    const total = list.reduce((acc, value) => acc + value, 0);
    if (checkScaled > total) return null;

    let short = shortList(list, checkScaled);
    const answer = [];
    let target = checkScaled;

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

  function shortList(list, checkScaled) {
    const short = [];
    let temp = 0;
    let curr = 0;

    for (let i = 0; i < list.length; i += 1) {
      if (temp < checkScaled) {
        temp += list[i];
        curr = i;
      }
    }

    for (let i = 0; i <= curr; i += 1) {
      short.push(list[i]);
    }

    return short;
  }

  return {
    MAX_SCALED_GOAL,
    formatScaledValue,
    parseGoalInputText,
    parsePositiveGoalInput,
    parseSignedCheckInput,
    sanitizeDecimalText,
    resolveDecimalPointInsertion,
    stepDecimalText,
    resolveGoalSelection,
    totalWeightsList,
    checkAnswerList,
  };
});
