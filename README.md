# Lipi

Type Malayalam the way you text it, get it in Malayalam script. The name is ലിപി, "script".

    njan malayalam ezhuthunnu  ->  ഞാൻ മലയാളം എഴുതുന്നു

There is no library or API behind it, just a converter in plain JavaScript. Open `index.html` to use it, or run `npm test` (Node 20+) for the tests.

## The hard part

Turning letters into letters is easy until you look at how people type. ഉണ്ട് shows up as `undu`, `und` and `uNTu`. `n` could be ന or ണ, `l` could be ല or ള, and most people never mark long vowels.

So there are two passes:

1. **By sound.** The typed word and every word in `words.js` are reduced to a rough sound: vowel length, doubled letters and ന/ണ-type differences are thrown away. `undu` and ഉണ്ട് both become `unt`, so they match.
2. **By letter.** If no word matches, it converts exactly what was typed, handling conjuncts and chillu letters. `n` becomes ൻ at the end of a word but joins up in ന്ത.

When several words sound the same (`aaru` is ആര് or ആറ്), tap the word to choose. The choice is remembered. Words the converter is guessing at get a dashed underline.

Capitals switch off the guessing: `uNTu` means exactly what it says.

## Known problems

- The word list is small. Anything outside it depends on careful spelling.
- Only two kinds of word ending are handled (കേരളത്തിൽ, വീട്ടിൽ). The rest need their own entry in the word list.
- ഋ and its sign (മൃഗം) can't be typed yet.
- Every word in a sentence is converted on its own, so context never helps.

## Files

`lipi.js` is the converter, `words.js` the word list, and `app.js` the page. The typeface is Manjari by Swathanthra Malayalam Computing, under the SIL Open Font License (`fonts/OFL.txt`).
