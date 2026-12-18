import type { ApiSuccess, ListParams, ListResult, PageMeta } from "./types";

export type ApiErrorKind =
    | "validation"
    | "business"
    | "not-found"
    | "network"
    | "server"
    | "client";

export class ApiRequestError extends Error {
    readonly status: number;
    readonly kind: ApiErrorKind;
    readonly messages: string[];
    readonly body: unknown;

    constructor(params: {
        status: number;
        kind: ApiErrorKind;
        messages: string[];
        body?: unknown;
    }) {
        super(
            params.messages[0] ?? `Request failed with status ${params.status}`
        );
        this.name = "ApiRequestError";
        this.status = params.status;
        this.kind = params.kind;
        this.messages = params.messages;
        this.body = params.body ?? null;
    }
}

export function isApiRequestError(error: unknown): error is ApiRequestError {
    return error instanceof ApiRequestError;
}

export function isAbortError(error: unknown): boolean {
    return error instanceof DOMException && error.name === "AbortError";
}

const PROXY_PREFIX = "/api/proxy";

type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryValue>;
export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface RequestOptions {
    method?: HttpMethod;
    query?: QueryParams;
    body?: unknown;
    signal?: AbortSignal;
}

export interface ApiResponse<T> {
    status: number;
    data: T | null;
    metaData: PageMeta | null;
    message: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function buildUrl(path: string, query?: QueryParams): string {
    const params = new URLSearchParams();
    if (query) {
        for (const [key, value] of Object.entries(query)) {
            if (value === undefined || value === null || value === "") continue;
            params.append(key, String(value));
        }
    }
    const qs = params.toString();
    return `${PROXY_PREFIX}${path}${qs ? `?${qs}` : ""}`;
}

function classify(status: number, rawMessage: unknown): ApiErrorKind {
    if (status === 0) return "network";
    if (status === 404) return "not-found";
    if (status >= 500) return "server";
    if (status === 400 || status === 422)
        return Array.isArray(rawMessage) ? "validation" : "business";
    if (status === 409) return "business";
    return "client";
}

function toMessages(rawMessage: unknown, fallback: string): string[] {
    if (Array.isArray(rawMessage)) return rawMessage.map((m) => String(m));
    if (typeof rawMessage === "string" && rawMessage.trim())
        return [rawMessage];
    return [fallback];
}

function toNumber(value: unknown, fallback: number): number {
    const n = typeof value === "number" ? value : Number(value);
    return Number.isFinite(n) ? n : fallback;
}

function readMeta(value: unknown): PageMeta | null {
    if (!isRecord(value)) return null;
    return {
        page: toNumber(value.page, 1),
        limit: toNumber(value.limit, 10),
        count: toNumber(value.count, 0),
        totalItems: toNumber(value.totalItems, 0),
        totalPage: toNumber(value.totalPage, 0)
    };
}

export async function apiRequest<T>(
    path: string,
    options: RequestOptions = {}
): Promise<ApiResponse<T>> {
    const { method = "GET", query, body, signal } = options;

    let response: Response;
    try {
        response = await fetch(buildUrl(path, query), {
            method,
            headers: {
                Accept: "application/json",
                ...(body !== undefined
                    ? { "Content-Type": "application/json" }
                    : {})
            },
            body: body !== undefined ? JSON.stringify(body) : undefined,
            signal,
            cache: "no-store"
        });
    } catch (error) {
        if (isAbortError(error) || signal?.aborted) throw error;
        throw new ApiRequestError({
            status: 0,
            kind: "network",
            messages: ["Network request failed"]
        });
    }

    const text = response.status === 204 ? "" : await response.text();
    let parsed: unknown = null;
    if (text) {
        try {
            parsed = JSON.parse(text);
        } catch {
            parsed = text;
        }
    }

    const envelopeFailed = isRecord(parsed) && parsed.success === false;
    if (!response.ok || envelopeFailed) {
        const rawMessage = isRecord(parsed) ? parsed.message : parsed;
        const status = response.ok
            ? toNumber(isRecord(parsed) ? parsed.statusCode : undefined, 400)
            : response.status;
        throw new ApiRequestError({
            status,
            kind: classify(status, rawMessage),
            messages: toMessages(
                rawMessage,
                response.statusText || `HTTP ${status}`
            ),
            body: parsed
        });
    }

    if (isRecord(parsed) && "success" in parsed) {
        const envelope = parsed as unknown as ApiSuccess<T>;
        return {
            status: response.status,
            data: envelope.data ?? null,
            metaData: readMeta(envelope.metaData),
            message:
                typeof envelope.message === "string" ? envelope.message : null
        };
    }

    return {
        status: response.status,
        data: (parsed as T | null) ?? null,
        metaData: null,
        message: null
    };
}

/** GET that must return data. */
export async function apiGet<T>(
    path: string,
    query?: QueryParams,
    signal?: AbortSignal
): Promise<T> {
    const result = await apiRequest<T>(path, { query, signal });
    if (result.data === null) {
        throw new ApiRequestError({
            status: result.status,
            kind: "server",
            messages: ["Empty response body"]
        });
    }
    return result.data;
}

export function normalizeList<T>(
    items: T[],
    meta: PageMeta | null,
    params: ListParams
): ListResult<T> {
    return {
        items,
        total: meta?.totalItems ?? items.length,
        page: meta?.page ?? params.page,
        pageSize: meta?.limit ?? params.pageSize,
        totalPages: meta?.totalPage ?? (items.length > 0 ? 1 : 0)
    };
}

export async function apiList<T>(
    path: string,
    params: ListParams,
    signal?: AbortSignal
): Promise<ListResult<T>> {
    const result = await apiRequest<T[]>(path, {
        query: {
            page: params.page,
            "page-size": params.pageSize,
            query: params.query?.trim() || undefined
        },
        signal
    });
    return normalizeList(
        Array.isArray(result.data) ? result.data : [],
        result.metaData,
        params
    );
}

/** Mutations may legitimately return an empty body (201 without body, 204). */
export async function apiMutate<T>(
    method: Exclude<HttpMethod, "GET">,
    path: string,
    body?: unknown,
    query?: QueryParams
): Promise<T | null> {
    const result = await apiRequest<T>(path, { method, body, query });
    return result.data;
}

export function extractId(data: unknown): string | null {
    return isRecord(data) && typeof data.id === "string" && data.id.length > 0
        ? data.id
        : null;
}
