import type { NextRequest } from "next/server";
import {
    buildUpstreamUrl,
    getUpstreamAuthHeaders
} from "@/lib/server/upstream";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = { params: Promise<{ path: string[] }> };

const FORWARDED_REQUEST_HEADERS = [
    "accept",
    "accept-language",
    "content-type"
] as const;
const FORWARDED_RESPONSE_HEADERS = [
    "content-type",
    "cache-control",
    "etag",
    "last-modified"
] as const;

function errorEnvelope(statusCode: number, message: string): Response {
    return Response.json(
        { success: false, statusCode, message },
        { status: statusCode }
    );
}

async function handle(
    request: NextRequest,
    context: RouteContext
): Promise<Response> {
    const { path } = await context.params;
    const target = buildUpstreamUrl(path ?? [], request.nextUrl.searchParams);
    if (!target) return errorEnvelope(404, "Unknown proxy path");

    const headers = new Headers();
    for (const name of FORWARDED_REQUEST_HEADERS) {
        const value = request.headers.get(name);
        if (value) headers.set(name, value);
    }
    for (const [name, value] of Object.entries(getUpstreamAuthHeaders()))
        headers.set(name, value);

    const hasBody = request.method !== "GET" && request.method !== "HEAD";
    const body = hasBody ? await request.arrayBuffer() : undefined;

    let upstream: Response;
    try {
        upstream = await fetch(target, {
            method: request.method,
            headers,
            body: body && body.byteLength > 0 ? body : undefined,
            cache: "no-store",
            redirect: "manual",
            signal: request.signal
        });
    } catch (error) {
        if (request.signal.aborted) return new Response(null, { status: 499 });
        const reason = error instanceof Error ? error.message : "unknown error";
        return errorEnvelope(502, `Upstream API is unreachable (${reason})`);
    }

    const responseHeaders = new Headers();
    for (const name of FORWARDED_RESPONSE_HEADERS) {
        const value = upstream.headers.get(name);
        if (value) responseHeaders.set(name, value);
    }

    if (upstream.status === 204 || upstream.status === 304) {
        return new Response(null, {
            status: upstream.status,
            headers: responseHeaders
        });
    }

    const payload = await upstream.arrayBuffer();
    return new Response(payload.byteLength > 0 ? payload : null, {
        status: upstream.status,
        headers: responseHeaders
    });
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
