const { suggest, isUnsure } = Lipi.createConverter(WORDS);
const { translate, sizeOf, keyOf, LIMIT } = Lipi.english;

const byId = (id) => document.getElementById(id);
const input = byId("input");
const output = byId("output");
const choices = byId("choices");
const result = byId("result");

const load = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
};
const save = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked: carry on without it */ }
};

function make(tag, className, text = "", lang = "") {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    if (tag === "button") element.type = "button";
    if (lang) element.lang = lang;
    return element;
}

// modes start

const MODES = {
    manglish: {
        label: "Manglish",
        placeholder: "Type it like you text it",
        examples: ["sukhamano?", "njan veettil undu", "naale kaanaam"],
    },
    english: {
        label: "English",
        placeholder: "Type in English",
        examples: ["I’ll be ten minutes late", "Are you coming tomorrow?", "Call me when you reach home"],
    },
};

const texts = { manglish: load("lipi-text", ""), english: load("lipi-english", "") };
let mode = location.hash === "#english" ? "english" : location.hash === "#manglish" ? "manglish" : load("lipi-mode", "manglish");
if (!MODES[mode]) mode = "manglish";

function setMode(next) {
    mode = next;
    save("lipi-mode", mode);
    history.replaceState(null, "", "#" + mode);
    showMode();
    input.focus();
}

function showMode() {
    const { label, placeholder, examples } = MODES[mode];
    const english = mode === "english";

    document.querySelectorAll(".mode-button").forEach((button) => {
        button.setAttribute("aria-pressed", button.dataset.mode === mode);
    });
    byId("input-label").textContent = label;
    input.placeholder = placeholder;
    input.spellcheck = english;
    input.setAttribute("autocapitalize", english ? "sentences" : "none");
    input.setAttribute("enterkeyhint", english ? "go" : "enter");
    byId("examples").replaceChildren(...examples.map((text) => make("button", "example", text)));
    byId("translate-bar").hidden = !english;
    byId("extras-manglish").hidden = english;
    byId("extras-english").hidden = !english;

    input.value = texts[mode];
    input.setSelectionRange(input.value.length, input.value.length);
    say("");
    render();
}

document.querySelectorAll(".mode-button").forEach((button) => {
    button.addEventListener("click", () => setMode(button.dataset.mode));
});

window.addEventListener("hashchange", () => {
    const next = location.hash.slice(1);
    if (MODES[next] && next !== mode) setMode(next);
});

// modes end

// showing the result starts

let undo = null;
function say(message, undoAction = null) {
    byId("status-text").textContent = message;
    undo = undoAction;
    byId("undo").hidden = !undoAction;
}

function render() {
    closeChoices();
    texts[mode] = input.value;
    save(mode === "english" ? "lipi-english" : "lipi-text", input.value);

    const typed = input.value.trim() !== "";
    byId("examples").hidden = typed;
    byId("clear").hidden = !typed;

    if (mode === "english") renderEnglish();
    else renderManglish();

    const malayalam = output.textContent;
    result.classList.toggle("is-empty", !malayalam.trim());
    byId("whatsapp").href = "https://wa.me/?text=" + encodeURIComponent(malayalam);
    showGlyph(malayalam);
    fitInput();
}

// Malayalam vowel signs belong to the letter before them, so this takes a whole written letter.
const splitLetters = typeof Intl !== "undefined" && Intl.Segmenter
    ? (word) => [...new Intl.Segmenter("ml", { granularity: "grapheme" }).segment(word)].map((part) => part.segment)
    : (word) => [...word];

function showGlyph(malayalam) {
    const glyph = byId("glyph");
    const lastWord = malayalam.match(/[\u0d00-\u0d7f]+/g)?.at(-1);
    const letter = lastWord ? splitLetters(lastWord)[0] : "ലി";
    if (glyph.textContent === letter) return;
    glyph.textContent = letter;
    glyph.classList.remove("is-new");
    void glyph.offsetWidth; // lets the animation start again
    glyph.classList.add("is-new");
}

// Grow with the text instead of scrolling inside a small box.
function fitInput() {
    input.style.height = "auto";
    input.style.height = input.scrollHeight + "px";
}

function setText(text) {
    input.value = text;
    render();
}

// showing the result ends

// Manglish starts

// Manglish word -> the Malayalam the person picked for it last time
const picked = new Map(load("lipi-picked", []));
const convert = (word) => picked.get(word) ?? suggest(word)[0];

