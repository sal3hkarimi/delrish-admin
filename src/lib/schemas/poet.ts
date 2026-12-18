import { z } from "zod";
import {
    isPoetPlace,
    POET_PLACES,
    type CreatePoetRequest,
    type Poet,
    type UpdatePoetRequest
} from "@/lib/api/types";
import { toFaDigits } from "@/lib/persian/digits";
import {
    diffPayload,
    emptyToNull,
    emptyToUndefined,
    nameSchema,
    optionalTextSchema,
    slugSchema,
    stripUndefined
} from "./common";

const yearSchema = (label: string) =>
    z
        .string()
        .trim()
        .regex(
            /^\d{0,4}$/,
            `${label} باید عددی حداکثر ${toFaDigits(4)} رقمی باشد.`
        );

const placeSchema = z.union([z.enum(POET_PLACES), z.literal("")]);

export const poetFormSchema = z
    .object({
        firstName: nameSchema("نام", 1, 255),
        lastName: nameSchema("نام خانوادگی", 1, 255),
        slug: slugSchema(),
        displayName: optionalTextSchema("نام نمایشی", 255),
        penName: optionalTextSchema("تخلص", 255),
        biography: optionalTextSchema("زندگی‌نامه", 20000),
        birthYear: yearSchema("سال تولد"),
        deathYear: yearSchema("سال وفات"),
        birthPlace: placeSchema,
        deathPlace: placeSchema
    })
    .superRefine((v, ctx) => {
        if (
            v.birthYear &&
            v.deathYear &&
            Number(v.deathYear) < Number(v.birthYear)
        ) {
            ctx.addIssue({
                code: "custom",
                path: ["deathYear"],
                message: "سال وفات نمی‌تواند پیش از سال تولد باشد."
            });
        }
    });

export type PoetFormValues = z.infer<typeof poetFormSchema>;

export const POET_FORM_FIELDS = [
    "firstName",
    "lastName",
    "slug",
    "displayName",
    "penName",
    "biography",
    "birthYear",
    "deathYear",
    "birthPlace",
    "deathPlace"
] as const;

/** "1315-01-01T00:00:00.000Z" → "1315". */
export function apiDateToYear(value: string | null | undefined): string {
    if (!value) return "";
    const m = /^(-?\d{1,6})/.exec(value);
    if (!m) return "";
    const n = Number(m[1]);
    return Number.isFinite(n) ? String(n) : "";
}

/** "1315" → "1315-01-01". */
export function yearToApiDate(year: string): string | undefined {
    const trimmed = year.trim();
    if (!/^\d{1,4}$/.test(trimmed)) return undefined;
    return `${trimmed.padStart(4, "0")}-01-01`;
}

export function poetDefaults(poet?: Poet | null): PoetFormValues {
    return {
        firstName: poet?.firstName ?? "",
        lastName: poet?.lastName ?? "",
        slug: poet?.slug ?? "",
        displayName: poet?.displayName ?? "",
        penName: poet?.penName ?? "",
        biography: poet?.biography ?? "",
        birthYear: apiDateToYear(poet?.birthYear),
        deathYear: apiDateToYear(poet?.deathYear),
        // Stored values outside the enum cannot be selected; they stay untouched on update.
        birthPlace: isPoetPlace(poet?.birthPlace) ? poet.birthPlace : "",
        deathPlace: isPoetPlace(poet?.deathPlace) ? poet.deathPlace : ""
    };
}

export function poetCreatePayload(v: PoetFormValues): CreatePoetRequest {
    return stripUndefined({
        firstName: v.firstName.trim(),
        lastName: v.lastName.trim(),
        slug: emptyToUndefined(v.slug),
        displayName: emptyToUndefined(v.displayName),
        penName: emptyToUndefined(v.penName),
        biography: emptyToUndefined(v.biography),
        birthYear: yearToApiDate(v.birthYear),
        deathYear: yearToApiDate(v.deathYear),
        birthPlace: v.birthPlace || undefined,
        deathPlace: v.deathPlace || undefined
    });
}

function updateShape(v: PoetFormValues): UpdatePoetRequest {
    return {
        firstName: v.firstName.trim(),
        lastName: v.lastName.trim(),
        slug: emptyToUndefined(v.slug),
        displayName: emptyToUndefined(v.displayName),
        penName: emptyToNull(v.penName),
        biography: emptyToNull(v.biography),
        birthYear: yearToApiDate(v.birthYear) ?? null,
        deathYear: yearToApiDate(v.deathYear) ?? null,
        birthPlace: v.birthPlace || null,
        deathPlace: v.deathPlace || null
    };
}

export function poetUpdatePayload(
    values: PoetFormValues,
    original: Poet
): UpdatePoetRequest {
    return diffPayload(
        updateShape(values),
        updateShape(poetDefaults(original))
    );
}
