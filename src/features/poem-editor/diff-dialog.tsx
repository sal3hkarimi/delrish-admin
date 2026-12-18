"use client";

import { Minus, Pencil, Plus } from "lucide-react";
import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle
} from "@/components/ui/dialog";
import { formatFaNumber, toFaDigits } from "@/lib/persian/digits";
import { cn } from "@/lib/utils";

export interface DiffBayt {
    lines: string[];
}

type Op =
    | { t: "same"; i: number; j: number }
    | { t: "removed"; i: number }
    | { t: "added"; j: number };

export type DiffRow =
    | { kind: "same"; count: number; fromNo: number; toNo: number }
    | { kind: "added"; after: DiffBayt; afterNo: number }
    | { kind: "removed"; before: DiffBayt; beforeNo: number }
    | {
          kind: "changed";
          before: DiffBayt;
          after: DiffBayt;
          beforeNo: number;
          afterNo: number;
      };

const keyOf = (bayt: DiffBayt) => bayt.lines.join("\n");

function diffOps(a: string[], b: string[]): Op[] {
    const n = a.length;
    const m = b.length;
    const ops: Op[] = [];

    // Very large poems: positional comparison instead of LCS.
    if (n * m > 4_000_000) {
        for (let k = 0; k < Math.max(n, m); k += 1) {
            if (k < n && k < m && a[k] === b[k])
                ops.push({ t: "same", i: k, j: k });
            else {
                if (k < n) ops.push({ t: "removed", i: k });
                if (k < m) ops.push({ t: "added", j: k });
            }
        }
        return ops;
    }

    const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
    for (let i = n - 1; i >= 0; i -= 1) {
        for (let j = m - 1; j >= 0; j -= 1) {
            dp[i][j] =
                a[i] === b[j]
                    ? dp[i + 1][j + 1] + 1
                    : Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
    }
    let i = 0;
    let j = 0;
    while (i < n && j < m) {
        if (a[i] === b[j]) {
            ops.push({ t: "same", i, j });
            i += 1;
            j += 1;
        } else if (dp[i + 1][j] >= dp[i][j + 1]) {
            ops.push({ t: "removed", i });
            i += 1;
        } else {
            ops.push({ t: "added", j });
            j += 1;
        }
    }
    while (i < n) ops.push({ t: "removed", i: i++ });
    while (j < m) ops.push({ t: "added", j: j++ });
    return ops;
}

/** Bayt-level diff; adjacent removals/additions are paired as "changed". */
export function diffBayts(before: DiffBayt[], after: DiffBayt[]): DiffRow[] {
    const ops = diffOps(before.map(keyOf), after.map(keyOf));
    const rows: DiffRow[] = [];
    let k = 0;
    while (k < ops.length) {
        const op = ops[k];
        if (op.t === "same") {
            const start = op.j;
            let count = 0;
            while (k < ops.length && ops[k].t === "same") {
                count += 1;
                k += 1;
            }
            rows.push({
                kind: "same",
                count,
                fromNo: start + 1,
                toNo: start + count
            });
            continue;
        }
        const removed: number[] = [];
        const added: number[] = [];
        while (k < ops.length && ops[k].t !== "same") {
            const current = ops[k];
            if (current.t === "removed") removed.push(current.i);
            else if (current.t === "added") added.push(current.j);
            k += 1;
        }
        const pairs = Math.min(removed.length, added.length);
        for (let p = 0; p < pairs; p += 1) {
            rows.push({
                kind: "changed",
                before: before[removed[p]],
                after: after[added[p]],
                beforeNo: removed[p] + 1,
                afterNo: added[p] + 1
            });
        }
        removed.slice(pairs).forEach((i) =>
            rows.push({
                kind: "removed",
                before: before[i],
                beforeNo: i + 1
            })
        );
        added
            .slice(pairs)
            .forEach((j) =>
                rows.push({ kind: "added", after: after[j], afterNo: j + 1 })
            );
    }
    return rows;
}

const MAX_ROWS = 300;

function Lines({
    lines,
    other,
    tone
}: {
    lines: string[];
    other?: string[];
    tone: "before" | "after";
}) {
    return (
        <div className="space-y-0.5">
            {lines.map((line, i) => {
                const differs = other ? other[i] !== line : true;
                return (
                    <p
                        key={i}
                        className={cn(
                            "rounded px-1.5 leading-7",
                            differs &&
                                tone === "before" &&
                                "bg-destructive/10 line-through decoration-destructive/50",
                            differs && tone === "after" && "bg-success-soft"
                        )}
                    >
                        {line || "\u00A0"}
                    </p>
                );
            })}
        </div>
    );
}

interface DiffDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    before: DiffBayt[];
    after: DiffBayt[];
    metaAlsoChanged: boolean;
    skipForSession: boolean;
    onSkipForSessionChange: (value: boolean) => void;
    onConfirm: () => void;
}

