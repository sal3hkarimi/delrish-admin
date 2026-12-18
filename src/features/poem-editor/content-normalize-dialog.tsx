"use client";

import { useMemo } from "react";
import { NormalizePreviewDialog } from "@/components/shared/normalize-preview-dialog";
import { normalizeLine, normalizePersianText } from "@/lib/persian/normalize";

interface ContentNormalizeDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Hemistichs (structured mode) or lines of the raw text; one row per segment in the preview. */
    segments: string[];
    onApply: (next: string[]) => void;
}

export function ContentNormalizeDialog({
    open,
    onOpenChange,
    segments,
    onApply
}: ContentNormalizeDialogProps) {
    const report = useMemo(
        () => (open ? normalizePersianText(segments.join("\n")) : null),
        [open, segments]
    );

    return (
        <NormalizePreviewDialog
            open={open}
            onOpenChange={onOpenChange}
            report={report}
            title="یکسان‌سازی نویسه‌های متن شعر"
            onApply={() => {
                if (!report) return;
                const next = report.result.split("\n");
                // Normalization never adds or removes lines; fall back per segment just in case.
                onApply(
                    next.length === segments.length
                        ? next
                        : segments.map((segment) => normalizeLine(segment))
                );
                onOpenChange(false);
            }}
        />
    );
}
