"use client";

import { CircleCheck, CircleX, RotateCcw, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { errorSummary } from "@/lib/api/errors";
import type { ParseIssue, ParseResult } from "@/lib/api/types";
import { formatFaNumber, toFaDigits } from "@/lib/persian/digits";
import { cn } from "@/lib/utils";

interface IssuesPanelProps {
    result?: ParseResult;
    isCurrent: boolean;
    isFetching: boolean;
    error: unknown;
    empty: boolean;
    onRetry: () => void;
    onSelect: (issue: ParseIssue) => void;
}

function IssueList({
    items,
    kind,
    onSelect
}: {
    items: ParseIssue[];
    kind: "error" | "warning";
    onSelect: (i: ParseIssue) => void;
}) {
    return (
        <ul className="space-y-1">
            {items.map((issue, index) => (
                <li key={`${issue.code}-${issue.section}-${index}`}>
                    <button
                        type="button"
                        onClick={() => onSelect(issue)}
                        title={issue.code}
                        className="flex w-full items-start gap-2 rounded-lg px-2 py-2 text-start text-sm transition-colors duration-150 hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none"
                    >
                        <span
                            className={cn(
                                "shrink-0 rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums",
                                kind === "error"
                                    ? "bg-destructive/10 text-destructive"
                                    : "bg-warning-soft text-warning-foreground"
                            )}
                        >
                            بیت {toFaDigits(issue.section)}
                        </span>
                        <span className="flex-1 leading-6">
                            {issue.message}
                        </span>
                    </button>
                </li>
            ))}
        </ul>
    );
}

export function IssuesPanel({
    result,
    isCurrent,
    isFetching,
    error,
    empty,
    onRetry,
    onSelect
}: IssuesPanelProps) {
    if (empty)
        return (
            <p className="py-6 text-center text-sm text-muted-foreground">
                متنی برای بررسی نیست.
            </p>
        );

    if (error && !result) {
        return (
            <div
                role="alert"
                className="flex flex-col items-center gap-2 py-6 text-center text-sm"
            >
                <TriangleAlert
                    className="size-5 text-destructive"
                    aria-hidden
                />
                <p>{errorSummary(error).title}</p>
                <Button size="sm" variant="outline" onClick={onRetry}>
                    <RotateCcw />
                    تلاش دوباره
                </Button>
            </div>
        );
    }

    if (!result) {
        return (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                <Spinner />
                در حال بررسی متن…
            </div>
        );
    }

    const clean = result.errors.length === 0 && result.warnings.length === 0;

    return (
        <div
            className={cn(
                "space-y-4 transition-opacity duration-150",
                !isCurrent && "opacity-60"
            )}
            aria-busy={isFetching}
        >
            <div className="flex items-center gap-2 text-sm">
                {result.errors.length > 0 ? (
                    <CircleX className="size-4 text-destructive" aria-hidden />
                ) : (
                    <CircleCheck className="size-4 text-success" aria-hidden />
                )}
                <span className="flex-1">
                    {result.errors.length > 0
                        ? `${formatFaNumber(result.errors.length)} خطا؛ تا رفع آن‌ها ذخیره ممکن نیست.`
                        : clean
                          ? "ساختار شعر معتبر است و هشداری ندارد."
                          : "ساختار معتبر است؛ هشدارها جلوی ذخیره را نمی‌گیرند."}
                </span>
                {isFetching ? <Spinner className="size-3.5" /> : null}
            </div>

            {result.errors.length > 0 ? (
                <section className="space-y-1">
                    <h4 className="text-xs font-semibold text-destructive">
                        خطاها ({formatFaNumber(result.errors.length)})
                    </h4>
                    <IssueList
                        items={result.errors}
                        kind="error"
                        onSelect={onSelect}
                    />
                </section>
            ) : null}

            {result.warnings.length > 0 ? (
                <section className="space-y-1">
                    <h4 className="text-xs font-semibold text-warning-foreground">
                        هشدارها ({formatFaNumber(result.warnings.length)})
                    </h4>
                    <IssueList
                        items={result.warnings}
                        kind="warning"
                        onSelect={onSelect}
                    />
                </section>
            ) : null}

            {!clean ? (
                <p className="text-xs text-muted-foreground">
                    روی هر مورد بزنید تا به بیت مربوط بروید.
                </p>
            ) : null}
        </div>
    );
}
