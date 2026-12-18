"use client";

import {
    CircleCheck,
    CircleDashed,
    CloudOff,
    Loader2,
    RotateCcw,
    type LucideIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSaveStatus, type SaveStatus } from "./save-status-context";

const CONFIG: Record<
    Exclude<SaveStatus, "idle">,
    { icon: LucideIcon; label: string; className: string; spin?: boolean }
> = {
    saved: { icon: CircleCheck, label: "ذخیره شده", className: "text-success" },
    dirty: {
        icon: CircleDashed,
        label: "تغییرات ذخیره نشده",
        className: "text-warning-foreground"
    },
    saving: {
        icon: Loader2,
        label: "در حال ذخیره…",
        className: "text-muted-foreground",
        spin: true
    },
    error: {
        icon: CloudOff,
        label: "خطا در ذخیره",
        className: "text-destructive"
    }
};

export function SaveStatusIndicator() {
    const { status, retry } = useSaveStatus();
    if (status === "idle") return null;
    const { icon: Icon, label, className, spin } = CONFIG[status];

    return (
        <div
            role="status"
            aria-live="polite"
            className={cn(
                "flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium shadow-xs",
                className
            )}
        >
            <Icon
                aria-hidden
                className={cn("size-4", spin && "animate-spin")}
            />
            <span className="hidden sm:inline">{label}</span>
            <span className="sr-only sm:hidden">{label}</span>
            {status === "error" && retry ? (
                <Button
                    variant="link"
                    size="sm"
                    className="h-auto gap-1 p-0 text-xs text-destructive"
                    onClick={retry}
                >
                    <RotateCcw className="size-3.5" />
                    تلاش دوباره
                </Button>
            ) : null}
        </div>
    );
}
