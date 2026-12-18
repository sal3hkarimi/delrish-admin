// Server-only helpers for the API proxy. Never import this from client components.

const DEFAULT_API_BASE_URL = "http://localhost:3333";

export function getApiBaseUrl(): string {
    const raw = process.env.API_BASE_URL?.trim();
    return (raw && raw.length > 0 ? raw : DEFAULT_API_BASE_URL).replace(
        /\/+$/,
        ""
    );
}

/**
 * Single place for upstream authentication. Today: optional static bearer token.
 * Replace this function when real auth (session, refresh tokens…) is added.
 */
export function getUpstreamAuthHeaders(): Record<string, string> {
    const token = process.env.API_TOKEN?.trim();
    return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Returns null for paths outside the backend API or containing dot segments. */
export function buildUpstreamUrl(
    segments: string[],
    search: URLSearchParams
): URL | null {
    if (segments.length === 0 || segments[0] !== "api") return null;
    if (
        segments.some(
            (segment) =>
                segment === "." || segment === ".." || segment.length === 0
        )
    )
        return null;

    // Segments arrive decoded; re-encode each one but keep its exact casing.
    const path = segments
        .map((segment) => encodeURIComponent(segment))
        .join("/");
    const url = new URL(`${getApiBaseUrl()}/${path}`);
    search.forEach((value, key) => url.searchParams.append(key, value));
    return url;
}
