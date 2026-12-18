"use client";

import { Check, Copy, Lightbulb, Save } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { isApiRequestError } from "@/lib/api/client";
import type { BaseEntity } from "@/lib/api/types";
import { formatJalaliDateTime } from "@/lib/date/jalali";
import { toFaDigits } from "@/lib/persian/digits";
import { ErrorState, TableSkeleton } from "./list-states";
import { NotFoundView } from "./not-found-view";

export function isNotFoundError(error: unknown): boolean {
    return isApiRequestError(error) && error.kind === "not-found";
}

export function ListPageFallback() {
    return (
        <div className="space-y-6" aria-busy="true">
            <div className="space-y-3">
                <Skeleton className="h-3 w-40" />
                <Skeleton className="h-8 w-56" />
            </div>
            <Card className="overflow-hidden">
                <div className="border-b p-4">
                    <Skeleton className="h-9 w-full max-w-xs" />
                </div>
                <TableSkeleton />
            </Card>
        </div>
    );
}

export function FormPageSkeleton() {
    return (
        <div
            className="space-y-6"
            aria-busy="true"
            aria-label="در حال بارگذاری"
        >
            <div className="space-y-3">
                <Skeleton className="h-3 w-48" />
                <Skeleton className="h-8 w-64" />
            </div>
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
                <Card>
                    <CardContent className="space-y-5 p-6">
                        {Array.from({ length: 4 }, (_, i) => (
                            <div key={i} className="space-y-2">
                                <Skeleton className="h-4 w-24" />
                                <Skeleton className="h-9 w-full" />
                            </div>
                        ))}
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="space-y-3 p-5">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-3/4" />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

interface FormPageErrorProps {
    error: unknown;
    onRetry?: () => void;
    notFoundTitle: string;
    backHref: string;
    backLabel: string;
}

export function FormPageError({
    error,
    onRetry,
    notFoundTitle,
    backHref,
    backLabel
}: FormPageErrorProps) {
    if (isNotFoundError(error)) {
        return (
            <NotFoundView
                title={notFoundTitle}
                description="ممکن است این مورد حذف شده باشد یا نشانی آن اشتباه باشد."
                backHref={backHref}
                backLabel={backLabel}
            />
        );
    }
    return (
        <Card>
            <ErrorState error={error} onRetry={onRetry} />
        </Card>
    );
}

export function EntityMetaCard({
    entity,
    children
}: {
    entity: BaseEntity;
    children?: ReactNode;
}) {
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(entity.id);
            setCopied(true);
            toast.success("شناسه کپی شد.");
            setTimeout(() => setCopied(false), 1500);
        } catch {
            toast.error("کپی شناسه ممکن نشد.");
        }
    };

    return (
        <Card className="h-fit">
            <CardHeader className="pb-3">
                <CardTitle className="text-sm">مشخصات</CardTitle>
            </CardHeader>
            <CardContent>
                <dl className="space-y-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                        <dt className="text-muted-foreground">شمارهٔ ردیف</dt>
                        <dd className="font-semibold tabular-nums">
                            #{toFaDigits(entity.intId)}
                        </dd>
                    </div>
                    <div className="space-y-1">
                        <dt className="text-muted-foreground">شناسه</dt>
                        <dd className="flex items-center gap-1">
                            <code
                                dir="ltr"
                                className="min-w-0 flex-1 truncate rounded bg-muted px-1.5 py-0.5 text-[0.7rem]"
                            >
                                {entity.id}
                            </code>
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={copy}
                                aria-label="کپی شناسه"
                            >
                                {copied ? (
                                    <Check className="text-success" />
                                ) : (
                                    <Copy />
                                )}
                            </Button>
                        </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                        <dt className="text-muted-foreground">ایجاد</dt>
                        <dd className="tabular-nums">
                            {formatJalaliDateTime(entity.createdAt)}
                        </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                        <dt className="text-muted-foreground">آخرین ویرایش</dt>
                        <dd className="tabular-nums">
                            {formatJalaliDateTime(entity.updatedAt)}
                        </dd>
                    </div>
                    {children}
                </dl>
            </CardContent>
        </Card>
    );
}

export function TipsCard({
    title = "نکته‌ها",
    items
}: {
    title?: string;
    items: string[];
}) {
    return (
        <Card className="h-fit border-gold/30 bg-gold/5">
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm">
                    <Lightbulb
                        className="size-4 text-gold-foreground"
                        aria-hidden
                    />
                    {title}
                </CardTitle>
            </CardHeader>
            <CardContent>
                <ul className="list-disc space-y-2 ps-4 text-sm leading-6 text-muted-foreground">
                    {items.map((item) => (
                        <li key={item}>{item}</li>
                    ))}
                </ul>
            </CardContent>
        </Card>
    );
}

interface FormActionsProps {
    pending?: boolean;
    submitLabel?: string;
    cancelHref?: string;
    onCancel?: () => void;
    disabled?: boolean;
}

export function FormActions({
    pending,
    submitLabel = "ذخیره",
    cancelHref,
    onCancel,
    disabled
}: FormActionsProps) {
    return (
        <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:flex-row sm:justify-end">
            {cancelHref ? (
                <Button asChild variant="outline">
                    <Link href={cancelHref}>انصراف</Link>
                </Button>
            ) : onCancel ? (
                <Button variant="outline" onClick={onCancel} disabled={pending}>
                    انصراف
                </Button>
            ) : null}
            <Button type="submit" disabled={pending || disabled}>
                {pending ? <Spinner /> : <Save />}
                {submitLabel}
            </Button>
        </div>
    );
}
