"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ListParams } from "@/lib/api/types";
import { useDebouncedValue } from "./use-debounced-value";

export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

function readPositiveInt(raw: string | null, fallback: number): number {
    const n = Number(raw);
    return Number.isInteger(n) && n > 0 ? n : fallback;
}

export interface ListUrlState {
    page: number;
    pageSize: number;
    /** Committed (debounced) search, as in the URL. */
    query: string;
    /** Live input value. */
    searchText: string;
    setSearchText: (value: string) => void;
    setPage: (page: number) => void;
    setPageSize: (size: number) => void;
    params: ListParams;
    isDebouncing: boolean;
}

/** URL keys mirror the API: ?page=2&page-size=20&query=… */
export function useListUrlState(defaultPageSize = 10): ListUrlState {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const page = readPositiveInt(searchParams.get("page"), 1);
    const rawSize = readPositiveInt(
        searchParams.get("page-size"),
        defaultPageSize
    );
    const pageSize = (PAGE_SIZE_OPTIONS as readonly number[]).includes(rawSize)
        ? rawSize
        : defaultPageSize;
    const query = searchParams.get("query") ?? "";

    const [searchText, setSearchText] = useState(query);
    const debounced = useDebouncedValue(searchText, 400);
    const queryRef = useRef(query);
    const pushedRef = useRef<string | null>(null);

    const update = useCallback(
        (patch: Record<string, string | null>) => {
            const next = new URLSearchParams(window.location.search);
            for (const [key, value] of Object.entries(patch)) {
                if (value === null || value === "") next.delete(key);
                else next.set(key, value);
            }
            const qs = next.toString();
            router.replace(qs ? `${pathname}?${qs}` : pathname, {
                scroll: false
            });
        },
        [router, pathname]
    );

    // URL → input (back/forward or external links), ignoring our own pushes.
    useEffect(() => {
        queryRef.current = query;
        if (pushedRef.current !== null && pushedRef.current === query.trim()) {
            pushedRef.current = null;
            return;
        }
        setSearchText((prev) => (prev.trim() === query.trim() ? prev : query));
    }, [query]);

    // Debounced input → URL (resets to page 1).
    useEffect(() => {
        const trimmed = debounced.trim();
        if (trimmed === queryRef.current.trim()) return;
        pushedRef.current = trimmed;
        update({ query: trimmed || null, page: null });
    }, [debounced, update]);

    const setPage = useCallback(
        (next: number) => update({ page: next <= 1 ? null : String(next) }),
        [update]
    );
    const setPageSize = useCallback(
        (size: number) =>
            update({
                "page-size": size === defaultPageSize ? null : String(size),
                page: null
            }),
        [update, defaultPageSize]
    );

    const params = useMemo<ListParams>(
        () => ({ page, pageSize, query }),
        [page, pageSize, query]
    );

    return {
        page,
        pageSize,
        query,
        searchText,
        setSearchText,
        setPage,
        setPageSize,
        params,
        isDebouncing: searchText.trim() !== query.trim()
    };
}
