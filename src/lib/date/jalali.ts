import {
    getDate as jGetDate,
    getDaysInMonth as jGetDaysInMonth,
    getMonth as jGetMonth,
    getYear as jGetYear,
    newDate as jNewDate
} from "date-fns-jalali";
import { toFaDigits } from "@/lib/persian/digits";

export const JALALI_MONTHS = [
    "فروردین",
    "اردیبهشت",
    "خرداد",
    "تیر",
    "مرداد",
    "شهریور",
    "مهر",
    "آبان",
    "آذر",
    "دی",
    "بهمن",
    "اسفند"
] as const;

/** Saturday-first week, as in the Iranian calendar. */
export const JALALI_WEEKDAYS = [
    "شنبه",
    "یکشنبه",
    "دوشنبه",
    "سه‌شنبه",
    "چهارشنبه",
    "پنجشنبه",
    "جمعه"
] as const;
export const JALALI_WEEKDAYS_SHORT = [
    "ش",
    "ی",
    "د",
    "س",
    "چ",
    "پ",
    "ج"
] as const;

export interface JalaliParts {
    year: number;
    /** 0-based (0 = فروردین). */
    month: number;
    day: number;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * Parses "YYYY-MM-DD" or an ISO datetime by its calendar date part only, at local noon,
 * so a date never shifts by a day across time zones.
 */
export function parseApiDate(value: string | null | undefined): Date | null {
    if (!value) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (m)
        return new Date(
            Number(m[1]),
            Number(m[2]) - 1,
            Number(m[3]),
            12,
            0,
            0,
            0
        );
    const fallback = new Date(value);
    return Number.isNaN(fallback.getTime()) ? null : fallback;
}

/** Gregorian "YYYY-MM-DD" for the API. */
export function toApiDate(date: Date): string {
    return `${String(date.getFullYear()).padStart(4, "0")}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayApiDate(): string {
    return toApiDate(new Date());
}

export function toJalaliParts(date: Date): JalaliParts {
    return {
        year: jGetYear(date),
        month: jGetMonth(date),
        day: jGetDate(date)
    };
}

export function fromJalaliParts(parts: JalaliParts): Date {
    const date = jNewDate(parts.year, parts.month, parts.day);
    date.setHours(12, 0, 0, 0);
    return date;
}

export function jalaliDaysInMonth(year: number, month: number): number {
    return jGetDaysInMonth(jNewDate(year, month, 1));
}

/** 0 = Saturday … 6 = Friday. */
export function saturdayFirstWeekday(date: Date): number {
    return (date.getDay() + 1) % 7;
}

export function formatJalaliDate(
    value: string | Date | null | undefined,
    style: "numeric" | "long" = "numeric"
): string {
    const date = value instanceof Date ? value : parseApiDate(value);
    if (!date) return "";
    const { year, month, day } = toJalaliParts(date);
    if (style === "long")
        return `${toFaDigits(day)} ${JALALI_MONTHS[month]} ${toFaDigits(year)}`;
    return toFaDigits(`${year}/${pad2(month + 1)}/${pad2(day)}`);
}

/** For createdAt/updatedAt: real instant, shown in local time. */
export function formatJalaliDateTime(iso: string | null | undefined): string {
    if (!iso) return "";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    const { year, month, day } = toJalaliParts(date);
    return toFaDigits(
        `${year}/${pad2(month + 1)}/${pad2(day)}، ${pad2(date.getHours())}:${pad2(date.getMinutes())}`
    );
}

const relative = new Intl.RelativeTimeFormat("fa", { numeric: "auto" });

export function formatRelativeFa(
    iso: string | number | null | undefined
): string {
    if (iso === null || iso === undefined) return "";
    const time = typeof iso === "number" ? iso : Date.parse(iso);
    if (Number.isNaN(time)) return "";
    const seconds = Math.round((time - Date.now()) / 1000);
    const abs = Math.abs(seconds);
    if (abs < 45) return "همین حالا";
    if (abs < 3600) return relative.format(Math.round(seconds / 60), "minute");
    if (abs < 86_400)
        return relative.format(Math.round(seconds / 3600), "hour");
    if (abs < 2_592_000)
        return relative.format(Math.round(seconds / 86_400), "day");
    return formatJalaliDateTime(new Date(time).toISOString());
}
