import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient,
    type QueryClient
} from "@tanstack/react-query";
import {
    apiGet,
    apiList,
    apiMutate,
    extractId,
    type QueryParams
} from "./client";
import { resourceEndpoints, type CrudResource } from "./endpoints";
import { qk } from "./query-keys";
import type { ListParams, ListResult } from "./types";

export async function invalidateResource(
    queryClient: QueryClient,
    resource: CrudResource
): Promise<void> {
    const tasks: Promise<void>[] = [
        queryClient.invalidateQueries({ queryKey: qk.resource(resource) })
    ];
    // Poems embed category, type and poet, so their cached copies go stale as well.
    if (resource === "category" || resource === "type" || resource === "poet") {
        tasks.push(
            queryClient.invalidateQueries({ queryKey: qk.resource("poem") })
        );
    }
    await Promise.all(tasks);
}

export function useResourceList<T>(
    resource: CrudResource,
    params: ListParams,
    options: { enabled?: boolean } = {}
) {
    return useQuery({
        queryKey: qk.list(resource, params),
        queryFn: ({ signal }) =>
            apiList<T>(resourceEndpoints[resource].list, params, signal),
        placeholderData: keepPreviousData,
        enabled: options.enabled ?? true
    });
}

export function useResourceDetail<T>(
    resource: CrudResource,
    id: string | undefined
) {
    return useQuery({
        queryKey: qk.detail(resource, id ?? ""),
        queryFn: ({ signal }) =>
            apiGet<T>(
                resourceEndpoints[resource].one(id as string),
                undefined,
                signal
            ),
        enabled: Boolean(id)
    });
}

/** Total items via metaData.totalItems with page-size=1. */
export function useResourceCount(resource: CrudResource) {
    return useQuery({
        queryKey: qk.count(resource),
        queryFn: async ({ signal }) =>
            (
                await apiList<unknown>(
                    resourceEndpoints[resource].list,
                    { page: 1, pageSize: 1 },
                    signal
                )
            ).total
    });
}

export interface CreateResult {
    /** Null when the backend returned an empty body. */
    id: string | null;
}

export function useCreateResource<TBody>(resource: CrudResource) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (body: TBody): Promise<CreateResult> => {
            const data = await apiMutate<unknown>(
                "POST",
                resourceEndpoints[resource].list,
                body
            );
            return { id: extractId(data) };
        },
        onSuccess: () => invalidateResource(queryClient, resource)
    });
}

export function useUpdateResource<TBody, TEntity>(resource: CrudResource) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, body }: { id: string; body: TBody }) =>
            apiMutate<TEntity>(
                "PATCH",
                resourceEndpoints[resource].one(id),
                body
            ),
        onSuccess: async (data, { id }) => {
            if (data && typeof data === "object")
                queryClient.setQueryData(qk.detail(resource, id), data);
            await invalidateResource(queryClient, resource);
        }
    });
}

type Identified = { id: string };

/** Optimistically removes the row from every cached page of this resource. */
export function useDeleteResource(resource: CrudResource) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, query }: { id: string; query?: QueryParams }) =>
            apiMutate<null>(
                "DELETE",
                resourceEndpoints[resource].one(id),
                undefined,
                query
            ),
        onMutate: async ({ id }) => {
            await queryClient.cancelQueries({ queryKey: qk.lists(resource) });
            const snapshots = queryClient.getQueriesData<
                ListResult<Identified>
            >({ queryKey: qk.lists(resource) });
            for (const [key, data] of snapshots) {
                if (!data) continue;
                const had = data.items.some((item) => item.id === id);
                queryClient.setQueryData<ListResult<Identified>>(key, {
                    ...data,
                    items: data.items.filter((item) => item.id !== id),
                    total: had ? Math.max(0, data.total - 1) : data.total
                });
            }
            return { snapshots };
        },
        onError: (_error, _variables, context) => {
            context?.snapshots.forEach(([key, data]) =>
                queryClient.setQueryData(key, data)
            );
        },
        onSettled: () => invalidateResource(queryClient, resource)
    });
}
