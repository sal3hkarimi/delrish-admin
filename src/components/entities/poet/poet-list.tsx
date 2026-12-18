"use client";

import { LayoutGrid, MapPin, Plus, Rows3 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
import type { Poet } from "@/lib/api/types";
import { toFaDigits } from "@/lib/persian/digits";
import { cn } from "@/lib/utils";
import { formatPoetYears } from "./poet-form";

type ViewMode = "table" | "cards";

function PenName({ value, large }: { value: string | null; large?: boolean }) {
    if (!value) return null;
    return (
        <Badge variant="gold" className={cn(large && "px-3 py-1 text-sm")}>
            تخلص: <span className="font-bold">«{value}»</span>
        </Badge>
    );
}

function PoetCard({ poet, onDelete }: { poet: Poet; onDelete: () => void }) {
    const name = poet.displayName || `${poet.firstName} ${poet.lastName}`;
    const years = formatPoetYears(poet);
    const places = [poet.birthPlace, poet.deathPlace].filter(Boolean);
    return (
        <article className="group relative flex flex-col gap-3 rounded-xl border bg-card p-5 shadow-soft transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-primary/30">
            <div className="flex items-start gap-3">
                <span
                    aria-hidden
                    className="grid size-12 shrink-0 place-items-center rounded-full bg-primary/10 text-lg font-bold text-primary ring-2 ring-gold/40"
                >
                    {name.charAt(0)}
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                    <Link
                        href={`/poets/${poet.id}/edit`}
                        className="block truncate text-base font-semibold hover:text-primary"
                    >
                        {name}
                    </Link>
                    <p className="text-xs tabular-nums text-muted-foreground">
                        #{toFaDigits(poet.intId)}
                        {years ? ` · ${years}` : ""}
                    </p>
                </div>
                <RowActionsMenu
                    label={name}
                    editHref={`/poets/${poet.id}/edit`}
                    onDelete={onDelete}
                />
            </div>
            <PenName value={poet.penName} large />
            {places.length > 0 ? (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="size-3.5" aria-hidden />
                    {places.join(" ← ")}
                </p>
            ) : null}
            {poet.biography ? (
                <p className="line-clamp-3 text-sm leading-6 text-muted-foreground">
                    {poet.biography}
                </p>
            ) : null}
        </article>
    );
}

export function PoetList() {
    const list = useListUrlState();
    const query = useResourceList<Poet>("poet", list.params);
    const [toDelete, setToDelete] = useState<Poet | null>(null);
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const view: ViewMode =
        searchParams.get("view") === "cards" ? "cards" : "table";

    const setView = (next: ViewMode) => {
        const params = new URLSearchParams(window.location.search);
        if (next === "cards") params.set("view", "cards");
        else params.delete("view");
        const qs = params.toString();
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    };

    const nameOf = (poet: Poet) =>
        poet.displayName || `${poet.firstName} ${poet.lastName}`;

    const columns: Column<Poet>[] = [
        {
            id: "intId",
            header: "#",
            cell: (row) => <IntIdCell value={row.intId} />,
            headClassName: "w-16"
        },
        {
            id: "name",
            header: "شاعر",
            cell: (row) => (
                <div className="min-w-0">
                    <Link
                        href={`/poets/${row.id}/edit`}
                        className="font-medium transition-colors hover:text-primary"
                    >
                        {nameOf(row)}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                        {row.firstName} {row.lastName}
                    </p>
                </div>
            )
        },
        {
            id: "penName",
            header: "تخلص",
            cell: (row) => <PenName value={row.penName} /> ?? null
        },
        {
            id: "years",
            header: "سال‌ها",
            cell: (row) => (
                <span className="text-sm tabular-nums text-muted-foreground">
                    {formatPoetYears(row) ?? "—"}
                </span>
            ),
            className: "hidden md:table-cell",
            headClassName: "hidden md:table-cell"
        },
        {
            id: "birthPlace",
            header: "زادگاه",
            cell: (row) => (
                <span className="text-sm text-muted-foreground">
                    {row.birthPlace ?? "—"}
                </span>
            ),
            className: "hidden lg:table-cell",
            headClassName: "hidden lg:table-cell"
        }
    ];

    const viewToggle = (
        <div
            role="group"
            aria-label="نوع نمایش"
            className="inline-flex rounded-lg border bg-muted p-0.5"
        >
            <Button
                variant="ghost"
                size="sm"
                aria-pressed={view === "table"}
                onClick={() => setView("table")}
                className={cn("h-7", view === "table" && "bg-card shadow-sm")}
            >
                <Rows3 />
                جدول
            </Button>
            <Button
                variant="ghost"
                size="sm"
                aria-pressed={view === "cards"}
                onClick={() => setView("cards")}
                className={cn("h-7", view === "cards" && "bg-card shadow-sm")}
            >
                <LayoutGrid />
                کارت
            </Button>
        </div>
    );

    return (
        <>
            <PageHeader
                title="شاعران"
                description="سرایندگان دیوان، با تخلص و سال‌های زندگی."
                breadcrumbs={[{ label: "شاعران" }]}
                actions={
                    <Button asChild>
                        <Link href="/poets/new">
                            <Plus />
                            شاعر تازه
                        </Link>
                    </Button>
                }
            />
            <ResourceListView
                list={list}
                query={query}
                columns={columns}
                caption="فهرست شاعران"
                toolbarExtra={viewToggle}
                renderBody={
                    view === "cards"
                        ? (items) => (
                              <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
                                  {items.map((poet) => (
                                      <PoetCard
                                          key={poet.id}
                                          poet={poet}
                                          onDelete={() => setToDelete(poet)}
                                      />
                                  ))}
                              </div>
                          )
                        : undefined
                }
                rowActions={(row) => (
                    <RowActionsMenu
                        label={nameOf(row)}
                        editHref={`/poets/${row.id}/edit`}
                        onDelete={() => setToDelete(row)}
                    />
                )}
                searchPlaceholder="جست‌وجو در نام، تخلص…"
                emptyTitle="هنوز شاعری ثبت نشده است"
                emptyDescription="نخستین شاعر را بیفزایید تا بتوانید اشعار را به او نسبت دهید."
                createHref="/poets/new"
                createLabel="شاعر تازه"
            />
            <DeleteEntityDialog
                resource="poet"
                target={
                    toDelete
                        ? { id: toDelete.id, label: nameOf(toDelete) }
                        : null
                }
                onClose={() => setToDelete(null)}
                title="حذف شاعر"
                description={
                    <p>
                        اگر شعری به این شاعر نسبت داده شده باشد، ممکن است سرور
                        حذف را نپذیرد.
                    </p>
                }
            />
        </>
    );
}
