"use client";

import { TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { useAllCategories } from "@/lib/api/categories";
import { isApiRequestError } from "@/lib/api/client";
import { notifyError } from "@/lib/api/notify";
import { useDeleteResource } from "@/lib/api/resources";
import type { Category, CategoryDeleteStrategy } from "@/lib/api/types";
import { toFaDigits } from "@/lib/persian/digits";
import { cn } from "@/lib/utils";

interface CategoryDeleteDialogProps {
    category: Category | null;
    onClose: () => void;
    onDeleted?: () => void;
}

export function CategoryDeleteDialog({
    category,
    onClose,
    onDeleted
}: CategoryDeleteDialogProps) {
    const remove = useDeleteResource("category");
    const all = useAllCategories();
    const [strategy, setStrategy] = useState<CategoryDeleteStrategy>("block");
    const [blockedMessage, setBlockedMessage] = useState<string | null>(null);

    const last = useRef<Category | null>(null);
    if (category) last.current = category;
    const current = category ?? last.current;

    const categoryId = category?.id;
    useEffect(() => {
        if (categoryId) {
            setStrategy("block");
            setBlockedMessage(null);
        }
    }, [categoryId]);

    const children =
        current && all.data
            ? all.data.filter((c) => c.parentId === current.id)
            : [];
    const parentName = current?.parentId
        ? (all.data?.find((c) => c.id === current.parentId)?.name ?? null)
        : null;

    const onConfirm = async () => {
        if (!current) return;
        try {
            await remove.mutateAsync({ id: current.id, query: { strategy } });
            toast.success(`دستهٔ «${current.name}» حذف شد.`);
            onDeleted?.();
        } catch (error) {
            if (
                isApiRequestError(error) &&
                error.kind === "business" &&
                strategy === "block"
            ) {
                setBlockedMessage(error.messages.join(" "));
                setStrategy("reparent");
            } else {
                notifyError(error, {
                    title: `حذف دستهٔ «${current.name}» انجام نشد.`
                });
            }
            throw error;
        }
    };

    const optionClass =
        "flex cursor-pointer gap-3 rounded-lg border p-3 transition-colors duration-150 hover:bg-muted/50 has-[:checked]:border-primary has-[:checked]:bg-primary/5";

    return (
        <ConfirmDialog
            open={category !== null}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
            title={`حذف دستهٔ «${current?.name ?? ""}»`}
            description={
                all.isPending ? (
                    <p>در حال بررسی زیردسته‌ها…</p>
                ) : children.length > 0 ? (
                    <p>
                        این دسته {toFaDigits(children.length)} زیردستهٔ مستقیم
                        دارد:{" "}
                        {children
                            .slice(0, 5)
                            .map((c) => `«${c.name}»`)
                            .join("، ")}
                        {children.length > 5 ? " و…" : ""}
                    </p>
                ) : (
                    <p>
                        این دسته زیردسته‌ای ندارد. اگر شعری به آن وابسته باشد،
                        ممکن است سرور حذف را نپذیرد.
                    </p>
                )
            }
            confirmLabel="حذف"
            onConfirm={onConfirm}
        >
            <fieldset className="space-y-2">
                <legend className="mb-2 text-sm font-medium">روش حذف</legend>
                <label className={optionClass}>
                    <input
                        type="radio"
                        name="category-delete-strategy"
                        value="block"
                        checked={strategy === "block"}
                        onChange={() => setStrategy("block")}
                        className="mt-1 size-4 shrink-0 accent-primary"
                    />
                    <span className="space-y-1">
                        <span className="block text-sm font-medium">
                            فقط اگر زیردسته نداشته باشد (block)
                        </span>
                        <span className="block text-xs leading-5 text-muted-foreground">
                            اگر این دسته زیردسته داشته باشد، سرور حذف را
                            نمی‌پذیرد و چیزی تغییر نمی‌کند. امن‌ترین گزینه است.
                        </span>
                    </span>
                </label>
                <label className={optionClass}>
                    <input
                        type="radio"
                        name="category-delete-strategy"
                        value="reparent"
                        checked={strategy === "reparent"}
                        onChange={() => setStrategy("reparent")}
                        className="mt-1 size-4 shrink-0 accent-primary"
                    />
                    <span className="space-y-1">
                        <span className="block text-sm font-medium">
                            انتقال زیردسته‌ها و سپس حذف (reparent)
                        </span>
                        <span className="block text-xs leading-5 text-muted-foreground">
                            {parentName
                                ? `زیردسته‌های مستقیم به «${parentName}» (والدِ همین دسته) منتقل می‌شوند و سپس این دسته حذف می‌شود.`
                                : "زیردسته‌های مستقیم به سطح اصلی (بدون والد) منتقل می‌شوند و سپس این دسته حذف می‌شود."}
                        </span>
                    </span>
                </label>
            </fieldset>

            {blockedMessage ? (
                <div
                    role="alert"
                    className={cn(
                        "flex gap-2 rounded-lg border border-warning/40 bg-warning-soft p-3 text-sm text-warning-foreground"
                    )}
                >
                    <TriangleAlert
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden
                    />
                    <div className="space-y-1">
                        <p className="font-medium">
                            سرور حذف را نپذیرفت، چون این دسته زیردسته دارد.
                        </p>
                        <p
                            dir="ltr"
                            className="text-right font-mono text-xs opacity-80"
                        >
                            {blockedMessage}
                        </p>
                        <p>
                            روش «انتقال زیردسته‌ها» انتخاب شد. اگر موافقید،
                            دوباره «حذف» را بزنید.
                        </p>
                    </div>
                </div>
            ) : null}
        </ConfirmDialog>
    );
}
