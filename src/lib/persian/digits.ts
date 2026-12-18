const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Latin digits → Persian digits for display. */
export function toFaDigits(input: string | number | null | undefined): string {
    if (input === null || input === undefined) return "";
    return String(input).replace(/[0-9]/g, (d) => FA_DIGITS[Number(d)]);
}

/** Persian/Arabic-Indic digits → Latin digits for API payloads and parsing. */
export function toEnDigits(input: string): string {
    return input
        .replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d)))
        .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
}

const faNumber = new Intl.NumberFormat("fa-IR");

/** Number with Persian digits and grouping, e.g. ۱٬۲۳۴. */
export function formatFaNumber(value: number): string {
    return faNumber.format(value);
}
