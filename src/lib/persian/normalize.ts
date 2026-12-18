const LETTER =
    "\\u0621-\\u063F\\u0641-\\u064A\\u066E-\\u06D3\\u06D5\\u06EE\\u06EF\\u06FA-\\u06FC\\u06FF";
const MARK = "\\u064B-\\u065F\\u0670";

// A run of ZWJ sitting between two Persian/Arabic letters (diacritics allowed around it).
const ZWJ_BETWEEN_LETTERS = new RegExp(
    `(?<=[${LETTER}][${MARK}]*)\\u200D+(?=[${MARK}]*[${LETTER}])`,
    "g"
);
const ARABIC_YEH = /[\u064A\u0649]/g;
const ARABIC_KAF = /\u0643/g;
const DOUBLE_SPACE = / {2,}/g;

export type NormalizeRule =
    | "arabicYeh"
    | "arabicKaf"
    | "zwjToZwnj"
    | "doubleSpace"
    | "trim";
export type NormalizeStats = Record<NormalizeRule, number>;

export const NORMALIZE_RULE_LABELS: Record<NormalizeRule, string> = {
    arabicYeh: "تبدیل «ي/ى» عربی به «ی» فارسی",
    arabicKaf: "تبدیل «ك» عربی به «ک» فارسی",
    zwjToZwnj: "تبدیل اتصال‌دهندهٔ صفرعرض (ZWJ) میان حروف به نیم‌فاصله",
    doubleSpace: "یکی کردن فاصله‌های پشت‌سرهم",
    trim: "حذف فاصلهٔ اضافی ابتدا و انتهای خط"
};

export interface LineChange {
    /** 1-based line number. */
    line: number;
    before: string;
    after: string;
}

export interface NormalizeReport {
    result: string;
    stats: NormalizeStats;
    changes: LineChange[];
    changed: boolean;
    total: number;
}

const emptyStats = (): NormalizeStats => ({
    arabicYeh: 0,
    arabicKaf: 0,
    zwjToZwnj: 0,
    doubleSpace: 0,
    trim: 0
});

function count(text: string, re: RegExp): number {
    return text.match(re)?.length ?? 0;
}

export function normalizeLine(
    line: string,
    stats: NormalizeStats = emptyStats()
): string {
    let s = line;

    stats.arabicYeh += count(s, ARABIC_YEH);
    s = s.replace(ARABIC_YEH, "\u06CC");

    stats.arabicKaf += count(s, ARABIC_KAF);
    s = s.replace(ARABIC_KAF, "\u06A9");

    stats.zwjToZwnj += count(s, ZWJ_BETWEEN_LETTERS);
    s = s.replace(ZWJ_BETWEEN_LETTERS, "\u200C");

    stats.doubleSpace += count(s, DOUBLE_SPACE);
    s = s.replace(DOUBLE_SPACE, " ");

    const trimmed = s.trim();
    if (trimmed !== s) stats.trim += 1;
    return trimmed;
}

/** Normalizes multi-line text and reports exactly which lines changed. */
export function normalizePersianText(text: string): NormalizeReport {
    const stats = emptyStats();
    const source = text.replace(/\r\n?/g, "\n");
    const before = source.split("\n");
    const after = before.map((line) => normalizeLine(line, stats));

    const changes: LineChange[] = [];
    before.forEach((line, i) => {
        if (line !== after[i])
            changes.push({ line: i + 1, before: line, after: after[i] });
    });

    const total = Object.values(stats).reduce((sum, n) => sum + n, 0);
    return {
        result: after.join("\n"),
        stats,
        changes,
        changed: changes.length > 0,
        total
    };
}

/** For single-line fields such as category, type and tag names. */
export function normalizeSingleLine(value: string): NormalizeReport {
    return normalizePersianText(value.replace(/\n+/g, " "));
}
