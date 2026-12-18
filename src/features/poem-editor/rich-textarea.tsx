"use client";

import type { ComponentProps } from "react";
import { InvisibleText } from "@/components/shared/invisible-text";
import { cn } from "@/lib/utils";
import { insertAtCursor, useTextTools, ZWNJ } from "./text-tools";

type RichTextareaProps = Omit<
    ComponentProps<"textarea">,
    "value" | "onChange"
> & {
    value: string;
    onValueChange: (value: string) => void;
    showInvisible?: boolean;
    containerClassName?: string;
};

/**
 * Auto-growing textarea with an optional invisible-character overlay.
 * A transparent "backdrop" copy of the text sits in the same grid cell: it sizes the cell
 * and draws markers for ZWNJ/ZWJ/etc. that show through the transparent textarea.
 * Shift+Space inserts a ZWNJ.
 */
export function RichTextarea({
    value,
    onValueChange,
    showInvisible = false,
    className,
    containerClassName,
    onFocus,
    onKeyDown,
    rows = 1,
    ...props
}: RichTextareaProps) {
    const tools = useTextTools();
    const shared = cn(
        "col-start-1 row-start-1 whitespace-pre-wrap break-words [overflow-wrap:anywhere] border px-3 py-1.5",
        className
    );

    return (
        <div
            className={cn(
                "relative grid rounded-lg bg-card",
                containerClassName
            )}
        >
            <div
                aria-hidden
                className={cn(
                    shared,
                    "pointer-events-none select-none border-transparent text-transparent"
                )}
            >
                {showInvisible ? <InvisibleText text={value} /> : value}{" "}
            </div>
            <textarea
                {...props}
                rows={rows}
                value={value}
                onChange={(event) => onValueChange(event.target.value)}
                onFocus={(event) => {
                    tools?.setActive(event.currentTarget);
                    onFocus?.(event);
                }}
                onKeyDown={(event) => {
                    if (
                        event.key === " " &&
                        event.shiftKey &&
                        !event.ctrlKey &&
                        !event.altKey &&
                        !event.metaKey &&
                        !event.nativeEvent.isComposing
                    ) {
                        event.preventDefault();
                        insertAtCursor(event.currentTarget, ZWNJ);
                        return;
                    }
                    onKeyDown?.(event);
                }}
                className={cn(
                    shared,
                    "resize-none overflow-hidden rounded-lg border-input bg-transparent outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40 aria-invalid:border-destructive"
                )}
            />
        </div>
    );
}
