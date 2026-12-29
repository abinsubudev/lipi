const test = require("node:test");
const assert = require("node:assert/strict");
const { createConverter, transliterate, soundOfMalayalam } = require("./lipi.js");
const { WORDS } = require("./words.js");

const { suggest, isUnsure } = createConverter(WORDS);

const spelledExactly = {
  amma: "അമ്മ", vannu: "വന്നു", kanji: "കഞ്ഞി", achhan: "അച്ഛൻ", samsaaram: "സംസാരം",
  uNTu: "ഉണ്ടു", "uNTu~": "ഉണ്ടു്", kEraLam: "കേരളം", kaaryam: "കാര്യം", pankaaLi: "പങ്കാളി",
  computer: "കൊമ്പുറ്റെർ", onn: "ഒന്ന്", ambalam: "അമ്പലം", njangaL: "ഞങ്ങൾ", ente: "എന്റെ", mazha: "മഴ", paksha: "പക്ഷ",
};
for (const [typed, expected] of Object.entries(spelledExactly)) {
  test(`exact: ${typed}`, () => assert.equal(transliterate(typed), expected));
}

const spelledCasually = {
  njan: "ഞാൻ", undu: "ഉണ്ട്", und: "ഉണ്ട്", keralam: "കേരളം", malayalam: "മലയാളം",
  enikku: "എനിക്ക്", enik: "എനിക്ക്", veedu: "വീട്", ningal: "നിങ്ങൾ", engane: "എങ്ങനെ",
  sukhamano: "സുഖമാണോ", evide: "എവിടെ", vellam: "വെള്ളം", anju: "അഞ്ച്",
  kadha: "കഥ", namaskaram: "നമസ്കാരം", ishtam: "ഇഷ്ടം", ezhuthu: "എഴുത്ത്",
  keralathil: "കേരളത്തിൽ", veettil: "വീട്ടിൽ", naattile: "നാട്ടിലെ", kaattu: "കാറ്റ്",
  pathu: "പത്ത്", paattu: "പാട്ട്",
  ninnu: "നിന്ന്", varunnu: "വരുന്നു", kudikkam: "കുടിക്കാം", vilikkam: "വിളിക്കാം", undo: "ഉണ്ടോ", entha: "എന്താ",
  onnu: "ഒന്ന്", ariyam: "അറിയാം", sneham: "സ്നേഹം", paranju: "പറഞ്ഞു", chechi: "ചേച്ചി", kottayam: "കോട്ടയം",
};
for (const [typed, expected] of Object.entries(spelledCasually)) {
  test(`casual: ${typed}`, () => assert.equal(suggest(typed)[0], expected));
}

test("offers both words when they sound alike", () => {
  const options = suggest("aaru");
  assert.ok(options.includes("ആര്") && options.includes("ആറ്"));
});

test("guesses at words that aren't in the list", () => {
  assert.ok(!WORDS.includes("കുടി"));
  assert.ok(suggest("kudi").includes("കുടി"));
  assert.ok(!suggest("kudi").includes("കുട്ടി"));
  assert.ok(suggest("maadu").includes("മാട്"));
});

test("knows when it is guessing", () => {
  assert.equal(isUnsure("njan"), false);
  assert.equal(isUnsure("aaru"), true); // two words fit
  assert.equal(isUnsure("kompyoottar"), true); // no word fits
  assert.equal(isUnsure("kuTi"), false); // spelled on purpose
});

test("a deliberate spelling beats the word list", () => {
  assert.equal(suggest("kaaTu")[0], "കാടു");
});

test("the word list has no duplicates and every word has a sound", () => {
  assert.equal(new Set(WORDS).size, WORDS.length);
  for (const word of WORDS) assert.ok(soundOfMalayalam(word), word);
});
