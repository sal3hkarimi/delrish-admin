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
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useResourceDetail } from "@/lib/api/resources";
import type { SimpleEntity } from "@/lib/api/types";
import {
    SIMPLE_ENTITY_CONFIGS,
    type SimpleEntityKind
} from "./simple-entity-config";
import { SimpleEntityForm } from "./simple-entity-form";

export function SimpleEntityFormPage({
    kind,
    id
}: {
    kind: SimpleEntityKind;
    id?: string;
}) {
    const config = SIMPLE_ENTITY_CONFIGS[kind];
    const detail = useResourceDetail<SimpleEntity>(kind, id);
    const { navigate } = useNavigationGuard();
    const [deleteOpen, setDeleteOpen] = useState(false);

    if (id && detail.isPending) return <FormPageSkeleton />;
    if (id && detail.isError) {
        return (
            <FormPageError
                error={detail.error}
                onRetry={() => void detail.refetch()}
                notFoundTitle={`این ${config.singular} پیدا نشد`}
                backHref={config.href}
                backLabel={`بازگشت به ${config.label}`}
            />
        );
    }

    const entity = detail.data ?? null;

    return (
        <>
            <PageHeader
                title={
                    entity
                        ? `ویرایش ${config.singular}: ${entity.name}`
                        : config.newLabel
                }
                breadcrumbs={[
                    { label: config.label, href: config.href },
                    { label: entity ? entity.name : config.newLabel }
                ]}
                actions={
                    entity ? (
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
                        <SimpleEntityForm
                            key={entity?.id ?? "new"}
                            config={config}
                            entity={entity}
                        />
                    </CardContent>
                </Card>
                {entity ? (
                    <EntityMetaCard entity={entity} />
                ) : (
                    <TipsCard
                        items={[
                            "نامک را خالی بگذارید تا سرور خودش از روی نام بسازد.",
                            "دکمهٔ عصای کنار نام، ی و ک عربی و نویسه‌های نامرئی نادرست را یکسان می‌کند."
                        ]}
                    />
                )}
            </div>
            {entity ? (
                <DeleteEntityDialog
                    resource={kind}
                    target={
                        deleteOpen
                            ? { id: entity.id, label: entity.name }
                            : null
                    }
                    onClose={() => setDeleteOpen(false)}
                    title={`حذف ${config.singular}`}
                    description={<p>{config.deleteWarning}</p>}
                    onDeleted={() => navigate(config.href, { replace: true })}
                />
            ) : null}
        </>
    );
}
