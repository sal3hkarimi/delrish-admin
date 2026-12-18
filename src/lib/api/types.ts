// Single source of API types. Tag and Collection shapes are assumed; adjust them here.

export type Uuid = string;
export type IsoDateTime = string;

export interface PageMeta {
    page: number;
    limit: number;
    count: number;
    totalItems: number;
    totalPage: number;
}

export interface ApiSuccess<T> {
    success: true;
    message: string;
    statusCode: number;
    data: T;
    metaData?: PageMeta;
}

export interface ApiError {
    success: false;
    message: string | string[];
    statusCode: number;
}

export type ApiEnvelope<T> = ApiSuccess<T> | ApiError;

export interface BaseEntity {
    id: Uuid;
    intId: number;
    createdAt: IsoDateTime;
    updatedAt: IsoDateTime;
}

export interface Category extends BaseEntity {
    name: string;
    slug: string;
    parentId: Uuid | null;
    description: string | null;
    isActive: boolean;
}

/** Shared shape of PoemType, Tag and Collection. */
export interface SimpleEntity extends BaseEntity {
    name: string;
    slug: string;
    description: string | null;
}

export type PoemType = SimpleEntity;
export type Tag = SimpleEntity;
export type Collection = SimpleEntity;

export const POET_PLACES = [
    "شیراز",
    "طوس",
    "نیشابور",
    "بلخ",
    "ری",
    "اصفهان"
] as const;
export type PoetPlace = (typeof POET_PLACES)[number];

export function isPoetPlace(value: unknown): value is PoetPlace {
    return (
        typeof value === "string" &&
        (POET_PLACES as readonly string[]).includes(value)
    );
}

export interface Poet extends BaseEntity {
    firstName: string;
    lastName: string;
    slug: string;
    displayName: string;
    penName: string | null;
    biography: string | null;
    /** ISO datetime such as "1315-01-01T00:00:00.000Z"; only the year is meaningful. */
    birthYear: IsoDateTime | null;
    deathYear: IsoDateTime | null;
    /** Typed as string because stored values may fall outside the documented enum. */
    birthPlace: string | null;
    deathPlace: string | null;
}

export interface Poem extends BaseEntity {
    title: string;
    slug: string;
    description: string | null;
    publishedAt: string | null;
    categoryId: Uuid;
    category: Category;
    typeId: Uuid;
    type: PoemType;
    poetId: Uuid | null;
    poet: Poet | null;
}

export interface PoemStanza {
    id: Uuid;
    intId: number;
    index: number;
    description: string | null;
}

export interface PoemLine {
    id: Uuid;
    intId: number;
    position: number;
    content: string;
}

export interface PoemSection {
    id: Uuid;
    intId: number;
    position: number;
    stanzaIndex: number | null;
    lines: PoemLine[];
}

export interface PoemFull extends Poem {
    stanzas: PoemStanza[];
    sections: PoemSection[];
    /** "\n" between hemistichs, "\n\n" between bayts, "\n\n---\n\n" between stanzas. */
    text: string;
}

export interface ListParams {
    page: number;
    pageSize: number;
    query?: string;
}

export interface ListResult<T> {
    items: T[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
}

/* ---------- Requests ---------- */

export interface CreateCategoryRequest {
    name: string;
    slug?: string;
    description?: string;
    isActive?: boolean;
    parentId?: Uuid;
}

export interface UpdateCategoryRequest {
    name?: string;
    slug?: string;
    description?: string | null;
    isActive?: boolean;
    parentId?: Uuid | null;
}

export type CategoryDeleteStrategy = "block" | "reparent";

export interface CreateSimpleEntityRequest {
    name: string;
    slug?: string;
    description?: string | null;
}

export interface UpdateSimpleEntityRequest {
    name?: string;
    slug?: string;
    description?: string | null;
}

export type CreateTagRequest = CreateSimpleEntityRequest;
export type UpdateTagRequest = UpdateSimpleEntityRequest;
export type CreateCollectionRequest = CreateSimpleEntityRequest;
export type UpdateCollectionRequest = UpdateSimpleEntityRequest;
export type CreateTypeRequest = CreateSimpleEntityRequest;
export type UpdateTypeRequest = UpdateSimpleEntityRequest;

export interface CreatePoetRequest {
    firstName: string;
    lastName: string;
    slug?: string;
    displayName?: string;
    penName?: string;
    biography?: string;
    birthYear?: string;
    deathYear?: string;
    birthPlace?: PoetPlace;
    deathPlace?: PoetPlace;
}

export interface UpdatePoetRequest {
    firstName?: string;
    lastName?: string;
    slug?: string;
    displayName?: string;
    penName?: string | null;
    biography?: string | null;
    birthYear?: string | null;
    deathYear?: string | null;
    birthPlace?: PoetPlace | null;
    deathPlace?: PoetPlace | null;
}

export interface PoemSectionRequest {
    /** Zero-based; omitted for poems without stanzas. */
    stanzaIndex?: number;
    lines: string[];
}

export interface PoemMetaRequest {
    title: string;
    slug?: string;
    description?: string;
    publishedAt?: string;
    categoryId: Uuid;
    typeId: Uuid;
    poetId?: Uuid;
}

export interface CreatePoemRequest extends PoemMetaRequest {
    sections?: PoemSectionRequest[];
}

export const POEM_LAYOUTS = ["auto", "blank-line", "paired", "single"] as const;
export type PoemLayout = (typeof POEM_LAYOUTS)[number];
export type ResolvedPoemLayout = Exclude<PoemLayout, "auto">;

export interface PoemTextSourceRequest {
    text: string;
    layout?: PoemLayout;
    linesPerSection?: number;
}

export interface CreatePoemFromTextRequest
    extends PoemMetaRequest, PoemTextSourceRequest {}

export interface UpdatePoemRequest {
    title?: string;
    slug?: string;
    description?: string | null;
    publishedAt?: string | null;
    categoryId?: Uuid;
    typeId?: Uuid;
    poetId?: Uuid | null;
}

export interface ReplacePoemContentRequest {
    sections: PoemSectionRequest[];
}

/* ---------- Parse ---------- */

export interface ParseIssue {
    code: string;
    /** 1-based bayt number across the whole poem. */
    section: number;
    /** Already in Persian. */
    message: string;
}

export interface ParseResult {
    valid: boolean;
    layout: ResolvedPoemLayout;
    stats: { stanzas: number; sections: number; lines: number };
    structure: { sections: { stanzaIndex: number | null; lines: string[] }[] };
    stanzas: {
        index: number | null;
        sections: { position: number; lines: string[] }[];
    }[];
    text: string;
    errors: ParseIssue[];
    warnings: ParseIssue[];
}
