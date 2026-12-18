"use client";

import { ArrowLeft, FolderTree, Plus, RotateCcw } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { RESOURCE_META } from "@/components/layout/nav-config";
import { PoemStatusBadge } from "@/components/entities/poem/poem-status-badge";
import { EmptyState, ErrorState } from "@/components/shared/list-states";
import { OrnamentDivider } from "@/components/shared/ornament";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { CrudResource } from "@/lib/api/endpoints";
import { useResourceCount, useResourceList } from "@/lib/api/resources";
import type { Poem } from "@/lib/api/types";
import { formatRelativeFa } from "@/lib/date/jalali";
import { formatFaNumber, toFaDigits } from "@/lib/persian/digits";

const STAT_RESOURCES: CrudResource[] = [
    "poem",
    "poet",
    "category",
    "type",
    "tag",
    "collection"
];
const STATUS_SAMPLE = 50;

function StatCard({ resource }: { resource: CrudResource }) {
    const count = useResourceCount(resource);
    const meta = RESOURCE_META[resource];
    const Icon = meta.icon;

    const inner = (
        <>
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary transition-colors duration-150 group-hover:bg-primary group-hover:text-primary-foreground">
                <Icon className="size-5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">{meta.label}</p>
                {count.isPending ? (
                    <Skeleton className="mt-1 h-7 w-14" />
                ) : count.isError ? (
                    <p className="text-2xl font-bold text-muted-foreground">
                        —
                    </p>
                ) : (
                    <p className="text-2xl font-bold tabular-nums">
                        {formatFaNumber(count.data)}
                    </p>
                )}
            </div>
        </>
    );

    if (count.isError) {
        return (
            <div className="flex items-center gap-3 rounded-xl border bg-card p-4 shadow-soft">
                {inner}
                <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => void count.refetch()}
                    aria-label={`بارگذاری دوبارهٔ شمار ${meta.label}`}
                >
                    <RotateCcw />
                </Button>
            </div>
        );
    }

    return (
        <Link
            href={meta.href}
            className="group flex items-center gap-3 rounded-xl border bg-card p-4 shadow-soft transition-[transform,border-color] duration-150 hover:-translate-y-0.5 hover:border-primary/30"
        >
            {inner}
        </Link>
    );
}

