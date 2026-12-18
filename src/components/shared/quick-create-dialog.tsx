"use client";

import type { ReactNode } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle
} from "@/components/ui/dialog";

interface QuickCreateDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    children: ReactNode;
}

export function QuickCreateDialog({
    open,
    onOpenChange,
    title,
    description,
    children
}: QuickCreateDialogProps) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="max-w-lg"
                aria-describedby={description ? undefined : undefined}
            >
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription>
                        {description ??
                            "پس از ذخیره، مورد تازه خودکار انتخاب می‌شود."}
                    </DialogDescription>
                </DialogHeader>
                {/* React submit events bubble through portals; keep the inner form from submitting an outer one. */}
                <div onSubmit={(event) => event.stopPropagation()}>
                    {children}
                </div>
            </DialogContent>
        </Dialog>
    );
}
