const { suggest, isUnsure } = Lipi.createConverter(WORDS);

const $ = (selector) => document.querySelector(selector);
const input = $("#input");
const output = $("#output");
const choices = $("#choices");

const load = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const save = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked: carry on without it */ }
};

// Manglish word -> the Malayalam the person picked for it last time
const picked = new Map(load("lipi-picked", []));
const convert = (word) => picked.get(word) ?? suggest(word)[0];
const needsCheck = (word) => !picked.has(word) && isUnsure(word);

let undo = null;
function say(message, undoAction = null) {
  $("#status span").textContent = message;
  undo = undoAction;
  $("#undo").hidden = !undoAction;
}

function render() {
  closeChoices();

  // The brackets keep the spaces between words.
  const parts = input.value.split(/([A-Za-z~]+[^A-Za-z~\s]*)/);
  output.replaceChildren(...parts.map((part, i) => {
    if (i % 2 === 0) return document.createTextNode(part);
    const [, typed, punctuation] = part.match(/^([A-Za-z~]+)(.*)$/);
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = convert(typed);
    button.dataset.word = typed;
    button.classList.toggle("check", needsCheck(typed));
    button.setAttribute("aria-haspopup", "true");
    const group = document.createElement("span"); // keeps a full stop on the same line as its word
    group.append(button, punctuation);
    return group;
  }));

  const empty = !input.value.trim();
  const unsure = output.querySelectorAll(".check").length;
  $("#to-check").textContent = unsure ? `${unsure} ${unsure === 1 ? "word" : "words"} to check` : "";
  $("#result").classList.toggle("empty", empty);
  $("#examples").hidden = !empty;
  $("#clear").hidden = empty;
  $("#whatsapp").href = `https://wa.me/?text=${encodeURIComponent(output.textContent)}`;

  fitInput();
  save("lipi-text", input.value);
}

// Grow with the text instead of scrolling inside a small box.
function fitInput() {
  input.style.height = "auto";
  input.style.height = `${input.scrollHeight}px`;
}

function setText(text) {
  input.value = text;
  render();
}

// Word choices

let openWord = null;

function closeChoices() {
  openWord?.classList.remove("open");
  openWord = null;
  choices.hidden = true;
}

function openChoices(wordButton) {
  closeChoices();
  openWord = wordButton;
  wordButton.classList.add("open");
  const { word } = wordButton.dataset;
  const current = convert(word);

  choices.replaceChildren(...[...new Set([current, ...suggest(word)])].map((option) => {
    const button = document.createElement("button");
    button.type = "button";
    button.lang = "ml";
    button.textContent = option;
    button.setAttribute("aria-pressed", option === current);
    button.addEventListener("click", () => choose(word, option));
    return button;
  }));
  const help = document.createElement("p");
  help.textContent = "Not here? Retype it using the exact letters below.";
  choices.append(help);
  choices.hidden = false;
  placeChoices();
  choices.querySelector("button").focus({ preventScroll: true });
  choices.scrollIntoView({ block: "nearest" });
}

// Sit just under the word, without running off the side of the panel.
function placeChoices() {
  const panel = $("#result").getBoundingClientRect();
  const at = openWord.getBoundingClientRect();
  const left = Math.min(at.left - panel.left, panel.width - choices.offsetWidth - 12);
  choices.style.left = `${Math.max(12, left)}px`;
  choices.style.top = `${at.bottom - panel.top + 4}px`;
}

function choose(word, option) {
  const at = [...output.querySelectorAll("button")].indexOf(openWord);
  const before = picked.get(word);
  picked.set(word, option);
  save("lipi-picked", [...picked]);
  render();
  output.querySelectorAll("button")[at].focus();

  say(`"${word}" will be ${option} from now on.`, () => {
    if (before) picked.set(word, before);
    else picked.delete(word);
    save("lipi-picked", [...picked]);
    render();
  });
}

output.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button === openWord) closeChoices();
  else openChoices(button);
});

document.addEventListener("pointerdown", (event) => {
  if (openWord && !choices.contains(event.target) && !output.contains(event.target)) closeChoices();
});

$("#result").addEventListener("keydown", (event) => {
  if (!openWord) return;
  if (event.key === "Escape") {
    const word = openWord;
    closeChoices();
    word.focus();
  }
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (step) {
    event.preventDefault();
    const options = [...choices.querySelectorAll("button")];
    options.at((options.indexOf(document.activeElement) + step) % options.length).focus();
  }
});

// Buttons

$("#examples").addEventListener("click", (event) => {
  if (event.target.matches("button")) {
    setText(event.target.textContent);
    input.focus();
  }
});

$("#clear").addEventListener("click", () => {
  const text = input.value;
  setText("");
  input.focus();
  say("Cleared.", () => setText(text));
});

$("#undo").addEventListener("click", () => {
  undo?.();
  say("");
  input.focus();
});

$("#copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(output.textContent);
    say("Copied.");
  } catch {
    say("Your browser blocked copying. Use Send on WhatsApp instead.");
  }
});

// Letter keys

const LETTERS = ["aa", "ee", "oo", "E", "O", "n", "N", "l", "L", "r", "R", "zh", "t", "tt", "T", "D", "th", "d", "dh", "nt", "ng", "nj", "sh", "S"];
$("#chart").append(...LETTERS.map((spelling) => {
  const key = document.createElement("button");
  const letter = document.createElement("span");
  key.type = "button";
  key.dataset.spelling = spelling;
  letter.lang = "ml";
  letter.textContent = Lipi.transliterate(/^[aeiou]/i.test(spelling) ? spelling : `${spelling}a`);
  key.append(letter, spelling);
  return key;
}));

$("#chart").addEventListener("click", (event) => {
  const key = event.target.closest("button");
  if (!key) return;
  input.setRangeText(key.dataset.spelling, input.selectionStart, input.selectionEnd, "end");
  input.focus();
  say("");
  render();
});

input.addEventListener("input", () => {
  say("");
  render();
});
// A phone's keyboard closing counts as a resize, so the choices have to stay open here.
window.addEventListener("resize", () => {
  fitInput();
  if (openWord) placeChoices();
});

input.value = load("lipi-text", "");
input.setSelectionRange(input.value.length, input.value.length);
render();
document.fonts?.ready.then(render);
