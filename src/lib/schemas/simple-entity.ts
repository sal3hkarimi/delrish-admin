import { z } from "zod";
import type {
    CreateSimpleEntityRequest,
    SimpleEntity,
    UpdateSimpleEntityRequest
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

export interface SimpleEntityLimits {
    nameMin: number;
    nameMax: number;
    slugMax: number;
    descriptionMax: number;
}

export function makeSimpleEntitySchema(
    nameLabel: string,
    limits: SimpleEntityLimits
) {
    return z.object({
        name: nameSchema(nameLabel, limits.nameMin, limits.nameMax),
        slug: slugSchema(limits.slugMax),
        description: optionalTextSchema("توضیحات", limits.descriptionMax)
    });
}

export interface SimpleEntityFormValues {
    name: string;
    slug: string;
    description: string;
}

export const SIMPLE_ENTITY_FORM_FIELDS = [
    "name",
    "slug",
    "description"
] as const;

export function simpleEntityDefaults(
    entity?: SimpleEntity | null
): SimpleEntityFormValues {
    return {
        name: entity?.name ?? "",
        slug: entity?.slug ?? "",
        description: entity?.description ?? ""
    };
}

export function simpleEntityCreatePayload(
    v: SimpleEntityFormValues
): CreateSimpleEntityRequest {
    return stripUndefined({
        name: v.name.trim(),
        slug: emptyToUndefined(v.slug),
        description: emptyToUndefined(v.description)
    });
}

function updateShape(v: SimpleEntityFormValues): UpdateSimpleEntityRequest {
    return {
        name: v.name.trim(),
        slug: emptyToUndefined(v.slug),
        description: emptyToNull(v.description)
    };
}

export function simpleEntityUpdatePayload(
    values: SimpleEntityFormValues,
    original: SimpleEntity
): UpdateSimpleEntityRequest {
    return diffPayload(
        updateShape(values),
        updateShape(simpleEntityDefaults(original))
    );
}
