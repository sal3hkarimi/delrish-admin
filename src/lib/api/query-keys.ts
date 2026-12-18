import type { CrudResource } from "./endpoints";
import type { ListParams, PoemTextSourceRequest } from "./types";

export const qk = {
    resource: (resource: CrudResource) => [resource] as const,
    lists: (resource: CrudResource) => [resource, "list"] as const,
    list: (resource: CrudResource, params: ListParams) =>
        [
            resource,
            "list",
            {
                page: params.page,
                pageSize: params.pageSize,
                query: params.query?.trim() ?? ""
            }
        ] as const,
    detail: (resource: CrudResource, id: string) =>
        [resource, "detail", id] as const,
    count: (resource: CrudResource) => [resource, "count"] as const,
    categoryAll: () => ["category", "all"] as const,
    poemFull: (id: string) => ["poem", "full", id] as const,
    // Separate root so invalidating ['poem'] never re-runs parse requests.
    parse: (source: PoemTextSourceRequest | null) =>
        [
            "poem-parse",
            source?.text ?? "",
            source?.layout ?? "auto",
            source?.linesPerSection ?? null
        ] as const
};
