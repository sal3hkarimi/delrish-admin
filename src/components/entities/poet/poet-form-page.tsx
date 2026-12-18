"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { useNavigationGuard } from "@/components/layout/navigation-guard";
import { DeleteEntityDialog } from "@/components/shared/delete-entity-dialog";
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
import type { Poet } from "@/lib/api/types";
import { PoetForm } from "./poet-form";

export function PoetFormPage({ id }: { id?: string }) {
    const detail = useResourceDetail<Poet>("poet", id);
    const { navigate } = useNavigationGuard();
    const [deleteOpen, setDeleteOpen] = useState(false);

    if (id && detail.isPending) return <FormPageSkeleton />;
    if (id && detail.isError) {
        return (
            <FormPageError
                error={detail.error}
                onRetry={() => void detail.refetch()}
                notFoundTitle="این شاعر پیدا نشد"
                backHref="/poets"
                backLabel="بازگشت به شاعران"
            />
        );
    }

    const poet = detail.data ?? null;
    const name = poet
        ? poet.displayName || `${poet.firstName} ${poet.lastName}`
        : "";

    return (
        <>
            <PageHeader
                title={poet ? `ویرایش شاعر: ${name}` : "شاعر تازه"}
                breadcrumbs={[
                    { label: "شاعران", href: "/poets" },
                    { label: poet ? name : "شاعر تازه" }
                ]}
                actions={
                    poet ? (
                        <Button
                            variant="outline"
                            className="text-destructive hover:text-destructive"
                            onClick={() => setDeleteOpen(true)}
                        >
                            <Trash2 />
                            حذف
                        </Button>
                    ) : undefined
                }
            />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
                <Card>
                    <CardContent className="p-5 sm:p-6">
                        <PoetForm key={poet?.id ?? "new"} poet={poet} />
                    </CardContent>
                </Card>
                {poet ? (
                    <EntityMetaCard entity={poet}>
                        {poet.penName ? (
                            <div className="flex items-center justify-between gap-2">
                                <dt className="text-muted-foreground">تخلص</dt>
                                <dd>
                                    <Badge variant="gold">
                                        «{poet.penName}»
                                    </Badge>
                                </dd>
                            </div>
                        ) : null}
                    </EntityMetaCard>
                ) : (
                    <TipsCard
                        items={[
                            "فقط نام و نام خانوادگی الزامی است.",
                            "سال‌ها را میلادی و چهاررقمی بنویسید؛ ارقام فارسی هم پذیرفته می‌شود.",
                            "زادگاه و محل وفات فقط از فهرست مجاز سرور انتخاب می‌شوند."
                        ]}
                    />
                )}
            </div>
            {poet ? (
                <DeleteEntityDialog
                    resource="poet"
                    target={deleteOpen ? { id: poet.id, label: name } : null}
                    onClose={() => setDeleteOpen(false)}
                    title="حذف شاعر"
                    description={
                        <p>
                            اگر شعری به این شاعر نسبت داده شده باشد، ممکن است
                            سرور حذف را نپذیرد.
                        </p>
                    }
                    onDeleted={() => navigate("/poets", { replace: true })}
                />
            ) : null}
        </>
    );
}
