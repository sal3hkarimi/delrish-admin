import { z } from "zod";
import type {
    Category,
    CreateCategoryRequest,
    UpdateCategoryRequest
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

export const categoryFormSchema = z.object({
    name: nameSchema("نام دسته", 1, 255),
    slug: slugSchema(),
    description: optionalTextSchema("توضیحات", 2000),
    isActive: z.boolean(),
    /** Empty string = «بدون والد». */
    parentId: z.string()
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;
export const CATEGORY_FORM_FIELDS = [
    "name",
    "slug",
    "description",
    "isActive",
    "parentId"
] as const;

export function categoryDefaults(
    category?: Category | null,
    parentId?: string
): CategoryFormValues {
    return {
        name: category?.name ?? "",
        slug: category?.slug ?? "",
        description: category?.description ?? "",
        isActive: category?.isActive ?? true,
        parentId: category?.parentId ?? parentId ?? ""
    };
}

export function categoryCreatePayload(
    v: CategoryFormValues
): CreateCategoryRequest {
    return stripUndefined({
        name: v.name.trim(),
        slug: emptyToUndefined(v.slug),
        description: emptyToUndefined(v.description),
        isActive: v.isActive,
        parentId: emptyToUndefined(v.parentId)
    });
}

function updateShape(v: CategoryFormValues): UpdateCategoryRequest {
    return {
        name: v.name.trim(),
        // A cleared slug is left unchanged on update.
        slug: emptyToUndefined(v.slug),
        description: emptyToNull(v.description),
        isActive: v.isActive,
        parentId: emptyToNull(v.parentId)
    };
}

export function categoryUpdatePayload(
    values: CategoryFormValues,
    original: Category
): UpdateCategoryRequest {
    return diffPayload(
        updateShape(values),
        updateShape(categoryDefaults(original))
    );
}
