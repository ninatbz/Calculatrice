class Calculator {
  constructor(expressionEl, resultEl) {
    this.expressionEl = expressionEl;
    this.resultEl = resultEl;
    this.reset();
  }

  reset() {
    this.previous = null;      // valeur en attente
    this.operator = null;      // opérateur en attente
    this.current = "0";        // saisie en cours
    this.justEvaluated = false; // vrai juste après un "="
    this.error = false;
    this.updateDisplay();
  }

  inputDigit(digit) {
    if (this.error) this.reset();

    if (this.justEvaluated) {
      // une nouvelle saisie après "=" repart de zéro
      this.current = "0";
      this.previous = null;
      this.operator = null;
      this.justEvaluated = false;
    }

    if (this.current === "0") {
      this.current = digit;
    } else {
      if (this.current.replace("-", "").replace(".", "").length >= 15) return;
      this.current += digit;
    }
    this.updateDisplay();
  }

  inputDecimal() {
    if (this.error) this.reset();

    if (this.justEvaluated) {
      this.current = "0";
      this.previous = null;
      this.operator = null;
      this.justEvaluated = false;
    }

    if (!this.current.includes(".")) {
      this.current += ".";
    }
    this.updateDisplay();
  }

  chooseOperator(op) {
    if (this.error) return;

    if (this.operator !== null && !this.justEvaluated) {
      this.evaluate();
    }

    this.previous = this.current;
    this.operator = op;
    this.current = "0";
    this.justEvaluated = false;
    this.updateDisplay();
  }

  percent() {
    if (this.error) return;
    const value = parseFloat(this.current);
    if (isNaN(value)) return;

    if (this.previous !== null && this.operator) {
      // pourcentage relatif à la valeur précédente (ex: 200 + 10% => 20)
      const base = parseFloat(this.previous);
      this.current = this.trim(base * (value / 100));
    } else {
      this.current = this.trim(value / 100);
    }
    this.updateDisplay();
  }

  backspace() {
    if (this.error) {
      this.reset();
      return;
    }
    if (this.justEvaluated) return;

    if (this.current.length <= 1 || (this.current.length === 2 && this.current.startsWith("-"))) {
      this.current = "0";
    } else {
      this.current = this.current.slice(0, -1);
    }
    this.updateDisplay();
  }

  evaluate() {
    if (this.operator === null || this.previous === null) return;

    const a = parseFloat(this.previous);
    const b = parseFloat(this.current);
    let result;

    switch (this.operator) {
      case "+":
        result = a + b;
        break;
      case "−":
        result = a - b;
        break;
      case "×":
        result = a * b;
        break;
      case "÷":
        if (b === 0) {
          this.showError("Division par zéro");
          return;
        }
        result = a / b;
        break;
      default:
        return;
    }

    this.expressionEl.textContent = `${this.trim(a)} ${this.operator} ${this.trim(b)} =`;
    this.current = this.trim(result);
    this.previous = null;
    this.operator = null;
    this.justEvaluated = true;
    this.updateDisplay(true);
  }

  showError(message) {
    this.error = true;
    this.resultEl.textContent = message;
    this.resultEl.classList.add("is-error");
    this.expressionEl.textContent = "\u00A0";
    this.previous = null;
    this.operator = null;
    this.current = "0";
  }

  trim(number) {
    if (!isFinite(number)) return "Erreur";
    // arrondi pour éviter les erreurs de virgule flottante, puis nettoie les zéros inutiles
    const rounded = Math.round((number + Number.EPSILON) * 1e10) / 1e10;
    return rounded.toString();
  }

  formatForDisplay(value) {
    if (value === "Erreur") return value;
    const [intPart, decPart] = value.split(".");
    const negative = intPart.startsWith("-");
    const digits = negative ? intPart.slice(1) : intPart;
    const withSeparators = digits.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");
    const formattedInt = (negative ? "-" : "") + withSeparators;
    return decPart !== undefined ? `${formattedInt},${decPart}` : formattedInt;
  }

  updateDisplay(skipExpression = false) {
    this.resultEl.classList.remove("is-error");

    if (!skipExpression) {
      if (this.operator && this.previous !== null) {
        this.expressionEl.textContent = `${this.formatForDisplay(this.previous)} ${this.operator}`;
      } else {
        this.expressionEl.textContent = "\u00A0";
      }
    }

    this.resultEl.textContent = this.formatForDisplay(this.current);
  }
}

// ---------------------------------------------------------------------------
// Connexion à l'interface
// ---------------------------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
  const expressionEl = document.getElementById("expression");
  const resultEl = document.getElementById("result");
  const displayEl = document.querySelector(".display");
  const keys = document.querySelectorAll(".key");

  const calc = new Calculator(expressionEl, resultEl);

  function flashDisplay() {
    displayEl.classList.add("is-active");
    clearTimeout(flashDisplay._t);
    flashDisplay._t = setTimeout(() => displayEl.classList.remove("is-active"), 250);
  }

  function handleAction(button) {
    const action = button.dataset.action;
    const value = button.dataset.value;

    switch (action) {
      case "number":
        calc.inputDigit(value);
        break;
      case "decimal":
        calc.inputDecimal();
        break;
      case "operator":
        calc.chooseOperator(value);
        flashDisplay();
        break;
      case "percent":
        calc.percent();
        break;
      case "clear":
        calc.reset();
        break;
      case "backspace":
        calc.backspace();
        break;
      case "equals":
        calc.evaluate();
        flashDisplay();
        break;
    }

    updateOperatorHighlight();
  }

  function updateOperatorHighlight() {
    keys.forEach((k) => k.classList.remove("is-selected"));
    if (calc.operator && !calc.justEvaluated) {
      const active = document.querySelector(`.key--op[data-value="${calc.operator}"]`);
      if (active) active.classList.add("is-selected");
    }
  }

  // --- Souris / tactile ---------------------------------------------------
  keys.forEach((button) => {
    button.addEventListener("click", () => handleAction(button));
  });

  // --- Clavier --------------------------------------------------------------
  const keyMap = new Map();
  keys.forEach((button) => {
    const k = button.dataset.key;
    if (k) keyMap.set(k.toLowerCase(), button);
  });

  window.addEventListener("keydown", (e) => {
    let mappedKey = e.key.toLowerCase();

    // normalisation de quelques touches
    if (mappedKey === "escape") mappedKey = "c";
    if (mappedKey === ",") mappedKey = ".";
    if (mappedKey === "=") mappedKey = "enter";

    const button = keyMap.get(mappedKey);
    if (!button) return;

    e.preventDefault();
    handleAction(button);

    button.classList.add("is-pressed", "is-kbd-lit");
    setTimeout(() => button.classList.remove("is-pressed"), 100);
    setTimeout(() => button.classList.remove("is-kbd-lit"), 220);
  });
});