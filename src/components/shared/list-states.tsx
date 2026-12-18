"use client";

import { RotateCcw, TriangleAlert, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { errorSummary } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { ManuscriptIllustration } from "./ornament";

export function TableSkeleton({
    rows = 6,
    columns = 5
}: {
    rows?: number;
    columns?: number;
}) {
    return (
        <div className="divide-y" aria-busy="true" aria-label="در حال بارگذاری">
            {Array.from({ length: rows }, (_, r) => (
                <div key={r} className="flex items-center gap-4 px-4 py-3.5">
                    {Array.from({ length: columns }, (_, c) => (
                        <Skeleton
                            key={c}
                            className={cn(
                                "h-4",
                                c === 0
                                    ? "w-8"
                                    : c === 1
                                      ? "w-40 flex-1"
                                      : "w-24"
                            )}
                        />
                    ))}
                </div>
            ))}
        </div>
    );
}

interface EmptyStateProps {
    title: string;
    description?: ReactNode;
    action?: ReactNode;
    icon?: LucideIcon;
    className?: string;
}

export function EmptyState({
    title,
    description,
    action,
    icon: Icon,
    className
}: EmptyStateProps) {
    return (
        <div
            className={cn(
                "flex flex-col items-center gap-4 px-6 py-14 text-center",
                className
            )}
        >
            {Icon ? (
                <span className="grid size-14 place-items-center rounded-full bg-muted text-muted-foreground">
                    <Icon className="size-6" aria-hidden />
                </span>
            ) : (
                <ManuscriptIllustration />
            )}
            <div className="space-y-1">
                <p className="text-base font-semibold">{title}</p>
                {description ? (
                    <p className="mx-auto max-w-md text-sm leading-6 text-muted-foreground">
                        {description}
                    </p>
                ) : null}
            </div>
            {action}
        </div>
    );
}

export function ErrorState({
    error,
    onRetry,
    className
}: {
    error: unknown;
    onRetry?: () => void;
    className?: string;
}) {
    const { title, detail } = errorSummary(error);
    return (
        <div
            role="alert"
            className={cn(
                "flex flex-col items-center gap-3 px-6 py-14 text-center",
                className
            )}
        >
            <span className="grid size-12 place-items-center rounded-full bg-destructive/10 text-destructive">
                <TriangleAlert className="size-6" aria-hidden />
            </span>
            <div className="space-y-1">
                <p className="font-semibold">{title}</p>
                {detail ? (
                    <p
                        dir="auto"
                        className="mx-auto max-w-md text-sm leading-6 text-muted-foreground"
                    >
                        {detail}
                    </p>
                ) : null}
            </div>
            {onRetry ? (
                <Button variant="outline" onClick={onRetry}>
                    <RotateCcw />
                    تلاش دوباره
                </Button>
            ) : null}
        </div>
    );
}

/** Compact banner for a failed background refetch while stale data is still shown. */
export function InlineError({
    error,
    onRetry
}: {
    error: unknown;
    onRetry?: () => void;
}) {
    const { title } = errorSummary(error);
    return (
        <div
            role="alert"
            className="flex items-center gap-2 border-b bg-destructive/5 px-4 py-2 text-xs text-destructive"
        >
            <TriangleAlert className="size-4 shrink-0" aria-hidden />
            <span className="flex-1">
                {title} داده‌های نمایش‌داده‌شده ممکن است به‌روز نباشند.
            </span>
            {onRetry ? (
                <Button
                    variant="link"
                    size="sm"
                    className="h-auto p-0 text-xs text-destructive"
                    onClick={onRetry}
                >
                    تلاش دوباره
                </Button>
            ) : null}
        </div>
    );
}
