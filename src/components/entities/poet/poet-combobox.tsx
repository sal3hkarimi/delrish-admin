"use client";

import {
    EntityCombobox,
    type EntityComboboxProps
} from "@/components/shared/entity-combobox";
import type { Poet } from "@/lib/api/types";
import { formatPoetYears, PoetForm } from "./poet-form";

type PoetComboboxProps = Omit<
    EntityComboboxProps<Poet>,
    "resource" | "getLabel" | "getDescription" | "quickCreate"
>;

export function PoetCombobox(props: PoetComboboxProps) {
    return (
        <EntityCombobox<Poet>
            resource="poet"
            getLabel={(poet) =>
                poet.displayName || `${poet.firstName} ${poet.lastName}`
            }
            getDescription={(poet) =>
                [
                    poet.penName ? `تخلص: ${poet.penName}` : null,
                    formatPoetYears(poet)
                ]
                    .filter(Boolean)
                    .join(" · ") || null
            }
            placeholder="شاعر را انتخاب کنید"
            searchPlaceholder="جست‌وجوی شاعر…"
            emptyText="شاعری با این نام پیدا نشد."
            quickCreate={{
                title: "شاعر تازه",
                description:
                    "فقط نام‌ها را وارد کنید؛ جزئیات بیشتر را بعداً از صفحهٔ شاعر کامل کنید.",
                render: ({ initialName, onCreated, onCancel }) => (
                    <PoetForm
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
