"use client";

import { TriangleAlert } from "lucide-react";
import { useState, type MouseEvent, type ReactNode } from "react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle
} from "@/components/ui/alert-dialog";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

interface ConfirmDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: ReactNode;
    description?: ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    variant?: "default" | "destructive";
    confirmDisabled?: boolean;
    /** May return a promise; the dialog stays open with a spinner until it settles and closes only on success. */
    onConfirm: () => unknown | Promise<unknown>;
    children?: ReactNode;
}

export function ConfirmDialog({
    open,
    onOpenChange,
    title,
    description,
    confirmLabel = "حذف",
    cancelLabel = "انصراف",
    variant = "destructive",
    confirmDisabled,
    onConfirm,
    children
}: ConfirmDialogProps) {
    const [pending, setPending] = useState(false);

    const handleConfirm = async (event: MouseEvent) => {
        event.preventDefault();
        setPending(true);
        try {
            await onConfirm();
            onOpenChange(false);
        } catch {
            // The caller reports the error; keep the dialog open so the user can react.
        } finally {
            setPending(false);
        }
    };

    return (
        <AlertDialog
            open={open}
            onOpenChange={(next) => !pending && onOpenChange(next)}
        >
            <AlertDialogContent
                aria-describedby={description ? undefined : undefined}
            >
                <AlertDialogHeader>
                    <div className="flex items-start gap-3">
                        <span
                            className={cn(
                                "grid size-10 shrink-0 place-items-center rounded-full",
                                variant === "destructive"
                                    ? "bg-destructive/10 text-destructive"
                                    : "bg-primary/10 text-primary"
                            )}
                        >
                            <TriangleAlert className="size-5" aria-hidden />
                        </span>
                        <div className="min-w-0 space-y-1.5 pt-1">
                            <AlertDialogTitle>{title}</AlertDialogTitle>
                            {description ? (
                                <AlertDialogDescription asChild>
                                    <div>{description}</div>
                                </AlertDialogDescription>
                            ) : null}
                        </div>
                    </div>
                </AlertDialogHeader>
                {children}
                <AlertDialogFooter>
                    <AlertDialogCancel disabled={pending}>
                        {cancelLabel}
                    </AlertDialogCancel>
                    <AlertDialogAction
                        variant={variant}
                        onClick={handleConfirm}
                        disabled={pending || confirmDisabled}
                    >
                        {pending ? <Spinner /> : null}
                        {confirmLabel}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
