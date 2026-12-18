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
import { Button } from "@/components/ui/button";
import { useListUrlState } from "@/hooks/use-list-url-state";
import { useResourceList } from "@/lib/api/resources";
import type { SimpleEntity } from "@/lib/api/types";
import { formatJalaliDate } from "@/lib/date/jalali";
import {
    SIMPLE_ENTITY_CONFIGS,
    type SimpleEntityKind
} from "./simple-entity-config";

export function SimpleEntityList({ kind }: { kind: SimpleEntityKind }) {
    const config = SIMPLE_ENTITY_CONFIGS[kind];
    const list = useListUrlState();
    const query = useResourceList<SimpleEntity>(kind, list.params);
    const [toDelete, setToDelete] = useState<SimpleEntity | null>(null);

    const columns: Column<SimpleEntity>[] = [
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
                <Link
                    href={`${config.href}/${row.id}/edit`}
                    className="font-medium transition-colors hover:text-primary"
                >
                    {row.name}
                </Link>
            )
        },
        {
            id: "slug",
            header: "نامک",
            cell: (row) => (
                <bdi className="text-xs text-muted-foreground">{row.slug}</bdi>
            ),
            className: "hidden md:table-cell",
            headClassName: "hidden md:table-cell"
        },
        {
            id: "description",
            header: "توضیحات",
            cell: (row) =>
                row.description ? (
                    <span className="line-clamp-1 max-w-md text-muted-foreground">
                        {row.description}
                    </span>
                ) : (
                    <span className="text-muted-foreground/60">—</span>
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
                title={config.label}
                description={config.listDescription}
                breadcrumbs={[{ label: config.label }]}
                actions={
                    <Button asChild>
                        <Link href={`${config.href}/new`}>
                            <Plus />
                            {config.newLabel}
                        </Link>
                    </Button>
                }
            />
            <ResourceListView
                list={list}
                query={query}
                columns={columns}
                caption={`فهرست ${config.label}`}
                rowActions={(row) => (
                    <RowActionsMenu
                        label={row.name}
                        editHref={`${config.href}/${row.id}/edit`}
                        onDelete={() => setToDelete(row)}
                    />
                )}
                searchPlaceholder={`جست‌وجو در ${config.label}…`}
                emptyTitle={config.emptyTitle}
                emptyDescription={config.emptyDescription}
                createHref={`${config.href}/new`}
                createLabel={config.newLabel}
            />
            <DeleteEntityDialog
                resource={kind}
                target={
                    toDelete ? { id: toDelete.id, label: toDelete.name } : null
                }
                onClose={() => setToDelete(null)}
                title={`حذف ${config.singular}`}
                description={<p>{config.deleteWarning}</p>}
            />
        </>
    );
}
