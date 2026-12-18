"use client";

import { ListTree, Plus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import {
    IntIdCell,
    RowActionsMenu,
    type Column
} from "@/components/shared/data-table";
import { ResourceListView } from "@/components/shared/resource-list-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useListUrlState } from "@/hooks/use-list-url-state";
import { useAllCategories } from "@/lib/api/categories";
import { useResourceList } from "@/lib/api/resources";
import type { Category } from "@/lib/api/types";
import { formatJalaliDate } from "@/lib/date/jalali";
import { CategoryDeleteDialog } from "./category-delete-dialog";

export function CategoryList() {
    const list = useListUrlState();
    const query = useResourceList<Category>("category", list.params);
    const all = useAllCategories();
    const byId = useMemo(
        () => new Map((all.data ?? []).map((c) => [c.id, c])),
        [all.data]
    );
    const [toDelete, setToDelete] = useState<Category | null>(null);

    const columns: Column<Category>[] = [
        {
            id: "intId",
            header: "#",
            cell: (row) => <IntIdCell value={row.intId} />,
            headClassName: "w-16"
        },
        {
            id: "name",
            header: "نام",
            cell: (row) => (
                <div className="flex items-center gap-2">
                    <Link
                        href={`/categories/${row.id}/edit`}
                        className="font-medium transition-colors hover:text-primary"
                    >
                        {row.name}
                    </Link>
                    {!row.isActive ? (
                        <Badge variant="secondary">غیرفعال</Badge>
                    ) : null}
                </div>
            )
        },
        {
            id: "parent",
            header: "والد",
            cell: (row) => {
                if (!row.parentId)
                    return (
                        <span className="text-xs text-muted-foreground">
                            دستهٔ اصلی
                        </span>
                    );
                if (all.isPending) return <Skeleton className="h-4 w-20" />;
                const parent = byId.get(row.parentId);
                return parent ? (
                    <Link
                        href={`/categories/${parent.id}/edit`}
                        className="text-sm text-muted-foreground hover:text-primary"
                    >
                        {parent.name}
                    </Link>
                ) : (
                    <span className="text-xs text-muted-foreground">
                        نامشخص
                    </span>
                );
            },
            className: "hidden md:table-cell",
            headClassName: "hidden md:table-cell"
        },
        {
            id: "slug",
            header: "نامک",
            cell: (row) => (
                <bdi className="text-xs text-muted-foreground">{row.slug}</bdi>
            ),
            className: "hidden lg:table-cell",
            headClassName: "hidden lg:table-cell"
        },
        {
            id: "createdAt",
            header: "تاریخ ایجاد",
            cell: (row) => (
                <span className="text-xs tabular-nums text-muted-foreground">
                    {formatJalaliDate(new Date(row.createdAt))}
                </span>
            ),
            className: "hidden sm:table-cell",
            headClassName: "hidden sm:table-cell"
        }
    ];

    return (
        <>
            <PageHeader
                title="دسته‌بندی‌ها"
                description="دسته‌ها ساختار درختی دارند؛ هر دسته می‌تواند زیردسته داشته باشد."
                breadcrumbs={[{ label: "دسته‌بندی‌ها" }]}
                actions={
                    <>
                        <Button asChild variant="outline">
                            <Link href="/categories/tree">
                                <ListTree />
                                نمای درختی
                            </Link>
                        </Button>
                        <Button asChild>
                            <Link href="/categories/new">
                                <Plus />
                                دستهٔ تازه
                            </Link>
                        </Button>
                    </>
                }
            />
            <ResourceListView
                list={list}
                query={query}
                columns={columns}
                caption="فهرست دسته‌بندی‌ها"
                rowActions={(row) => (
                    <RowActionsMenu
                        label={row.name}
                        editHref={`/categories/${row.id}/edit`}
                        onDelete={() => setToDelete(row)}
                    />
                )}
                searchPlaceholder="جست‌وجو در دسته‌ها…"
                emptyTitle="هنوز دسته‌ای نساخته‌اید"
                emptyDescription="هر شعر باید در یک دسته قرار بگیرد. نخستین دسته را بسازید."
                createHref="/categories/new"
                createLabel="دستهٔ تازه"
            />
            <CategoryDeleteDialog
                category={toDelete}
                onClose={() => setToDelete(null)}
            />
        </>
    );
}
