import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

export const badgeVariants = cva(
    "inline-flex w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium [&>svg]:size-3",
    {
        variants: {
            variant: {
                default: "border-transparent bg-primary/10 text-primary",
                secondary:
                    "border-transparent bg-secondary text-secondary-foreground",
                outline: "text-foreground",
                success: "border-transparent bg-success-soft text-success",
                warning:
                    "border-transparent bg-warning-soft text-warning-foreground",
                destructive:
                    "border-transparent bg-destructive/10 text-destructive",
                gold: "border-gold/30 bg-gold/10 text-gold-foreground"
            }
        },
        defaultVariants: { variant: "default" }
    }
);

export function Badge({
    className,
    variant,
    asChild = false,
    ...props
}: React.ComponentProps<"span"> &
    VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
    const Comp = asChild ? Slot : "span";
    return (
        <Comp
            data-slot="badge"
            className={cn(badgeVariants({ variant }), className)}
            {...props}
        />
    );
}
