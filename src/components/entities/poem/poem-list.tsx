"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import {
    IntIdCell,
    RowActionsMenu,
    type Column
} from "@/components/shared/data-table";
import { DeleteEntityDialog } from "@/components/shared/delete-entity-dialog";
import { ResourceListView } from "@/components/shared/resource-list-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useListUrlState } from "@/hooks/use-list-url-state";
import { useResourceList } from "@/lib/api/resources";
import type { Poem } from "@/lib/api/types";
import { formatJalaliDate } from "@/lib/date/jalali";
import { PoemStatusBadge } from "./poem-status-badge";

const muted = <span className="text-muted-foreground/60">—</span>;

export function PoemList() {
    const list = useListUrlState();
    const query = useResourceList<Poem>("poem", list.params);
    const [toDelete, setToDelete] = useState<Poem | null>(null);

    const columns: Column<Poem>[] = [
        {
            id: "intId",
            header: "#",
            cell: (row) => <IntIdCell value={row.intId} />,
            headClassName: "w-14"
        },
        {
            id: "title",
            header: "عنوان",
            cell: (row) => (
                <div className="min-w-0">
                    <Link
                        href={`/poems/${row.id}/edit`}
                        className="font-medium transition-colors hover:text-primary"
                    >
                        {row.title}
                    </Link>
                    {row.description ? (
                        <p className="line-clamp-1 max-w-xs text-xs text-muted-foreground">
                            {row.description}
                        </p>
                    ) : null}
                </div>
            )
        },
        {
            id: "type",
            header: "نوع",
            cell: (row) =>
                row.type ? (
                    <Badge variant="outline">{row.type.name}</Badge>
                ) : (
                    muted
                ),
            className: "hidden sm:table-cell",
            headClassName: "hidden sm:table-cell"
        },
        {
            id: "poet",
            header: "شاعر",
            cell: (row) =>
                row.poet ? (
                    <span className="text-sm">{row.poet.displayName}</span>
                ) : (
                    muted
                ),
            className: "hidden md:table-cell",
            headClassName: "hidden md:table-cell"
        },
        {
            id: "category",
            header: "دسته",
            cell: (row) =>
                row.category ? (
                    <span className="text-sm text-muted-foreground">
                        {row.category.name}
                    </span>
                ) : (
                    muted
                ),
            className: "hidden lg:table-cell",
            headClassName: "hidden lg:table-cell"
        },
        {
            id: "publishedAt",
            header: "تاریخ انتشار",
            cell: (row) =>
                row.publishedAt ? (
                    <span className="text-sm tabular-nums">
                        {formatJalaliDate(row.publishedAt)}
                    </span>
                ) : (
                    muted
                ),
            className: "hidden md:table-cell",
            headClassName: "hidden md:table-cell"
        },
        {
            id: "status",
            header: "وضعیت",
            cell: (row) => <PoemStatusBadge publishedAt={row.publishedAt} />
        }
    ];

    return (
        <>
            <PageHeader
                title="اشعار"
                description="همهٔ اشعار دیوان، از تازه به کهنه."
                breadcrumbs={[{ label: "اشعار" }]}
                actions={
                    <Button asChild>
                        <Link href="/poems/new">
                            <Plus />
                            شعر تازه
                        </Link>
                    </Button>
                }
            />
            <ResourceListView
                list={list}
                query={query}
                columns={columns}
                caption="فهرست اشعار"
                rowActions={(row) => (
                    <RowActionsMenu
                        label={row.title}
                        viewHref={`/poems/${row.id}`}
                        editHref={`/poems/${row.id}/edit`}
                        onDelete={() => setToDelete(row)}
                    />
                )}
                searchPlaceholder="جست‌وجو در عنوان اشعار…"
                emptyTitle="هنوز شعری ثبت نشده است"
                emptyDescription="نخستین شعر دیوان را بیفزایید؛ می‌توانید متن را یک‌جا بچسبانید یا بیت‌به‌بیت بنویسید."
                createHref="/poems/new"
                createLabel="شعر تازه"
            />
            <DeleteEntityDialog
                resource="poem"
                target={
                    toDelete ? { id: toDelete.id, label: toDelete.title } : null
                }
                onClose={() => setToDelete(null)}
                title="حذف شعر"
                description={
                    <p>همهٔ بندها، ابیات و مصرع‌های این شعر هم حذف می‌شوند.</p>
                }
            />
        </>
    );
}
