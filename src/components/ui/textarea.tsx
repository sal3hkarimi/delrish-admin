import type * as React from "react";
import { cn } from "@/lib/utils";
import { inputClasses } from "./input";

export function Textarea({
    className,
    ...props
}: React.ComponentProps<"textarea">) {
    return (
        <textarea
            data-slot="textarea"
            className={cn(
                "flex min-h-24 py-2 leading-7",
                inputClasses,
                className
            )}
            {...props}
        />
    );
}
