"use client";

import { Check } from "lucide-react";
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
import {
    NORMALIZE_RULE_LABELS,
    type NormalizeReport,
    type NormalizeRule
} from "@/lib/persian/normalize";
import { InvisibleText } from "./invisible-text";

function splitDiff(a: string, b: string) {
    let start = 0;
    while (start < a.length && start < b.length && a[start] === b[start])
        start += 1;
    let endA = a.length;
    let endB = b.length;
    while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
        endA -= 1;
        endB -= 1;
    }
    return {
        prefix: a.slice(0, start),
        aMid: a.slice(start, endA),
        bMid: b.slice(start, endB),
        suffix: a.slice(endA)
    };
}

function DiffLine({
    text,
    prefix,
    mid,
    suffix,
    tone
}: {
    text: string;
    prefix: string;
    mid: string;
    suffix: string;
    tone: "before" | "after";
}) {
    if (!text) return <span className="text-muted-foreground">(خط خالی)</span>;
    return (
        <span className="whitespace-pre-wrap break-words">
            <InvisibleText text={prefix} />
            {mid ? (
                <mark
                    className={
                        tone === "before"
                            ? "rounded bg-destructive/15 text-inherit"
                            : "rounded bg-success-soft text-inherit"
                    }
                >
                    <InvisibleText text={mid} />
                </mark>
            ) : null}
            <InvisibleText text={suffix} />
        </span>
    );
}

interface NormalizePreviewDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    report: NormalizeReport | null;
    onApply: () => void;
    title?: string;
    maxLines?: number;
}

export function NormalizePreviewDialog({
    open,
    onOpenChange,
    report,
    onApply,
    title = "یکسان‌سازی نویسه‌ها",
    maxLines = 200
}: NormalizePreviewDialogProps) {
    const rules = report
        ? (Object.keys(report.stats) as NormalizeRule[]).filter(
              (rule) => report.stats[rule] > 0
          )
        : [];
    const changes = report?.changes.slice(0, maxLines) ?? [];

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>
                        ی و ک عربی به فارسی، ZWJ میان حروف به نیم‌فاصله،
                        فاصله‌های تکراری به یک فاصله، و فاصلهٔ ابتدا و انتهای خط
                        حذف می‌شود. پیش از اعمال، تغییرات را ببینید.
                    </DialogDescription>
                </DialogHeader>

                {!report || !report.changed ? (
                    <div className="flex items-center gap-2 rounded-lg border bg-success-soft/50 px-4 py-3 text-sm text-success">
                        <Check className="size-4" aria-hidden />
                        متن یکسان است و تغییری لازم ندارد.
                    </div>
                ) : (
                    <div className="space-y-4">
                        <ul className="flex flex-wrap gap-2">
                            {rules.map((rule) => (
                                <li key={rule}>
                                    <Badge variant="gold">
                                        {NORMALIZE_RULE_LABELS[rule]}:{" "}
                                        {formatFaNumber(report.stats[rule])}
                                    </Badge>
                                </li>
                            ))}
                        </ul>
                        <div className="max-h-[50vh] overflow-y-auto rounded-lg border scrollbar-thin">
                            <table className="w-full text-sm">
                                <thead className="sticky top-0 bg-muted text-xs text-muted-foreground">
                                    <tr>
                                        <th className="w-14 px-3 py-2 text-start font-medium">
                                            خط
                                        </th>
                                        <th className="px-3 py-2 text-start font-medium">
                                            پیش از یکسان‌سازی
                                        </th>
                                        <th className="px-3 py-2 text-start font-medium">
                                            پس از یکسان‌سازی
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {changes.map((change) => {
                                        const diff = splitDiff(
                                            change.before,
                                            change.after
                                        );
                                        return (
                                            <tr
                                                key={change.line}
                                                className="border-t align-top"
                                            >
                                                <td className="px-3 py-2 tabular-nums text-muted-foreground">
                                                    {toFaDigits(change.line)}
                                                </td>
                                                <td className="px-3 py-2 leading-7">
                                                    <DiffLine
                                                        text={change.before}
                                                        prefix={diff.prefix}
                                                        mid={diff.aMid}
                                                        suffix={diff.suffix}
                                                        tone="before"
                                                    />
                                                </td>
                                                <td className="px-3 py-2 leading-7">
                                                    <DiffLine
                                                        text={change.after}
                                                        prefix={diff.prefix}
                                                        mid={diff.bMid}
                                                        suffix={diff.suffix}
                                                        tone="after"
                                                    />
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        {report.changes.length > maxLines ? (
                            <p className="text-xs text-muted-foreground">
                                فقط {toFaDigits(maxLines)} خط از{" "}
                                {formatFaNumber(report.changes.length)} خط
                                تغییرکرده نمایش داده شد.
                            </p>
                        ) : null}
                    </div>
                )}

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        انصراف
                    </Button>
                    <Button onClick={onApply} disabled={!report?.changed}>
                        اعمال تغییرات
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
