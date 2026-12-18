"use client";

import {
    EntityCombobox,
    type EntityComboboxProps
} from "@/components/shared/entity-combobox";
import type { PoemType } from "@/lib/api/types";
import { SIMPLE_ENTITY_CONFIGS } from "./simple-entity-config";
import { SimpleEntityForm } from "./simple-entity-form";

type TypeComboboxProps = Omit<
    EntityComboboxProps<PoemType>,
    "resource" | "getLabel" | "quickCreate"
>;

export function TypeCombobox(props: TypeComboboxProps) {
    return (
        <EntityCombobox<PoemType>
            resource="type"
            getLabel={(type) => type.name}
            placeholder="نوع شعر را انتخاب کنید"
            searchPlaceholder="جست‌وجوی نوع شعر…"
            emptyText="نوع شعری با این نام پیدا نشد."
            quickCreate={{
                title: "نوع شعر تازه",
                render: ({ initialName, onCreated, onCancel }) => (
                    <SimpleEntityForm
                        config={SIMPLE_ENTITY_CONFIGS.type}
                        mode="quick"
                        initialName={initialName}
                        onSuccess={onCreated}
                        onCancel={onCancel}
                    />
                )
            }}
            {...props}
        />
    );
}