function RecentPoems() {
    const recent = useResourceList<Poem>("poem", { page: 1, pageSize: 5 });

    return (
        <Card className="lg:col-span-2">
            <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
                <div className="space-y-1">
                    <CardTitle>تازه‌ترین اشعار</CardTitle>
                    <CardDescription>
                        پنج شعری که اخیراً افزوده شده‌اند
                    </CardDescription>
                </div>
                <Button asChild variant="ghost" size="sm">
                    <Link href="/poems">
                        همهٔ اشعار
                        <ArrowLeft />
                    </Link>
                </Button>
            </CardHeader>
            <CardContent className="p-0">
                {recent.isPending ? (
                    <div className="divide-y">
                        {Array.from({ length: 5 }, (_, i) => (
                            <div
                                key={i}
                                className="flex items-center gap-3 px-5 py-3.5"
                            >
                                <div className="flex-1 space-y-2">
                                    <Skeleton className="h-4 w-48" />
                                    <Skeleton className="h-3 w-32" />
                                </div>
                                <Skeleton className="h-5 w-16 rounded-full" />
                            </div>
                        ))}
                    </div>
                ) : recent.isError ? (
                    <ErrorState
                        error={recent.error}
                        onRetry={() => void recent.refetch()}
                    />
                ) : recent.data.items.length === 0 ? (
                    <EmptyState
                        title="هنوز شعری ثبت نشده است"
                        description="نخستین شعر دیوان را بیفزایید."
                        action={
                            <Button asChild>
                                <Link href="/poems/new">
                                    <Plus />
                                    شعر تازه
                                </Link>
                            </Button>
                        }
                    />
                ) : (
                    <ul className="divide-y">
                        {recent.data.items.map((poem) => (
                            <li key={poem.id}>
                                <Link
                                    href={`/poems/${poem.id}/edit`}
                                    className="flex items-center gap-3 px-5 py-3.5 transition-colors duration-150 hover:bg-muted/50"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-medium">
                                            {poem.title}
                                        </p>
                                        <p className="truncate text-xs text-muted-foreground">
                                            {[
                                                poem.poet?.displayName,
                                                poem.type?.name,
                                                poem.category?.name
                                            ]
                                                .filter(Boolean)
                                                .join(" · ")}
                                        </p>
                                    </div>
                                    <span className="hidden text-xs text-muted-foreground sm:inline">
                                        {formatRelativeFa(poem.createdAt)}
                                    </span>
                                    <PoemStatusBadge
                                        publishedAt={poem.publishedAt}
                                    />
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
}

function StatusBreakdown() {
    const sample = useResourceList<Poem>("poem", {
        page: 1,
        pageSize: STATUS_SAMPLE
    });

    return (
        <Card>
            <CardHeader>
                <CardTitle>پیش‌نویس و منتشرشده</CardTitle>
                <CardDescription>
                    {sample.data
                        ? `در ${toFaDigits(sample.data.items.length)} شعر اخیر`
                        : `در ${toFaDigits(STATUS_SAMPLE)} شعر اخیر`}
                </CardDescription>
            </CardHeader>
            <CardContent>
                {sample.isPending ? (
                    <div className="space-y-3">
                        <Skeleton className="h-2.5 w-full rounded-full" />
                        <Skeleton className="h-4 w-40" />
                        <Skeleton className="h-4 w-36" />
                    </div>
                ) : sample.isError ? (
                    <ErrorState
                        className="py-6"
                        error={sample.error}
                        onRetry={() => void sample.refetch()}
                    />
                ) : (
                    (() => {
                        const items = sample.data.items;
                        const published = items.filter(
                            (p) => p.publishedAt
                        ).length;
                        const drafts = items.length - published;
                        const share = items.length
                            ? Math.round((published / items.length) * 100)
                            : 0;
                        return (
                            <div className="space-y-4">
                                <div
                                    role="img"
                                    aria-label={`${toFaDigits(published)} منتشرشده و ${toFaDigits(drafts)} پیش‌نویس`}
                                    className="flex h-2.5 overflow-hidden rounded-full bg-warning-soft"
                                >
                                    <div
                                        className="h-full bg-success transition-[width] duration-150"
                                        style={{ width: `${share}%` }}
                                    />
                                </div>
                                <dl className="space-y-2 text-sm">
                                    <div className="flex items-center gap-2">
                                        <span
                                            aria-hidden
                                            className="size-2.5 rounded-full bg-success"
                                        />
                                        <dt className="flex-1">منتشرشده</dt>
                                        <dd className="font-semibold tabular-nums">
                                            {formatFaNumber(published)}
                                        </dd>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span
                                            aria-hidden
                                            className="size-2.5 rounded-full bg-warning"
                                        />
                                        <dt className="flex-1">پیش‌نویس</dt>
                                        <dd className="font-semibold tabular-nums">
                                            {formatFaNumber(drafts)}
                                        </dd>
                                    </div>
                                </dl>
                                <p className="text-xs text-muted-foreground">
                                    سهم منتشرشده‌ها: {toFaDigits(share)}٪. فهرست
                                    اشعار فیلتر وضعیت سمت سرور ندارد؛ این شمارش
                                    فقط روی اشعار اخیر انجام می‌شود.
                                </p>
                            </div>
                        );
                    })()
                )}
            </CardContent>
        </Card>
    );
}

const QUICK_ACTIONS = [
    { href: "/poems/new", label: "شعر تازه", icon: Plus },
    { href: "/poets/new", label: "شاعر تازه", icon: Plus },
    { href: "/categories/new", label: "دستهٔ تازه", icon: Plus },
    { href: "/categories/tree", label: "درخت دسته‌ها", icon: FolderTree }
];

export function DashboardView() {
    return (
        <div className="space-y-6">
            <PageHeader
                title="داشبورد"
                description="نگاهی کوتاه به وضعیت دیوان و دسترسی سریع به کارهای پرتکرار."
            />

            <section aria-labelledby="stats-heading" className="space-y-3">
                <h2 id="stats-heading" className="sr-only">
                    آمار کلی
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
                    {STAT_RESOURCES.map((resource) => (
                        <StatCard key={resource} resource={resource} />
                    ))}
                </div>
            </section>

            <OrnamentDivider className="mx-auto max-w-md" />

            <div className="grid gap-6 lg:grid-cols-3">
                <RecentPoems />
                <div className="space-y-6">
                    <StatusBreakdown />
                    <Card>
                        <CardHeader>
                            <CardTitle>کارهای سریع</CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-2 gap-2">
                            {QUICK_ACTIONS.map((action) => {
                                const Icon = action.icon;
                                return (
                                    <Button
                                        key={action.href}
                                        asChild
                                        variant="outline"
                                        className="justify-start"
                                    >
                                        <Link href={action.href}>
                                            <Icon />
                                            {action.label}
                                        </Link>
                                    </Button>
                                );
                            })}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