function renderManglish() {
    // The brackets keep the spaces between words.
    const parts = input.value.split(/([A-Za-z~]+[^A-Za-z~\s]*)/);
    output.replaceChildren(...parts.map((part, index) => {
        if (index % 2 === 0) return document.createTextNode(part);
        const [, typed, punctuation] = part.match(/^([A-Za-z~]+)(.*)$/);
        const button = make("button", "output-word", convert(typed));
        button.dataset.word = typed;
        button.classList.toggle("is-unsure", !picked.has(typed) && isUnsure(typed));
        button.setAttribute("aria-haspopup", "true");
        const group = make("span", "output-group"); // keeps a full stop on the same line as its word
        group.append(button, punctuation);
        return group;
    }));

    const unsure = output.querySelectorAll(".is-unsure").length;
    byId("to-check").textContent = unsure ? unsure + (unsure === 1 ? " word" : " words") + " to check" : "";
    byId("say").hidden = true;
    result.classList.remove("is-stale", "is-busy");
}

function showPicked() {
    byId("picked-empty").hidden = picked.size > 0;
    byId("picked").replaceChildren(...[...picked].reverse().map(([word, malayalam]) => {
        const item = make("li", "picked-item");
        const text = make("p", "picked-word", word);
        const forget = make("button", "text-button", "Forget");
        forget.setAttribute("aria-label", "Forget " + word);
        forget.addEventListener("click", () => {
            picked.delete(word);
            keepPicked();
            say("Forgot “" + word + "”.", () => {
                picked.set(word, malayalam);
                keepPicked();
            });
        });
        text.append(make("span", "picked-malayalam", malayalam, "ml"));
        item.append(text, forget);
        return item;
    }));
}

function keepPicked() {
    save("lipi-picked", [...picked]);
    showPicked();
    render();
}

let openWord = null;

function closeChoices() {
    openWord?.classList.remove("is-open");
    openWord = null;
    choices.hidden = true;
}

function openChoices(wordButton) {
    closeChoices();
    openWord = wordButton;
    wordButton.classList.add("is-open");
    const { word } = wordButton.dataset;
    const current = convert(word);

    choices.replaceChildren(...[...new Set([current, ...suggest(word)])].map((option) => {
        const button = make("button", "choice", option, "ml");
        button.setAttribute("aria-pressed", option === current);
        button.addEventListener("click", () => choose(word, option));
        return button;
    }));
    choices.append(make("p", "choices-help", "Not here? Retype it using the exact letters below."));
    choices.hidden = false;
    placeChoices();
    choices.querySelector("button").focus({ preventScroll: true });
    choices.scrollIntoView({ block: "nearest" });
}

// Sit just under the word, without running off the side of the panel.
function placeChoices() {
    const panel = result.getBoundingClientRect();
    const at = openWord.getBoundingClientRect();
    const left = Math.min(at.left - panel.left, panel.width - choices.offsetWidth - 12);
    choices.style.left = Math.max(12, left) + "px";
    choices.style.top = at.bottom - panel.top + 6 + "px";
}

