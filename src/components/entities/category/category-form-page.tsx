"use client";

import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { useNavigationGuard } from "@/components/layout/navigation-guard";
import {
    EntityMetaCard,
    FormPageError,
    FormPageSkeleton,
    TipsCard
} from "@/components/shared/page-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useResourceDetail } from "@/lib/api/resources";
import type { Category } from "@/lib/api/types";
import { CategoryDeleteDialog } from "./category-delete-dialog";
import { CategoryForm } from "./category-form";

export function CategoryFormPage({
    id,
    parentId
}: {
    id?: string;
    parentId?: string;
}) {
    const detail = useResourceDetail<Category>("category", id);
    const { navigate } = useNavigationGuard();
    const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

    if (id && detail.isPending) return <FormPageSkeleton />;
    if (id && detail.isError) {
        return (
            <FormPageError
                error={detail.error}
                onRetry={() => void detail.refetch()}
                notFoundTitle="این دسته پیدا نشد"
                backHref="/categories"
                backLabel="بازگشت به دسته‌بندی‌ها"
            />
        );
    }

    const category = detail.data ?? null;

    return (
        <>
            <PageHeader
                title={
                    category ? `ویرایش دسته: ${category.name}` : "دستهٔ تازه"
                }
                breadcrumbs={[
                    { label: "دسته‌بندی‌ها", href: "/categories" },
                    { label: category ? category.name : "دستهٔ تازه" }
                ]}
                actions={
                    category ? (
                        <>
                            <Button asChild variant="outline">
                                <Link
                                    href={`/categories/new?parent=${category.id}`}
                                >
                                    <Plus />
                                    زیردستهٔ تازه
                                </Link>
                            </Button>
                            <Button
                                variant="outline"
                                className="text-destructive hover:text-destructive"
                                onClick={() => setDeleteTarget(category)}
                            >
                                <Trash2 />
                                حذف
                            </Button>
                        </>
                    ) : undefined
                }
            />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
                <Card>
                    <CardContent className="p-5 sm:p-6">
                        <CategoryForm
                            key={category?.id ?? `new-${parentId ?? ""}`}
                            category={category}
                            defaultParentId={parentId}
                        />
                    </CardContent>
                </Card>
                {category ? (
                    <EntityMetaCard entity={category}>
                        <div className="flex items-center justify-between gap-2">
                            <dt className="text-muted-foreground">وضعیت</dt>
                            <dd>
                                {category.isActive ? (
                                    <Badge variant="success">فعال</Badge>
                                ) : (
                                    <Badge variant="secondary">غیرفعال</Badge>
                                )}
                            </dd>
                        </div>
                    </EntityMetaCard>
                ) : (
                    <TipsCard
                        items={[
                            "برای دستهٔ اصلی، والد را خالی بگذارید.",
                            "نامک را خالی بگذارید تا سرور خودش بسازد؛ نامک فارسی هم مجاز است.",
                            "از نمای درختی می‌توانید مستقیم زیردسته اضافه کنید."
                        ]}
                    />
                )}
            </div>
            <CategoryDeleteDialog
                category={deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onDeleted={() => navigate("/categories", { replace: true })}
            />
        </>
    );
}
