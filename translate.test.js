const test = require("node:test");
const assert = require("node:assert/strict");
const { translate, keyOf, sizeOf } = require("./translate.js");
const { romanise, createConverter } = require("./lipi.js");
const { PHRASES } = require("./phrases.js");
const { WORDS } = require("./words.js");

const answer = (body, status = 200) => async () => ({ status, json: async () => body });
const fails = (kind) => (error) => error.kind === kind;

test("prefers the machine translation over a stranger's", async () => {
    const body = {
        responseStatus: 200,
        responseData: { translatedText: "തെറ്റ്" },
        matches: [{ translation: "തെറ്റ്", "created-by": "MateCat" }, { translation: "ശരി", "created-by": "MT!" }],
    };
    assert.equal(await translate("Right", answer(body)), "ശരി");
});

test("uses the main answer when there is no machine translation", async () => {
    assert.equal(await translate("Thank you", answer({ responseStatus: 200, responseData: { translatedText: "നന്ദി" }, matches: [] })), "നന്ദി");
    assert.equal(await translate("Thank you", answer({ responseStatus: 200, responseData: { translatedText: "നന്ദി" }, matches: "" })), "നന്ദി");
});

test("tidies up HTML codes", async () => {
    assert.equal(await translate("x", answer({ responseStatus: 200, responseData: { translatedText: "&quot;ശരി&quot; &amp;#39;" } })), '"ശരി" &#39;');
});

test("says what went wrong", async () => {
    await assert.rejects(translate("x", answer({}, 429)), fails("limit"));
    await assert.rejects(translate("x", answer({ responseStatus: 200, responseData: { translatedText: "MYMEMORY WARNING: YOU USED ALL" } })), fails("limit"));
    await assert.rejects(translate("x", answer({ responseStatus: "403", responseData: { translatedText: "QUERY LENGTH LIMIT EXCEEDED" } })), fails("failed"));
    await assert.rejects(translate("x", async () => { throw new TypeError("Failed to fetch"); }), fails("offline"));
    await assert.rejects(translate("x", async () => ({ status: 502, json: async () => { throw new SyntaxError(); } })), fails("failed"));
});

test("never sends more than the service accepts", async () => {
    let calls = 0;
    await assert.rejects(translate("a".repeat(501), async () => { calls++; }), fails("long"));
    assert.equal(calls, 0);
    assert.equal(sizeOf("’"), 3);
});

test("finds a phrase however it is typed", () => {
    assert.equal(keyOf("  i DON’T   know. "), keyOf("I don't know"));
});

const spoken = {
    ഞാൻ: "njaan", "വീട്": "veedu", "ഉണ്ട്": "undu", "എന്റെ": "ente", "എൻ്റെ": "ente", "സുഖമാണോ?": "sukhamaano?",
    "നന്ദി": "nandi", "കേരളത്തിൽ": "keralathil", "പത്ത്": "pathu", "കഞ്ഞി": "kanji", "ബസ് സ്റ്റോപ്പ്": "bas stoppu", "മഴ": "mazha", "ഇഷ്ടം": "ishtam",
};
for (const [word, expected] of Object.entries(spoken)) {
    test(`says ${word}`, () => assert.equal(romanise(word), expected));
}

test("leaves English and numbers alone", () => assert.equal(romanise("5 മണി, WiFi"), "5 mani, WiFi"));

test("what it says can be typed back in", () => {
    const { suggest } = createConverter(WORDS);
    const lost = WORDS.filter((word) => !suggest(romanise(word)).includes(word));
    assert.deepEqual(lost, []);
});

test("every phrase can be read out", () => {
    for (const [english, malayalam] of Object.values(PHRASES).flat()) {
        assert.doesNotMatch(romanise(malayalam), /[\u0d00-\u0d7f]/, english);
    }
});
