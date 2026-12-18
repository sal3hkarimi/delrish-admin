import { toFaDigits } from "@/lib/persian/digits";
import { isApiRequestError } from "./client";

export interface TranslatedValidation {
    field: string | null;
    message: string;
    matched: boolean;
    original: string;
}

const FIELD_LABELS: Record<string, string> = {
    name: "نام",
    slug: "نامک",
    description: "توضیحات",
    isActive: "فعال بودن",
    parentId: "دستهٔ والد",
    title: "عنوان",
    publishedAt: "تاریخ انتشار",
    categoryId: "دسته‌بندی",
    typeId: "نوع شعر",
    poetId: "شاعر",
    sections: "محتوای شعر",
    lines: "مصرع‌ها",
    stanzaIndex: "شمارهٔ بند",
    text: "متن شعر",
    layout: "چیدمان",
    linesPerSection: "تعداد مصرع هر بیت",
    firstName: "نام",
    lastName: "نام خانوادگی",
    displayName: "نام نمایشی",
    penName: "تخلص",
    biography: "زندگی‌نامه",
    birthYear: "سال تولد",
    deathYear: "سال وفات",
    birthPlace: "زادگاه",
    deathPlace: "محل وفات",
    strategy: "روش حذف"
};

export function fieldLabel(field: string): string {
    const parts = field.split(".");
    const direct = FIELD_LABELS[field];
    if (direct) return direct;
    const first = parts[0] ?? field;
    const last = parts[parts.length - 1] ?? field;
    const index = parts.find((p) => /^\d+$/.test(p));
    const base = FIELD_LABELS[first] ?? first;
    if (index !== undefined && first === "sections")
        return `${base} (بیت ${toFaDigits(Number(index) + 1)})`;
    return FIELD_LABELS[last] ?? base;
}

interface Rule {
    re: RegExp;
    fa: (match: RegExpMatchArray) => string;
}

// Persian translations of class-validator default messages (the part after the field name).
const RULES: Rule[] = [
    { re: /^should not be empty$/, fa: () => "نباید خالی باشد." },
    { re: /^must be a string$/, fa: () => "باید متن باشد." },
    {
        re: /^must be a UUID$/,
        fa: () => "شناسهٔ معتبری نیست (باید UUID باشد)."
    },
    {
        re: /^must be longer than or equal to (\d+) characters?$/,
        fa: (m) => `باید دست‌کم ${toFaDigits(m[1])} نویسه باشد.`
    },
    {
        re: /^must be shorter than or equal to (\d+) characters?$/,
        fa: (m) => `نباید بیش از ${toFaDigits(m[1])} نویسه باشد.`
    },
    { re: /^must be a boolean value$/, fa: () => "باید «بله» یا «خیر» باشد." },
    {
        re: /^must be a number conforming to the specified constraints$/,
        fa: () => "باید عدد باشد."
    },
    { re: /^must be an integer number$/, fa: () => "باید عدد صحیح باشد." },
    { re: /^must be a positive number$/, fa: () => "باید عدد مثبت باشد." },
    {
        re: /^must not be less than (-?\d+(?:\.\d+)?)$/,
        fa: (m) => `نباید کمتر از ${toFaDigits(m[1])} باشد.`
    },
    {
        re: /^must not be greater than (-?\d+(?:\.\d+)?)$/,
        fa: (m) => `نباید بیشتر از ${toFaDigits(m[1])} باشد.`
    },
    {
        re: /^must be a valid ISO 8601 date string$/,
        fa: () => "تاریخ معتبری نیست."
    },
    { re: /^must be a Date instance$/, fa: () => "تاریخ معتبری نیست." },
    {
        re: /^must be one of the following values: (.+)$/,
        fa: (m) =>
            `باید یکی از این مقادیر باشد: ${m[1].split(/,\s*/).join("، ")}.`
    },
    { re: /^must be an array$/, fa: () => "باید فهرست باشد." },
    {
        re: /^must contain at least (\d+) elements?$/,
        fa: (m) => `باید دست‌کم ${toFaDigits(m[1])} مورد داشته باشد.`
    },
    { re: /^must be an object$/, fa: () => "ساختار معتبری ندارد." },
    { re: /^must be a valid enum value$/, fa: () => "مقدار مجازی نیست." }
];

export function translateValidationMessage(raw: string): TranslatedValidation {
    const text = raw.trim();

    const forbidden = /^property (\S+) should not exist$/.exec(text);
    if (forbidden)
        return {
            field: forbidden[1],
            message: "این فیلد مجاز نیست.",
            matched: true,
            original: raw
        };

    const space = text.indexOf(" ");
    if (space <= 0)
        return { field: null, message: raw, matched: false, original: raw };

    const field = text.slice(0, space);
    const rest = text.slice(space + 1);
    for (const rule of RULES) {
        const match = rest.match(rule.re);
        if (match)
            return {
                field,
                message: rule.fa(match),
                matched: true,
                original: raw
            };
    }
    return { field, message: raw, matched: false, original: raw };
}

export function mapValidationErrors(
    messages: string[],
    knownFields: readonly string[]
): { fieldErrors: Record<string, string>; unmatched: string[] } {
    const fieldErrors: Record<string, string> = {};
    const unmatched: string[] = [];

    for (const raw of messages) {
        const t = translateValidationMessage(raw);
        if (t.matched && t.field && knownFields.includes(t.field)) {
            const prev = fieldErrors[t.field];
            fieldErrors[t.field] = prev ? `${prev} ${t.message}` : t.message;
        } else if (t.field) {
            unmatched.push(
                `${fieldLabel(t.field)}: ${t.matched ? t.message : t.original}`
            );
        } else {
            unmatched.push(t.original);
        }
    }
    return { fieldErrors, unmatched };
}

/** Human-friendly title/detail for inline error states. */
export function errorSummary(error: unknown): {
    title: string;
    detail: string | null;
} {
    if (!isApiRequestError(error)) {
        return {
            title: "خطای پیش‌بینی‌نشده‌ای رخ داد.",
            detail: error instanceof Error ? error.message : null
        };
    }
    switch (error.kind) {
        case "network":
            return {
                title: "ارتباط با سرور برقرار نشد.",
                detail: "اتصال شبکه و روشن بودن سرور را بررسی کنید."
            };
        case "server":
            return {
                title: "سرور با خطا روبه‌رو شد.",
                detail: error.messages.join(" ")
            };
        case "not-found":
            return {
                title: "مورد خواسته‌شده پیدا نشد.",
                detail: error.messages.join(" ")
            };
        case "validation":
            return {
                title: "برخی مقادیر ارسالی معتبر نیستند.",
                detail: error.messages.join("\n")
            };
        case "business":
            return {
                title: "سرور این درخواست را نپذیرفت.",
                detail: error.messages.join(" ")
            };
        default:
            return {
                title: `درخواست ناموفق بود (کد ${toFaDigits(error.status)}).`,
                detail: error.messages.join(" ")
            };
    }
}
