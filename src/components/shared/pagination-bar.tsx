"use client";

import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight
} from "lucide-react";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { PAGE_SIZE_OPTIONS } from "@/hooks/use-list-url-state";
import { formatFaNumber, toFaDigits } from "@/lib/persian/digits";

interface PaginationBarProps {
    page: number;
    totalPages: number;
    total: number;
    pageSize: number;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
    pageSizeOptions?: readonly number[];
}

function pageWindow(current: number, total: number): (number | "gap")[] {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const set = new Set([1, total, current - 1, current, current + 1]);
    if (current <= 3) [2, 3, 4].forEach((p) => set.add(p));
    if (current >= total - 2)
        [total - 1, total - 2, total - 3].forEach((p) => set.add(p));
    const sorted = [...set]
        .filter((p) => p >= 1 && p <= total)
        .sort((a, b) => a - b);
    const out: (number | "gap")[] = [];
    sorted.forEach((p, i) => {
        if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
        out.push(p);
    });
    return out;
}

export function PaginationBar({
    page,
    totalPages,
    total,
    pageSize,
    onPageChange,
    onPageSizeChange,
    pageSizeOptions = PAGE_SIZE_OPTIONS
}: PaginationBarProps) {
    const labelId = useId();
    const pages = Math.max(1, totalPages);
    const current = Math.min(Math.max(1, page), pages);
    const from = total === 0 ? 0 : (current - 1) * pageSize + 1;
    const to = Math.min(total, current * pageSize);

    return (
        <div className="flex flex-col-reverse items-center justify-between gap-3 px-3 py-3 sm:flex-row sm:px-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
                <span className="tabular-nums">
                    {total === 0
                        ? "موردی نیست"
                        : `نمایش ${toFaDigits(from)} تا ${toFaDigits(to)} از ${formatFaNumber(total)} مورد`}
                </span>
                <div className="flex items-center gap-2">
                    <span id={labelId}>در هر صفحه</span>
                    <Select
                        value={String(pageSize)}
                        onValueChange={(v) => onPageSizeChange(Number(v))}
                    >
                        <SelectTrigger
                            className="h-8 w-[4.5rem]"
                            aria-labelledby={labelId}
                        >
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {pageSizeOptions.map((option) => (
                                <SelectItem key={option} value={String(option)}>
                                    {toFaDigits(option)}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <nav aria-label="صفحه‌بندی" className="flex items-center gap-1">
                <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onPageChange(1)}
                    disabled={current <= 1}
                    aria-label="صفحهٔ نخست"
                >
                    <ChevronsRight />
                </Button>
                <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onPageChange(current - 1)}
                    disabled={current <= 1}
                    aria-label="صفحهٔ قبل"
                >
                    <ChevronRight />
                </Button>
                {pageWindow(current, pages).map((item, index) =>
                    item === "gap" ? (
                        <span
                            key={`gap-${index}`}
                            aria-hidden
                            className="px-1 text-muted-foreground"
                        >
                            …
                        </span>
                    ) : (
                        <Button
                            key={item}
                            variant={item === current ? "default" : "ghost"}
                            size="icon-sm"
                            onClick={() => onPageChange(item)}
                            aria-current={item === current ? "page" : undefined}
                            aria-label={`صفحهٔ ${toFaDigits(item)}`}
                            className="tabular-nums"
                        >
                            {toFaDigits(item)}
                        </Button>
                    )
                )}
                <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onPageChange(current + 1)}
                    disabled={current >= pages}
                    aria-label="صفحهٔ بعد"
                >
                    <ChevronLeft />
                </Button>
                <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => onPageChange(pages)}
                    disabled={current >= pages}
                    aria-label="صفحهٔ آخر"
                >
                    <ChevronsLeft />
                </Button>
            </nav>
        </div>
    );
}
