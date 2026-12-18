import {
    keepPreviousData,
    useMutation,
    useQuery,
    useQueryClient
} from "@tanstack/react-query";
import {
    apiGet,
    apiList,
    apiMutate,
    apiRequest,
    ApiRequestError,
    extractId
} from "./client";
import { poemEndpoints, resourceEndpoints } from "./endpoints";
import { qk } from "./query-keys";
import { invalidateResource } from "./resources";
import type {
    CreatePoemFromTextRequest,
    CreatePoemRequest,
    ParseResult,
    Poem,
    PoemFull,
    PoemTextSourceRequest,
    ReplacePoemContentRequest,
    UpdatePoemRequest
} from "./types";

export function usePoemFull(id: string | undefined) {
    return useQuery({
        queryKey: qk.poemFull(id ?? ""),
        queryFn: ({ signal }) =>
            apiGet<PoemFull>(
                poemEndpoints.full(id as string),
                undefined,
                signal
            ),
        enabled: Boolean(id)
    });
}

/* ---------- Parse ---------- */

export async function parsePoemText(
    source: PoemTextSourceRequest,
    signal?: AbortSignal
): Promise<ParseResult> {
    const result = await apiRequest<ParseResult>(poemEndpoints.parse, {
        method: "POST",
        body: source,
        signal
    });
    if (!result.data)
        throw new ApiRequestError({
            status: result.status,
            kind: "server",
            messages: ["Empty parse result"]
        });
    return result.data;
}

/**
 * Pass an already debounced source (or null to disable).
 * The signal is consumed, so TanStack Query aborts the stale request when the key changes.
 */
export function usePoemParse(source: PoemTextSourceRequest | null) {
    return useQuery({
        queryKey: qk.parse(source),
        queryFn: ({ signal }) =>
            parsePoemText(source as PoemTextSourceRequest, signal),
        enabled: source !== null && source.text.trim().length > 0,
        placeholderData: keepPreviousData,
        staleTime: 60_000,
        gcTime: 60_000,
        retry: false
    });
}

/* ---------- Create (POST /poem returns 201 with an empty body) ---------- */

export type CreatePoemInput =
    | { kind: "sections"; body: CreatePoemRequest }
    | { kind: "text"; body: CreatePoemFromTextRequest };

/**
 * Workaround for the empty 201 body: read the 5 newest poems and pick the newest one
 * whose title (and slug, when one was sent) matches. Returns null if nothing matches.
 */
export async function createPoemAndResolveId(
    input: CreatePoemInput
): Promise<string | null> {
    const path =
        input.kind === "text"
            ? poemEndpoints.fromText
            : resourceEndpoints.poem.list;
    const data = await apiMutate<unknown>("POST", path, input.body);
    const direct = extractId(data);
    if (direct) return direct;

    const recent = await apiList<Poem>(resourceEndpoints.poem.list, {
        page: 1,
        pageSize: 5
    });
    const title = input.body.title.trim();
    const slug = input.body.slug?.trim();
    const matches = recent.items
        .filter((p) => p.title.trim() === title && (!slug || p.slug === slug))
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    return matches[0]?.id ?? null;
}

export function useCreatePoem() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createPoemAndResolveId,
        onSuccess: () => invalidateResource(queryClient, "poem")
    });
}

/* ---------- Update ---------- */

function definedEntries<T extends object>(value: T): Partial<T> {
    return Object.fromEntries(
        Object.entries(value).filter(([, v]) => v !== undefined)
    ) as Partial<T>;
}

export function useUpdatePoemMeta(id: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (body: UpdatePoemRequest) =>
            apiMutate<Poem>("PATCH", resourceEndpoints.poem.one(id), body),
        onSuccess: async (data) => {
            if (data && typeof data === "object") {
                queryClient.setQueryData<PoemFull>(qk.poemFull(id), (old) =>
                    old ? { ...old, ...definedEntries(data) } : old
                );
            }
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: qk.detail("poem", id)
                }),
                queryClient.invalidateQueries({ queryKey: qk.lists("poem") })
            ]);
        }
    });
}

async function putContent(
    path: string,
    id: string,
    body: unknown
): Promise<PoemFull> {
    const data = await apiMutate<PoemFull>("PUT", path, body);
    // The endpoint returns PoemFull; only refetch if the body was unexpectedly empty.
    return data ?? apiGet<PoemFull>(poemEndpoints.full(id));
}

export function useReplacePoemContent(id: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (body: ReplacePoemContentRequest) =>
            putContent(poemEndpoints.content(id), id, body),
        onSuccess: (full) => {
            queryClient.setQueryData(qk.poemFull(id), full);
            void queryClient.invalidateQueries({ queryKey: qk.lists("poem") });
        }
    });
}

export function useReplacePoemContentText(id: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (body: PoemTextSourceRequest) =>
            putContent(poemEndpoints.contentText(id), id, body),
        onSuccess: (full) => {
            queryClient.setQueryData(qk.poemFull(id), full);
            void queryClient.invalidateQueries({ queryKey: qk.lists("poem") });
        }
    });
}
