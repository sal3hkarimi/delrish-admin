import { z } from "zod";
import { toFaDigits } from "@/lib/persian/digits";

export const msg = {
    required: (label: string) => `${label} الزامی است.`,
    min: (label: string, n: number) =>
        `${label} باید دست‌کم ${toFaDigits(n)} نویسه باشد.`,
    max: (label: string, n: number) =>
        `${label} نباید بیش از ${toFaDigits(n)} نویسه باشد.`
};

/** Slugs may be Persian; only whitespace and URL-breaking characters are rejected. */
export const SLUG_PATTERN = /^[^\s/?#%\\]*$/u;

export function slugSchema(max = 255) {
    return z
        .string()
        .trim()
        .max(max, msg.max("نامک", max))
        .regex(
            SLUG_PATTERN,
            "نامک نباید فاصله یا یکی از نویسه‌های / ? # % \\ داشته باشد."
        );
}

export function nameSchema(label: string, min: number, max: number) {
    return z
        .string()
        .trim()
        .min(
            Math.max(min, 1),
            min <= 1 ? msg.required(label) : msg.min(label, min)
        )
        .max(max, msg.max(label, max));
}

export function optionalTextSchema(label: string, max: number) {
    return z.string().max(max, msg.max(label, max));
}

export function emptyToUndefined(
    value: string | null | undefined
): string | undefined {
    const trimmed = value?.trim() ?? "";
    return trimmed === "" ? undefined : trimmed;
}

export function emptyToNull(value: string | null | undefined): string | null {
    const trimmed = value?.trim() ?? "";
    return trimmed === "" ? null : trimmed;
}

export function stripUndefined<T extends object>(value: T): T {
    return Object.fromEntries(
        Object.entries(value).filter(([, v]) => v !== undefined)
    ) as T;
}

function sameValue(a: unknown, b: unknown): boolean {
    return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

/**
 * Keeps only keys whose API-shaped value changed. Both sides must be produced
 * by the same mapper so untouched fields never appear in the PATCH body.
 */
export function diffPayload<T extends object>(next: T, prev: T): Partial<T> {
    const out: Partial<T> = {};
    for (const key of Object.keys(next) as Array<keyof T>) {
        if (!sameValue(next[key], prev[key])) out[key] = next[key];
    }
    return stripUndefined(out);
}