function choose(word, option) {
    const at = [...output.querySelectorAll("button")].indexOf(openWord);
    const before = picked.get(word);
    picked.set(word, option);
    keepPicked();
    output.querySelectorAll("button")[at].focus();

    say("“" + word + "” will be " + option + " from now on.", () => {
        if (before) picked.set(word, before);
        else picked.delete(word);
        keepPicked();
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

result.addEventListener("keydown", (event) => {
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

const LETTERS = ["aa", "ee", "oo", "E", "O", "n", "N", "l", "L", "r", "R", "zh", "t", "tt", "T", "D", "th", "d", "dh", "nt", "ng", "nj", "sh", "S"];
byId("letters").append(...LETTERS.map((spelling) => {
    const key = make("button", "letter");
    const malayalam = Lipi.transliterate(/^[aeiou]/i.test(spelling) ? spelling : spelling + "a");
    key.append(make("span", "letter-malayalam", malayalam, "ml"), spelling);
    key.addEventListener("click", () => {
        input.setRangeText(spelling, input.selectionStart, input.selectionEnd, "end");
        input.focus();
        say("");
        render();
    });
    return key;
}));

// Manglish ends

// English starts

const PHRASE_LIST = Object.values(PHRASES).flat();
let recent = load("lipi-recent", []); // [English, Malayalam], newest first
let shown = null; // the pair in the result panel
let request = 0;

// Anything already known is answered here, without using up the daily allowance.
function known(text) {
    const key = keyOf(text);
    return [...PHRASE_LIST, ...recent].find(([english]) => keyOf(english) === key);
}

function renderEnglish() {
    const text = input.value.trim();
    if (!text) shown = null;
    else shown = known(text) ?? shown;

    const current = shown && keyOf(shown[0]) === keyOf(text);
    const size = sizeOf(text);
    const busy = result.classList.contains("is-busy");

    output.replaceChildren(shown?.[1] ?? "");
    byId("say").hidden = !shown;
    byId("say-text").textContent = shown ? Lipi.romanise(shown[1]) : "";
    byId("to-check").textContent = "";
    result.classList.toggle("is-stale", Boolean(shown) && !current);

    byId("translate").disabled = !text || current || busy || size > LIMIT;
    byId("translate").textContent = busy ? "Translating…" : "Translate";
    byId("translate-note").classList.toggle("is-over", size > LIMIT);
    byId("translate-note").textContent = size > LIMIT
        ? size - LIMIT + " characters too long"
        : size > LIMIT - 100 ? LIMIT - size + " characters left" : "Your text is sent to MyMemory to translate.";
}

async function translateNow() {
    const text = input.value.trim();
    if (byId("translate").disabled) return;
    const mine = ++request;
    say("");
    result.classList.add("is-busy");
    render();
    try {
        const malayalam = await translate(text);
        recent = [[text, malayalam], ...recent.filter(([english]) => keyOf(english) !== keyOf(text))].slice(0, 6);
        save("lipi-recent", recent);
        showRecent();
    } catch (error) {
        if (mine === request && mode === "english") say(error.message);
    }
    if (mine !== request) return;
    result.classList.remove("is-busy");
    if (mode === "english") render();
}

byId("translate").addEventListener("click", translateNow);

input.addEventListener("keydown", (event) => {
    if (mode !== "english" || event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    translateNow();
});

function openPair(english) {
    say("");
    setText(english);
    result.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

let topic = Object.keys(PHRASES)[0];

function showPhrases() {
    byId("phrases").replaceChildren(...PHRASES[topic].map(([english, malayalam]) => {
        const column = make("div", "col-md-6 phrase-col");
        const button = make("button", "phrase");
        button.append(make("span", "phrase-english", english), make("span", "phrase-malayalam", malayalam, "ml"));
        button.addEventListener("click", () => openPair(english));
        column.append(button);
        return column;
    }));
    [...byId("topics").children].forEach((button) => button.setAttribute("aria-pressed", button.textContent === topic));
}

byId("topics").append(...Object.keys(PHRASES).map((name) => {
    const button = make("button", "topic", name);
    button.addEventListener("click", () => {
        topic = name;
        showPhrases();
    });
    return button;
}));

function showRecent() {
    byId("recent-empty").hidden = recent.length > 0;
    byId("recent-clear").hidden = recent.length === 0;
    byId("recent").replaceChildren(...recent.map(([english, malayalam]) => {
        const item = make("li", "");
        const button = make("button", "recent-item");
        button.append(make("span", "recent-english", english), make("span", "recent-malayalam", malayalam, "ml"));
        button.addEventListener("click", () => openPair(english));
        item.append(button);
        return item;
    }));
}

function keepRecent(list) {
    recent = list;
    save("lipi-recent", recent);
    showRecent();
}

byId("recent-clear").addEventListener("click", () => {
    const before = recent;
    keepRecent([]);
    say("Recent translations cleared.", () => keepRecent(before));
});

// English ends

// buttons start

byId("examples").addEventListener("click", (event) => {
    if (!event.target.matches("button")) return;
    setText(event.target.textContent);
    input.focus();
    if (mode === "english") translateNow();
});

byId("clear").addEventListener("click", () => {
    const text = input.value;
    request++; // an answer still on its way is no longer wanted
    result.classList.remove("is-busy");
    setText("");
    input.focus();
    say("Cleared.", () => setText(text));
});

byId("undo").addEventListener("click", () => {
    const action = undo;
    say("");
    action?.();
    input.focus();
});

byId("copy").addEventListener("click", async () => {
    try {
        await navigator.clipboard.writeText(output.textContent);
        say("Copied.");
    } catch {
        say("Your browser blocked copying. Use Send on WhatsApp instead.");
    }
});

// Only some devices have a Malayalam voice, so the button waits until one turns up.
const findVoice = () => window.speechSynthesis?.getVoices().find((voice) => voice.lang.toLowerCase().startsWith("ml"));
const showListen = () => { byId("listen").hidden = !findVoice(); };
showListen();
window.speechSynthesis?.addEventListener?.("voiceschanged", showListen);

byId("listen").addEventListener("click", () => {
    const speech = new SpeechSynthesisUtterance(output.textContent);
    speech.voice = findVoice();
    speech.lang = "ml-IN";
    speechSynthesis.cancel();
    speechSynthesis.speak(speech);
});

// buttons end

input.addEventListener("input", () => {
    say("");
    render();
});

// A phone's keyboard closing counts as a resize, so the choices have to stay open here.
window.addEventListener("resize", () => {
    fitInput();
    if (openWord) placeChoices();
});

showPicked();
showRecent();
showPhrases();
showMode();
document.fonts?.ready.then(fitInput);
