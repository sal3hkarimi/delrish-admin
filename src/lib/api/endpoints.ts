const BASE = "/api/v1/poetry";

export type CrudResource =
    | "category"
    | "collection"
    | "poet"
    | "tag"
    | "type"
    | "poem";

export interface ResourceEndpoints {
    list: string;
    one: (id: string) => string;
}

const enc = (value: string) => encodeURIComponent(value);

// Paths are case-sensitive: collections live under "/Collection" with a capital C.
export const resourceEndpoints: Record<CrudResource, ResourceEndpoints> = {
    category: {
        list: `${BASE}/category`,
        one: (id) => `${BASE}/category/${enc(id)}`
    },
    collection: {
        list: `${BASE}/Collection`,
        one: (id) => `${BASE}/Collection/${enc(id)}`
    },
    poet: { list: `${BASE}/poet`, one: (id) => `${BASE}/poet/${enc(id)}` },
    tag: { list: `${BASE}/tag`, one: (id) => `${BASE}/tag/${enc(id)}` },
    type: { list: `${BASE}/type`, one: (id) => `${BASE}/type/${enc(id)}` },
    poem: { list: `${BASE}/poem`, one: (id) => `${BASE}/poem/${enc(id)}` }
};

export const poemEndpoints = {
    fromText: `${BASE}/poem/from-text`,
    parse: `${BASE}/poem/parse`,
    full: (id: string) => `${BASE}/poem/${enc(id)}/full`,
    content: (id: string) => `${BASE}/poem/${enc(id)}/content`,
    contentText: (id: string) => `${BASE}/poem/${enc(id)}/content/text`
} as const;
