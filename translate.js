// English to Malayalam through MyMemory, a free translation service that needs no key.
// It takes 500 bytes at a time and about 5,000 characters a day from one address.
(function (root) {
    const API = "https://api.mymemory.translated.net/get?langpair=en%7Cml&q=";
    const LIMIT = 500;

    const MESSAGES = {
        limit: "Today’s free translations are used up. Try again tomorrow, or use the phrases below.",
        offline: "Can’t reach the translator. Check your connection and try again.",
        failed: "The translator didn’t answer properly. Try again in a moment.",
        long: "That’s too long for one go. Shorten it and translate the rest after.",
    };

    function problem(kind) {
        return Object.assign(new Error(MESSAGES[kind]), { kind });
    }

    const sizeOf = (text) => new TextEncoder().encode(text).length;

    // Same text, whatever the capitals, spaces or curly quotes
    const keyOf = (text) => text.trim().toLowerCase().replace(/\s+/g, " ").replace(/’/g, "'").replace(/[.!?]+$/, "");

    const decode = (text) => text
        .replace(/&#0?39;|&apos;/g, "'").replace(/&quot;/g, '"')
        .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

    // People can add their own translations to MyMemory, so the machine translation is the safer pick when there is one.
    function read(answer) {
        const status = Number(answer.responseStatus);
        const text = answer.responseData?.translatedText ?? "";
        if (status === 429 || answer.quotaFinished || /^MYMEMORY WARNING/i.test(text)) throw problem("limit");
        if (status !== 200 || !text) throw problem("failed");
        const machine = [].concat(answer.matches ?? []).find((match) => match?.["created-by"] === "MT!");
        return decode(machine?.translation || text).trim();
    }

    async function translate(text, fetcher = root.fetch) {
        if (sizeOf(text) > LIMIT) throw problem("long");
        let response;
        try {
            response = await fetcher(API + encodeURIComponent(text), { signal: AbortSignal.timeout?.(15000) });
        } catch {
            throw problem("offline");
        }
        if (response.status === 429) throw problem("limit");
        let answer;
        try {
            answer = await response.json();
        } catch {
            throw problem("failed");
        }
        return read(answer);
    }

    const api = { translate, sizeOf, keyOf, LIMIT };
    if (typeof module !== "undefined") module.exports = api;
    else root.Lipi.english = api;
})(globalThis);
