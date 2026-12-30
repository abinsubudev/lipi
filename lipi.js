(function (root) {
  const VIRAMA = "്";

  // spelling: [letter at the start of a word, sign after a consonant]
  const VOWELS = {
    a: ["അ", ""], aa: ["ആ", "ാ"], A: ["ആ", "ാ"],
    i: ["ഇ", "ി"], ii: ["ഈ", "ീ"], ee: ["ഈ", "ീ"], I: ["ഈ", "ീ"],
    u: ["ഉ", "ു"], uu: ["ഊ", "ൂ"], oo: ["ഊ", "ൂ"], U: ["ഊ", "ൂ"],
    e: ["എ", "െ"], E: ["ഏ", "േ"], ai: ["ഐ", "ൈ"],
    o: ["ഒ", "ൊ"], O: ["ഓ", "ോ"], au: ["ഔ", "ൗ"], ou: ["ഔ", "ൗ"],
    "u~": ["ഉ്", "ു്"],
  };

  const CONSONANTS = {
    k: "ക", kh: "ഖ", g: "ഗ", gh: "ഘ", ng: "ങ്ങ", nk: "ങ്ക",
    c: "ച", ch: "ച", chh: "ഛ", j: "ജ", jh: "ഝ", nj: "ഞ", nch: "ഞ്ച",
    t: "റ്റ", tt: "ട്ട", T: "ട", Th: "ഠ", D: "ഡ", Dh: "ഢ", N: "ണ", nt: "ന്റ", nth: "ന്ത",
    th: "ത", tth: "ത്ത", thh: "ഥ", d: "ദ", dh: "ധ", n: "ന",
    p: "പ", ph: "ഫ", f: "ഫ", b: "ബ", bh: "ഭ", m: "മ", mb: "മ്പ",
    y: "യ", r: "ര", rr: "റ", R: "റ", RR: "റ്റ", l: "ല", L: "ള", zh: "ഴ", v: "വ", w: "വ",
    sh: "ശ", S: "ഷ", Sh: "ഷ", s: "സ", z: "സ", h: "ഹ", ksh: "ക്ഷ", x: "ക്സ", q: "ക",
  };

  const CHILLU = { n: "ൻ", N: "ൺ", l: "ൽ", L: "ൾ", r: "ർ", R: "ർ", m: "ം" };

  // Letters with a chillu only form a conjunct before these. Otherwise the chillu is used.
  const JOINS = {
    n: ["n", "th", "tth", "thh", "d", "dh", "m", "y", "v", "w"],
    N: ["N", "T", "Th", "D", "Dh", "m", "y"],
    l: ["l", "y"], L: ["L", "y"], r: ["y"], R: ["y"],
    m: ["m", "p", "ph", "n", "y", "r", "l"],
  };

  const SPELLINGS = [...Object.keys(VOWELS), ...Object.keys(CONSONANTS)].sort((a, b) => b.length - a.length);

  function tokenize(word) {
    const tokens = [];
    for (let i = 0; i < word.length;) {
      const match = SPELLINGS.find((s) => word.startsWith(s, i))
        ?? SPELLINGS.find((s) => word[i].toLowerCase() === s);
      if (match) tokens.push(match);
      i += match ? match.length : 1;
    }
    return tokens;
  }

  // Letter-by-letter conversion, following the spelling exactly.
  function transliterate(word) {
    const tokens = tokenize(word);
    let out = "";

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      const next = tokens[i + 1];

      if (token in VOWELS) {
        out += VOWELS[token][0];
        continue;
      }

      let letter = CONSONANTS[token];
      const afterVowel = i > 0 && tokens[i - 1] in VOWELS;
      if (afterVowel && token === "nj") letter = "ഞ്ഞ"; // kanji -> കഞ്ഞി
      if (afterVowel && token === "chh") letter = "ച്ഛ"; // achhan -> അച്ഛൻ

      if (token === "c" && !/^[eiEI]/.test(next ?? "")) letter = "ക"; // cinema, but computer

      if (next in VOWELS) {
        out += letter + VOWELS[next][1];
        i++;
      } else if (token === "ng") {
        out += next ? "ംഗ" + VIRAMA : "ങ" + VIRAMA; // inglish -> ഇംഗ്ലിശ്
      } else if (token in CHILLU && !JOINS[token].includes(next) && !(tokens[i - 1] === token && !next)) {
        out += CHILLU[token];
      } else {
        out += letter + VIRAMA;
      }
    }
    return out;
  }

  // People don't type Manglish consistently: ഉണ്ട് can be undu, und or uNTu.
  // Both scripts are reduced to the same rough sound, so any of those can find the word.
  const ROUGH = {
    ക: "k", ഖ: "k", ഗ: "g", ഘ: "g", ങ: "ng", ച: "c", ഛ: "c", ജ: "j", ഝ: "j", ഞ: "nj",
    ട: "t", ഠ: "t", ഡ: "t", ഢ: "t", ണ: "n", ത: "t", ഥ: "t", ദ: "t", ധ: "t", ന: "n",
    പ: "p", ഫ: "p", ബ: "b", ഭ: "b", മ: "m", യ: "y", ര: "r", റ: "r", ല: "l", ള: "l", ഴ: "zh",
    വ: "v", ശ: "s", ഷ: "s", സ: "s", ഹ: "h",
    ൻ: "n", ൺ: "n", ൽ: "l", ൾ: "l", ർ: "r", "ം": "m",
    അ: "a", ആ: "a", ഇ: "i", ഈ: "i", ഉ: "u", ഊ: "u", എ: "e", ഏ: "e", ഐ: "ai", ഒ: "o", ഓ: "o", ഔ: "au",
    "ാ": "a", "ി": "i", "ീ": "i", "ു": "u", "ൂ": "u", "െ": "e", "േ": "e", "ൈ": "ai", "ൊ": "o", "ോ": "o", "ൗ": "au",
  };
  const isConsonant = (ch) => ch >= "ക" && ch <= "ഹ";
  const isSign = (ch) => ch !== undefined && ch >= "ാ" && ch <= VIRAMA;

  function tidy(sound) {
    return sound
      .replace(/(ng|nj|.)\1+/g, "$1")
      .replace(/mb/g, "mp")
      .replace(/njc?|nc/g, "nj")
      .replace(/ngk/g, "nk")
      .replace(/(?<=.)u$/, "");
  }

  function soundOfMalayalam(word) {
    const text = word.replace(/റ്റ/g, "ട").replace(/ന്റ/g, "ന്ട");
    let sound = "";
    for (let i = 0; i < text.length; i++) {
      sound += ROUGH[text[i]] ?? "";
      if (isConsonant(text[i]) && !isSign(text[i + 1])) sound += "a";
    }
    return tidy(sound);
  }

  function soundOfManglish(word) {
    return tidy(word.toLowerCase()
      .replace(/~/g, "")
      .replace(/ee/g, "i").replace(/oo/g, "u").replace(/ou/g, "au")
      .replace(/ksh/g, "ks").replace(/x/g, "ks")
      .replace(/sh/g, "s").replace(/(?<!z)h/g, (h, at, all) => (/[kgcjtdpb]/.test(all[at - 1] ?? "") ? "" : h))
      .replace(/d/g, "t").replace(/f/g, "p").replace(/w/g, "v").replace(/q/g, "k")
      .replace(/z(?!h)/g, "s"));
  }

  // കേരളം -> കേരളത്തിൽ, വീട് -> വീട്ടിൽ. Only the two most regular patterns.
  function withEndings(word) {
    if (/[ക-ഹ]ം$/.test(word)) {
      const stem = word.slice(0, -1);
      return [word, `${stem}ത്തിൽ`, `${stem}ത്തിന്റെ`, `${stem}ത്തിന്`, `${stem}ത്തെ`];
    }
    if (/[^്]ട്$/.test(word)) {
      const stem = word.slice(0, -1);
      return [word, `${stem}്ടിൽ`, `${stem}്ടിലെ`];
    }
    return [word];
  }

  // The sound index is loose enough to match kudi with കുട്ടി, but nobody writes ട്ട as "d",
  // a single ട as "tt", or ട്ട as "th".
  function plausible(typed, word) {
    const doubled = /ട്ട|ത്ത|റ്റ/.test(word);
    if (/th/i.test(typed) && !/[തഥദധഠ]/.test(word)) return false;
    if (/tt/i.test(typed)) return /ട്ട|റ്റ/.test(word) || (/tth/i.test(typed) && doubled);
    return !(doubled && /d/i.test(typed) && !/t/i.test(typed));
  }

  // Two guesses for words that aren't in the list: a "d" inside a word is often ട (kudi),
  // and a final "u" is often barely pronounced (naadu -> നാട്).
  function looserSpellings(word) {
    const hardD = word.replace(/(?<=.)d(?!h)/g, "T").replace(/nT/g, "NT");
    const spellings = [hardD, word];
    return [hardD, ...spellings.filter((s) => /[^aeiouAEIOU~]u$/.test(s)).map((s) => s.slice(0, -1))];
  }

  function createConverter(words) {
    const bySound = new Map();
    for (const word of words.flatMap(withEndings)) {
      const sound = soundOfMalayalam(word);
      bySound.set(sound, [...(bySound.get(sound) ?? []), word]);
    }

    const matches = (word) => (bySound.get(soundOfManglish(word)) ?? []).filter((match) => plausible(word, match));

    // Capitals and ~ mean the spelling was chosen on purpose.
    const isDeliberate = (word) => /[A-Z~]/.test(word.slice(1));

    // True when the first suggestion is a guess: no known word fits, or several do.
    const isUnsure = (word) => !isDeliberate(word) && matches(word).length !== 1;

    // Best guess first.
    function suggest(word) {
      const exact = transliterate(word);
      const known = matches(word);
      const exactFirst = isDeliberate(word) || known.includes(exact);
      const guesses = looserSpellings(word).map(transliterate);
      return [...new Set(exactFirst ? [exact, ...known, ...guesses] : [...known, exact, ...guesses])];
    }

    return { suggest, isUnsure };
  }

  // Malayalam -> Manglish, for reading a word out loud. Groups that aren't said letter by letter come first.
  const SPOKEN = {
    സ്റ്റ: "st", ന്റ: "nt", ങ്ങ: "ng", ങ്ക: "nk", ഞ്ച: "nch", ഞ്ഞ: "nj", റ്റ: "tt", ട്ട: "tt", ത്ത: "th",
    ണ്ട: "nd", ച്ച: "ch", ച്ഛ: "chh", ക്ഷ: "ksh", മ്പ: "mb", ദ്ധ: "dh", "ംഗ": "ng",
    ക: "k", ഖ: "kh", ഗ: "g", ഘ: "gh", ങ: "ng", ച: "ch", ഛ: "chh", ജ: "j", ഝ: "jh", ഞ: "nj",
    ട: "t", ഠ: "t", ഡ: "d", ഢ: "d", ണ: "n", ത: "th", ഥ: "th", ദ: "d", ധ: "dh", ന: "n",
    പ: "p", ഫ: "f", ബ: "b", ഭ: "bh", മ: "m", യ: "y", ര: "r", റ: "r", ല: "l", ള: "l", ഴ: "zh",
    വ: "v", ശ: "sh", ഷ: "sh", സ: "s", ഹ: "h",
  };
  const SPOKEN_VOWELS = {
    അ: "a", ആ: "aa", ഇ: "i", ഈ: "ee", ഉ: "u", ഊ: "oo", ഋ: "ru", എ: "e", ഏ: "e", ഐ: "ai", ഒ: "o", ഓ: "o", ഔ: "au",
    ൻ: "n", ൺ: "n", ൽ: "l", ൾ: "l", ർ: "r", "ം": "m", "ഃ": "h",
  };
  const SPOKEN_SIGNS = {
    "ാ": "aa", "ി": "i", "ീ": "ee", "ു": "u", "ൂ": "oo", "ൃ": "ru", "െ": "e", "േ": "e", "ൈ": "ai", "ൊ": "o", "ോ": "o", "ൗ": "au", "ൌ": "au",
  };
  const SPOKEN_GROUPS = Object.keys(SPOKEN).sort((a, b) => b.length - a.length);

  function romaniseWord(word) {
    let out = "";
    for (let i = 0; i < word.length;) {
      const group = SPOKEN_GROUPS.find((g) => word.startsWith(g, i));
      if (!group) {
        out += SPOKEN_VOWELS[word[i]] ?? "";
        i++;
        continue;
      }
      // a single ട between vowels is soft: വീട് is veedu
      out += group === "ട" && /[aeiou]$/.test(out) ? "d" : SPOKEN[group];
      i += group.length;

      if (word[i] in SPOKEN_SIGNS) {
        out += SPOKEN_SIGNS[word[i]];
        i++;
        if (word[i] === VIRAMA) i++; // the older spelling, ഉണ്ടു്
      } else if (word[i] === VIRAMA) {
        i++;
        if (i === word.length && group !== "സ") out += "u"; // the short sound at the end of ഉണ്ട്
      } else {
        out += "a";
      }
    }
    return out;
  }

  function romanise(text) {
    return text
      .replace(/[\u200c\u200d]/g, "")
      .replace(/ൻ്?റ/g, "ന്റ")
      .replace(/[\u0d00-\u0d7f]+/g, romaniseWord);
  }

  const api = { createConverter, transliterate, romanise, soundOfMalayalam, soundOfManglish };
  if (typeof module !== "undefined") module.exports = api;
  else root.Lipi = api;
})(globalThis);
