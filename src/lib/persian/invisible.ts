export type InvisibleKind = "zwnj" | "zwj" | "space" | "other";

export interface InvisibleCharInfo {
    kind: InvisibleKind;
    name: string;
    code: string;
}

const TABLE: Record<string, InvisibleCharInfo> = {
    "\u200C": { kind: "zwnj", name: "نیم‌فاصله (ZWNJ)", code: "U+200C" },
    "\u200D": {
        kind: "zwj",
        name: "اتصال‌دهندهٔ صفرعرض (ZWJ)",
        code: "U+200D"
    },
    "\u200B": { kind: "other", name: "فاصلهٔ صفرعرض", code: "U+200B" },
    "\u200E": {
        kind: "other",
        name: "نشانهٔ چپ‌به‌راست (LRM)",
        code: "U+200E"
    },
    "\u200F": {
        kind: "other",
        name: "نشانهٔ راست‌به‌چپ (RLM)",
        code: "U+200F"
    },
    "\u061C": { kind: "other", name: "نشانهٔ حرف عربی (ALM)", code: "U+061C" },
    "\u00A0": { kind: "space", name: "فاصلهٔ نشکن", code: "U+00A0" },
    "\u00AD": { kind: "other", name: "خط تیرهٔ نرم", code: "U+00AD" },
    "\u2060": { kind: "other", name: "پیونددهندهٔ واژه", code: "U+2060" },
    "\uFEFF": {
        kind: "other",
        name: "نشانهٔ ترتیب بایت (BOM)",
        code: "U+FEFF"
    },
    "\u202A": { kind: "other", name: "آغاز جاسازی چپ‌به‌راست", code: "U+202A" },
    "\u202B": { kind: "other", name: "آغاز جاسازی راست‌به‌چپ", code: "U+202B" },
    "\u202C": { kind: "other", name: "پایان جاسازی جهت", code: "U+202C" },
    "\u202D": { kind: "other", name: "تحمیل جهت چپ‌به‌راست", code: "U+202D" },
    "\u202E": { kind: "other", name: "تحمیل جهت راست‌به‌چپ", code: "U+202E" },
    "\u2066": { kind: "other", name: "جداسازی چپ‌به‌راست", code: "U+2066" },
    "\u2067": { kind: "other", name: "جداسازی راست‌به‌چپ", code: "U+2067" },
    "\u2068": { kind: "other", name: "جداسازی خودکار", code: "U+2068" },
    "\u2069": { kind: "other", name: "پایان جداسازی", code: "U+2069" }
};

export const INVISIBLE_CHAR_RE =
    /[\u00A0\u00AD\u061C\u200B-\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/;

export function getInvisibleInfo(char: string): InvisibleCharInfo | null {
    return TABLE[char] ?? null;
}

export type TextSegment =
    | { type: "text"; value: string }
    | { type: "invisible"; value: string; info: InvisibleCharInfo };

/** Splits text into plain runs and individual invisible characters. */
export function segmentInvisible(text: string): TextSegment[] {
    const segments: TextSegment[] = [];
    let buffer = "";
    for (const char of text) {
        const info = getInvisibleInfo(char);
        if (info) {
            if (buffer) segments.push({ type: "text", value: buffer });
            buffer = "";
            segments.push({ type: "invisible", value: char, info });
        } else {
            buffer += char;
        }
    }
    if (buffer) segments.push({ type: "text", value: buffer });
    return segments;
}

export function countInvisible(text: string): Record<InvisibleKind, number> {
    const counts: Record<InvisibleKind, number> = {
        zwnj: 0,
        zwj: 0,
        space: 0,
        other: 0
    };
    for (const char of text) {
        const info = getInvisibleInfo(char);
        if (info) counts[info.kind] += 1;
    }
    return counts;
}

/** ZWJ and stray control characters are almost always mistakes in Persian poetry. */
export function hasSuspiciousInvisible(text: string): boolean {
    const c = countInvisible(text);
    return c.zwj > 0 || c.other > 0;
}
