"use client";

import { useRef, type ReactNode } from "react";
import { toast } from "sonner";
import type { CrudResource } from "@/lib/api/endpoints";
import { notifyError } from "@/lib/api/notify";
import { useDeleteResource } from "@/lib/api/resources";
import { ConfirmDialog } from "./confirm-dialog";

interface DeleteEntityDialogProps {
    resource: CrudResource;
    /** null = closed. */
    target: { id: string; label: string } | null;
    onClose: () => void;
    title: string;
    description?: ReactNode;
    onDeleted?: () => void;
}

export function DeleteEntityDialog({
    resource,
    target,
    onClose,
    title,
    description,
    onDeleted
}: DeleteEntityDialogProps) {
    const remove = useDeleteResource(resource);
    // Keep the label visible during the close animation.
    const lastLabel = useRef("");
    if (target) lastLabel.current = target.label;

    return (
        <ConfirmDialog
            open={target !== null}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
            title={title}
            description={
                <div className="space-y-2">
                    <p>
                        «{lastLabel.current}» برای همیشه حذف می‌شود و این کار
                        برگشت‌پذیر نیست.
                    </p>
                    {description}
                </div>
            }
            confirmLabel="حذف"
            onConfirm={async () => {
                if (!target) return;
                try {
                    await remove.mutateAsync({ id: target.id });
                    toast.success(`«${target.label}» حذف شد.`);
                    onDeleted?.();
                } catch (error) {
                    notifyError(error, {
                        title: `حذف «${target.label}» انجام نشد.`
                    });
                    throw error;
                }
            }}
        />
    );
}