export function DiffDialog({
    open,
    onOpenChange,
    before,
    after,
    metaAlsoChanged,
    skipForSession,
    onSkipForSessionChange,
    onConfirm
}: DiffDialogProps) {
    const rows = useMemo(
        () => (open ? diffBayts(before, after) : []),
        [open, before, after]
    );
    const summary = useMemo(() => {
        const s = { added: 0, removed: 0, changed: 0, same: 0 };
        rows.forEach((row) => {
            if (row.kind === "same") s.same += row.count;
            else s[row.kind] += 1;
        });
        return s;
    }, [rows]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-3xl">
                <DialogHeader>
                    <DialogTitle>بازبینی تغییرات پیش از ذخیره</DialogTitle>
                    <DialogDescription>
                        محتوای فعلی سرور با نسخهٔ شما در سطح بیت مقایسه شده است.
                        با ذخیره، محتوای سرور به‌طور کامل جایگزین می‌شود.
                        {metaAlsoChanged ? " مشخصات شعر هم ذخیره می‌شود." : ""}
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-wrap gap-2">
                    <Badge variant="success">
                        <Plus aria-hidden />
                        افزوده: {formatFaNumber(summary.added)}
                    </Badge>
                    <Badge variant="destructive">
                        <Minus aria-hidden />
                        حذف‌شده: {formatFaNumber(summary.removed)}
                    </Badge>
                    <Badge variant="warning">
                        <Pencil aria-hidden />
                        تغییرکرده: {formatFaNumber(summary.changed)}
                    </Badge>
                    <Badge variant="secondary">
                        بدون تغییر: {formatFaNumber(summary.same)}
                    </Badge>
                </div>

                <div className="poem-text max-h-[55vh] space-y-2 overflow-y-auto rounded-xl border p-3 text-base scrollbar-thin">
                    {rows.length === 0 ? (
                        <p className="py-6 text-center font-sans text-sm text-muted-foreground">
                            تفاوتی در ابیات نیست.
                        </p>
                    ) : (
                        rows.slice(0, MAX_ROWS).map((row, index) => {
                            if (row.kind === "same") {
                                return (
                                    <p
                                        key={index}
                                        className="py-1 text-center font-sans text-xs text-muted-foreground"
                                    >
                                        … {formatFaNumber(row.count)} بیت بدون
                                        تغییر …
                                    </p>
                                );
                            }
                            if (row.kind === "added") {
                                return (
                                    <div
                                        key={index}
                                        className="rounded-lg border-s-4 border-success bg-success-soft/40 p-2"
                                    >
                                        <p className="mb-1 font-sans text-xs font-medium text-success">
                                            بیت تازه ({toFaDigits(row.afterNo)})
                                        </p>
                                        <Lines
                                            lines={row.after.lines}
                                            tone="after"
                                        />
                                    </div>
                                );
                            }
                            if (row.kind === "removed") {
                                return (
                                    <div
                                        key={index}
                                        className="rounded-lg border-s-4 border-destructive bg-destructive/5 p-2"
                                    >
                                        <p className="mb-1 font-sans text-xs font-medium text-destructive">
                                            بیت حذف‌شده (
                                            {toFaDigits(row.beforeNo)})
                                        </p>
                                        <Lines
                                            lines={row.before.lines}
                                            tone="before"
                                        />
                                    </div>
                                );
                            }
                            return (
                                <div
                                    key={index}
                                    className="rounded-lg border-s-4 border-warning p-2"
                                >
                                    <p className="mb-1 font-sans text-xs font-medium text-warning-foreground">
                                        بیت تغییرکرده (
                                        {toFaDigits(row.beforeNo)} ←{" "}
                                        {toFaDigits(row.afterNo)})
                                    </p>
                                    <div className="grid gap-2 md:grid-cols-2">
                                        <Lines
                                            lines={row.before.lines}
                                            other={row.after.lines}
                                            tone="before"
                                        />
                                        <Lines
                                            lines={row.after.lines}
                                            other={row.before.lines}
                                            tone="after"
                                        />
                                    </div>
                                </div>
                            );
                        })
                    )}
                    {rows.length > MAX_ROWS ? (
                        <p className="text-center font-sans text-xs text-muted-foreground">
                            فقط {toFaDigits(MAX_ROWS)} ردیف نخست نمایش داده شد.
                        </p>
                    ) : null}
                </div>

                <DialogFooter className="items-center sm:justify-between">
                    <label className="flex items-center gap-2 text-sm text-muted-foreground">
                        <input
                            type="checkbox"
                            className="size-4 accent-primary"
                            checked={skipForSession}
                            onChange={(event) =>
                                onSkipForSessionChange(event.target.checked)
                            }
                        />
                        تا پایان این نشست دیگر نشان نده
                    </label>
                    <div className="flex flex-col-reverse gap-2 sm:flex-row">
                        <Button
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            انصراف
                        </Button>
                        <Button onClick={onConfirm}>ذخیرهٔ تغییرات</Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
