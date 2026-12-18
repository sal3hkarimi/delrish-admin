import { z } from "zod";
import type {
    PoemLayout,
    PoemMetaRequest,
    Poem,
    UpdatePoemRequest
} from "@/lib/api/types";
import {
    diffPayload,
    emptyToNull,
    emptyToUndefined,
    nameSchema,
    optionalTextSchema,
    slugSchema,
    stripUndefined
} from "./common";

/**
 * Value sent in PATCH when a published poem is switched back to draft.
 * class-validator's @IsOptional accepts null; change to '' here if the backend expects that.
 */
export const DRAFT_PUBLISHED_AT_PATCH_VALUE: string | null = null;

export const poemMetaSchema = z
    .object({
        title: nameSchema("عنوان", 2, 255),
        slug: slugSchema(),
        description: optionalTextSchema("توضیحات", 2000),
        categoryId: z.string().min(1, "انتخاب دسته‌بندی الزامی است."),
        typeId: z.string().min(1, "انتخاب نوع شعر الزامی است."),
        poetId: z.string(),
        isDraft: z.boolean(),
        /** Gregorian "YYYY-MM-DD" or ''. */
        publishedAt: z.string()
    })
    .superRefine((v, ctx) => {
        if (!v.isDraft && !/^\d{4}-\d{2}-\d{2}$/.test(v.publishedAt)) {
            ctx.addIssue({
                code: "custom",
                path: ["publishedAt"],
                message: "برای شعر منتشرشده تاریخ انتشار را انتخاب کنید."
            });
        }
    });

export type PoemMetaValues = z.infer<typeof poemMetaSchema>;

export const POEM_META_FIELDS = [
    "title",
    "slug",
    "description",
    "categoryId",
    "typeId",
    "poetId",
    "publishedAt"
] as const;

export function poemMetaDefaults(poem?: Poem | null): PoemMetaValues {
    const published = poem?.publishedAt ? poem.publishedAt.slice(0, 10) : "";
    return {
        title: poem?.title ?? "",
        slug: poem?.slug ?? "",
        description: poem?.description ?? "",
        categoryId: poem?.categoryId ?? "",
        typeId: poem?.typeId ?? "",
        poetId: poem?.poetId ?? "",
        isDraft: poem ? !poem.publishedAt : true,
        publishedAt: published
    };
}

export function poemMetaCreateFields(v: PoemMetaValues): PoemMetaRequest {
    return stripUndefined({
        title: v.title.trim(),
        slug: emptyToUndefined(v.slug),
        description: emptyToUndefined(v.description),
        publishedAt: v.isDraft ? undefined : emptyToUndefined(v.publishedAt),
        categoryId: v.categoryId,
        typeId: v.typeId,
        poetId: emptyToUndefined(v.poetId)
    });
}

function updateShape(v: PoemMetaValues): UpdatePoemRequest {
    return {
        title: v.title.trim(),
        slug: emptyToUndefined(v.slug),
        description: emptyToNull(v.description),
        publishedAt: v.isDraft
            ? DRAFT_PUBLISHED_AT_PATCH_VALUE
            : emptyToNull(v.publishedAt),
        categoryId: v.categoryId,
        typeId: v.typeId,
        poetId: emptyToNull(v.poetId)
    };
}

export function poemMetaUpdatePayload(
    values: PoemMetaValues,
    original: Poem
): UpdatePoemRequest {
    return diffPayload(
        updateShape(values),
        updateShape(poemMetaDefaults(original))
    );
}

export const POEM_LAYOUT_OPTIONS: {
    value: PoemLayout;
    label: string;
    description: string;
}[] = [
    {
        value: "auto",
        label: "خودکار",
        description:
            "سرور خودش از روی متن تشخیص می‌دهد ابیات چگونه از هم جدا شده‌اند. چیدمانی که واقعاً به کار رفته زیر پیش‌نمایش نشان داده می‌شود."
    },
    {
        value: "blank-line",
        label: "خط خالی",
        description:
            "هر خط یک مصرع است و یک خط خالی بیت تازه را آغاز می‌کند. مناسب متنی که ابیاتش با خط خالی جدا شده‌اند."
    },
    {
        value: "paired",
        label: "جفت‌جفت",
        description:
            "مصرع‌ها به‌ترتیب، چندتا‌چندتا در یک بیت قرار می‌گیرند (پیش‌فرض: دو مصرع). مناسب غزل یا مثنوی‌ای که بی‌فاصله تایپ شده است."
    },
    {
        value: "single",
        label: "تک‌مصرعی",
        description:
            "هر خط به‌تنهایی یک بیت است. مناسب شعر نو یا متنی که مصرع‌بندی دوتایی ندارد."
    }
];

export const STANZA_SEPARATOR_RE = /^-{3,}$/;
