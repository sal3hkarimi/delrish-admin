const LETTERS =
    "\\u0621-\\u063F\\u0641-\\u064A\\u066E-\\u06D3\\u06D5\\u06EE\\u06EF\\u06FA-\\u06FC\\u06FF";
const DISALLOWED = new RegExp(`[^a-z0-9\\u06F0-\\u06F9${LETTERS}]+`, "g");

/**
 * Approximate preview of a backend-generated slug. Persian letters are kept,
 * e.g. "حسن کاشی" → "حسن-کاشی". The backend remains the source of truth.
 */
export function slugify(input: string): string {
    return input
        .normalize("NFC")
        .replace(/[\u064A\u0649]/g, "\u06CC")
        .replace(/\u0643/g, "\u06A9")
        .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
        .toLowerCase()
        .replace(DISALLOWED, "-")
        .replace(/-{2,}/g, "-")
        .replace(/^-+|-+$/g, "");
}
