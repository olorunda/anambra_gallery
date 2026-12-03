/**
 * Spoken-text clean-up for the narrator. Captions always show the original
 * text; only the audio uses these replacements.
 *
 * PRONUNCIATIONS are respellings that help an English voice say local names.
 * Tune them on site: add a name, listen, adjust.
 */
export const PRONUNCIATIONS = {
    Onitsha: 'Oh-nee-cha',
    Onisha: 'Oh-nee-cha',
    Nnewi: 'Nneh-wee',
    Igbo: 'Ee-boh',
    Ofala: 'Oh-fah-lah',
    Ekwulobia: 'Eh-kwoo-loh-bee-ah',
};

const EXPANSIONS = [
    [/~\s?/g, 'about '],
    [/(\d)\s?°C/g, '$1 degrees Celsius'],
    [/(\d)\s?°F/g, '$1 degrees Fahrenheit'],
    [/(\d)\s?km\/h/g, '$1 kilometres per hour'],
    [/(\d)\s?sq km/g, '$1 square kilometres'],
    [/(\d)\s?mm\b/g, '$1 millimetres'],
    [/(\d)–(\d)/g, '$1 to $2'],
    [/\bHon\./g, 'Honourable'],
    [/\bHQ\b/g, 'headquarters'],
    [/\best\./gi, 'estimated'],
    [/\bLGAs\b/g, 'local government areas'],
    [/\bLGA\b/g, 'local government area'],
    [/\s&\s/g, ' and '],
    [/[()]/g, ', '],
];

const NAME_PATTERN = new RegExp(`\\b(${Object.keys(PRONUNCIATIONS).join('|')})\\b`, 'g');

export function prepareForSpeech(text) {
    let out = text;
    for (const [pattern, replacement] of EXPANSIONS) out = out.replace(pattern, replacement);
    out = out.replace(NAME_PATTERN, (match) => PRONUNCIATIONS[match] || match);
    return out.replace(/\s+,/g, ',').replace(/,\s*,/g, ',').replace(/\s{2,}/g, ' ').trim();
}

/** Split prose into short, naturally-paced chunks (Kokoro caps input length). */
export function chunkText(text, max = 230) {
    const clean = String(text).replace(/\s+/g, ' ').trim();
    if (!clean) return [];

    const sentences = clean.match(/[^.!?]+(?:[.!?]+["”']?|$)/g) || [clean];
    const chunks = [];

    for (let sentence of sentences) {
        sentence = sentence.trim();
        if (!sentence) continue;
        if (sentence.length <= max) {
            chunks.push(sentence);
            continue;
        }
        let current = '';
        for (const part of sentence.split(/(?<=[,;:])\s+/)) {
            if ((current + ' ' + part).trim().length > max && current) {
                chunks.push(current.trim());
                current = part;
            } else {
                current = `${current} ${part}`;
            }
        }
        if (current.trim()) chunks.push(current.trim());
    }

    // Merge very short fragments into their neighbour for smoother delivery.
    return chunks.reduce((acc, chunk) => {
        const last = acc[acc.length - 1];
        if (last && (last.length < 40 || chunk.length < 25) && last.length + chunk.length < max) {
            acc[acc.length - 1] = `${last} ${chunk}`;
        } else {
            acc.push(chunk);
        }
        return acc;
    }, []);
}

/**
 * Speech starts as soon as the first piece is synthesised, and synthesis time grows
 * with length. So when the opening chunk is long, split it at its first natural
 * pause (comma, semicolon, colon or dash) to get the voice going quickly.
 */
export function quickStart(chunks, { min = 18, max = 80 } = {}) {
    const [first, ...rest] = chunks;
    if (!first || first.length <= max) return chunks;
    const match = first.slice(min, max + 30).match(/[,;:—](?=\s)/);
    if (!match) return chunks;
    const cut = min + match.index + 1;
    return [first.slice(0, cut).trim(), first.slice(cut).trim(), ...rest].filter(Boolean);
}
