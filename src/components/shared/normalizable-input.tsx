"use client";

import { WandSparkles } from "lucide-react";
import { useMemo, useState, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { hasSuspiciousInvisible } from "@/lib/persian/invisible";
import { normalizeSingleLine } from "@/lib/persian/normalize";
import { cn } from "@/lib/utils";
import { NormalizePreviewDialog } from "./normalize-preview-dialog";

type NormalizableInputProps = Omit<
    ComponentProps<"input">,
    "value" | "onChange"
> & {
    value: string;
    onValueChange: (value: string) => void;
};

/** Text input with a «یکسان‌سازی نویسه‌ها» action (used for category, type and tag names). */
export function NormalizableInput({
    value,
    onValueChange,
    className,
    disabled,
    ...props
}: NormalizableInputProps) {
    const [open, setOpen] = useState(false);
    const report = useMemo(() => normalizeSingleLine(value), [value]);
    const suspicious = useMemo(() => hasSuspiciousInvisible(value), [value]);

    return (
        <div className="space-y-1">
            <div className="relative">
                <Input
                    value={value}
                    onChange={(event) => onValueChange(event.target.value)}
                    disabled={disabled}
                    className={cn("pe-10", className)}
                    {...props}
                />
                <SimpleTooltip
                    label={
                        report.changed
                            ? "یکسان‌سازی نویسه‌ها (تغییر پیشنهادی دارد)"
                            : "یکسان‌سازی نویسه‌ها"
                    }
                >
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        className="absolute end-1 top-1/2 size-7 -translate-y-1/2"
                        onClick={() => setOpen(true)}
                        disabled={disabled}
                        aria-label="یکسان‌سازی نویسه‌ها"
                    >
                        <WandSparkles
                            className={cn(
                                report.changed && "text-gold-foreground"
                            )}
                        />
                        {report.changed ? (
                            <span
                                aria-hidden
                                className="absolute end-1 top-1 size-1.5 rounded-full bg-gold"
                            />
                        ) : null}
                    </Button>
                </SimpleTooltip>
            </div>
            {suspicious ? (
                <p className="text-xs text-warning-foreground">
                    این متن نویسهٔ نامرئی مشکوک (مثل ZWJ) دارد؛ یکسان‌سازی را
                    امتحان کنید.
                </p>
            ) : null}
            <NormalizePreviewDialog
                open={open}
                onOpenChange={setOpen}
                report={report}
                onApply={() => {
                    onValueChange(report.result);
                    setOpen(false);
                }}
            />
        </div>
    );
}
