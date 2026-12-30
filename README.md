# Lipi

Type Manglish or English, get Malayalam you can copy, send on WhatsApp or read out loud. The name is ലിപി, "script".

    njan malayalam ezhuthunnu   ->  ഞാൻ മലയാളം എഴുതുന്നു
    I'll be ten minutes late    ->  എനിക്ക് പത്ത് മിനിറ്റ് വൈകും.

Live: https://abinsubudev.github.io/lipi/

Manglish is converted in the browser by plain JavaScript. English is translated by [MyMemory](https://mymemory.translated.net). Open `index.html` to use it, or run `npm test` (Node 20+) for the tests.

## The hard part: Manglish

Turning letters into letters is easy until you look at how people type. ഉണ്ട് shows up as `undu`, `und` and `uNTu`. `n` could be ന or ണ, `l` could be ല or ള, and most people never mark long vowels.

So there are two passes:

1. **By sound.** The typed word and every word in `words.js` are reduced to a rough sound: vowel length, doubled letters and ന/ണ-type differences are thrown away. `undu` and ഉണ്ട് both become `unt`, so they match.
2. **By letter.** If no word matches, it converts exactly what was typed, handling conjuncts and chillu letters. `n` becomes ൻ at the end of a word but joins up in ന്ത.

When several words sound the same (`aaru` is ആര് or ആറ്), tap the word to choose. The choice is remembered. Words the converter is guessing at get a dashed underline.

Capitals switch off the guessing: `uNTu` means exactly what it says.

## English

`translate.js` asks MyMemory, which is free and needs no key, so the page can stay on GitHub Pages with no server. That comes with limits, and they shaped the design:

- There is a daily limit of about 5,000 characters per visitor. So it translates when you press the button or Enter, not on every key.
- One request can hold 500 bytes. The page counts for you and stops before the service would refuse.
- The everyday phrases (`phrases.js`) and your last six translations are answered from the page, so they cost nothing and work offline.
- MyMemory also returns translations added by strangers. When there is a machine translation, that one is used.

Under each translation is a "Say it" line, for people who speak some Malayalam but can't read it. It's the converter run backwards (`romanise` in `lipi.js`). One test checks that every word in the list can be typed back in from how it is read out.

## Known problems

- The word list is small. Anything outside it depends on careful spelling.
- Only two kinds of word ending are handled (കേരളത്തിൽ, വീട്ടിൽ). The rest need their own entry in the word list.
- English text leaves your device when you translate it. The page says so next to the button.
- The Listen button only appears on devices with a Malayalam voice.
- ഋ and its sign (മൃഗം) can't be typed yet.
- Every word in a sentence is converted on its own, so context never helps.

## Files

- `lipi.js`: the Manglish converter, and the reverse
- `translate.js`: the English translation request
- `words.js`, `phrases.js`: the word list and the phrases
- `app.js`, `style.css`: the page

Bootstrap is used for `row` and `col` only. The rest is flexbox and px values, one block per section, with the breakpoints at the end of the file.

The typeface is Manjari by Swathanthra Malayalam Computing, under the SIL Open Font License (`fonts/OFL.txt`).
