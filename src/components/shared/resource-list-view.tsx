"use client";

import type { UseQueryResult } from "@tanstack/react-query";
import { Plus, SearchX } from "lucide-react";
import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ListUrlState } from "@/hooks/use-list-url-state";
import type { ListResult } from "@/lib/api/types";
import { DataTable, type Column } from "./data-table";
import {
    EmptyState,
    ErrorState,
    InlineError,
    TableSkeleton
} from "./list-states";
import { PaginationBar } from "./pagination-bar";
import { SearchInput } from "./search-input";

interface ResourceListViewProps<T extends { id: string }> {
    list: ListUrlState;
    query: UseQueryResult<ListResult<T>, Error>;
    columns: Column<T>[];
    rowActions?: (row: T) => ReactNode;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyDescription: ReactNode;
    createHref?: string;
    createLabel?: string;
    toolbarExtra?: ReactNode;
    /** Alternate body (e.g. poet cards) instead of the table. */
    renderBody?: (items: T[]) => ReactNode;
    caption?: string;
}

export function ResourceListView<T extends { id: string }>({
    list,
    query,
    columns,
    rowActions,
    searchPlaceholder,
    emptyTitle,
    emptyDescription,
    createHref,
    createLabel,
    toolbarExtra,
    renderBody,
    caption
}: ResourceListViewProps<T>) {
    const data = query.data;
    const { page, setPage } = list;

    // After deleting the last row of the last page, step back to an existing page.
    useEffect(() => {
        if (data && data.totalPages > 0 && page > data.totalPages)
            setPage(data.totalPages);
    }, [data, page, setPage]);

    let body: ReactNode;
    if (query.isPending) {
        body = (
            <TableSkeleton
                columns={columns.length + (rowActions ? 1 : 0)}
                rows={Math.min(list.pageSize, 8)}
            />
        );
    } else if (query.isError && !data) {
        body = (
            <ErrorState
                error={query.error}
                onRetry={() => void query.refetch()}
            />
        );
    } else if (!data || data.items.length === 0) {
        body = list.query ? (
            <EmptyState
                icon={SearchX}
                title={`نتیجه‌ای برای «${list.query}» پیدا نشد`}
                description="عبارت دیگری را امتحان کنید یا جست‌وجو را پاک کنید."
                action={
                    <Button
                        variant="outline"
                        onClick={() => list.setSearchText("")}
                    >
                        پاک کردن جست‌وجو
                    </Button>
                }
            />
        ) : (
            <EmptyState
                title={emptyTitle}
                description={emptyDescription}
                action={
                    createHref ? (
                        <Button asChild>
                            <Link href={createHref}>
                                <Plus />
                                {createLabel ?? "ایجاد"}
                            </Link>
                        </Button>
                    ) : undefined
                }
            />
        );
    } else {
        body = renderBody ? (
            renderBody(data.items)
        ) : (
            <DataTable
                columns={columns}
                rows={data.items}
                rowActions={rowActions}
                caption={caption}
            />
        );
    }

    const refetching = query.isFetching && !query.isPending;

    return (
        <Card className="overflow-hidden">
            <div className="relative flex flex-wrap items-center gap-3 border-b p-3 sm:p-4">
                <SearchInput
                    className="w-full sm:max-w-xs"
                    value={list.searchText}
                    onChange={list.setSearchText}
                    placeholder={searchPlaceholder}
                    isPending={list.isDebouncing || refetching}
                />
                {toolbarExtra ? (
                    <div className="ms-auto flex flex-wrap items-center gap-2">
                        {toolbarExtra}
                    </div>
                ) : null}
                {refetching ? (
                    <div
                        aria-hidden
                        className="absolute inset-x-0 bottom-0 h-0.5 animate-pulse bg-primary/60"
                    />
                ) : null}
            </div>
            {query.isError && data ? (
                <InlineError
                    error={query.error}
                    onRetry={() => void query.refetch()}
                />
            ) : null}
            <div aria-busy={query.isFetching} aria-live="polite">
                {body}
            </div>
            {data && data.items.length > 0 ? (
                <div className="border-t">
                    <PaginationBar
                        page={list.page}
                        totalPages={data.totalPages}
                        total={data.total}
                        pageSize={list.pageSize}
                        onPageChange={list.setPage}
                        onPageSizeChange={list.setPageSize}
                    />
                </div>
            ) : null}
        </Card>
    );
}
