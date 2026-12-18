"use client";

import {
    EntityCombobox,
    type EntityComboboxProps
} from "@/components/shared/entity-combobox";
import type { Category } from "@/lib/api/types";
import { CategoryForm, useCategoryPathLabel } from "./category-form";

type CategoryComboboxProps = Omit<
    EntityComboboxProps<Category>,
    "resource" | "getLabel" | "getDescription" | "quickCreate"
> & {
    allowQuickCreate?: boolean;
};

export function CategoryCombobox({
    allowQuickCreate = true,
    ...props
}: CategoryComboboxProps) {
    const describe = useCategoryPathLabel();
    return (
        <EntityCombobox<Category>
            resource="category"
            getLabel={(category) => category.name}
            getDescription={describe}
            placeholder="دسته را انتخاب کنید"
            searchPlaceholder="جست‌وجوی دسته…"
            emptyText="دسته‌ای با این نام پیدا نشد."
            quickCreate={
                allowQuickCreate
                    ? {
                          title: "دستهٔ تازه",
                          render: ({ initialName, onCreated, onCancel }) => (
                              <CategoryForm
                                  mode="quick"
                                  initialName={initialName}
                                  onSuccess={onCreated}
                                  onCancel={onCancel}
                              />
                          )
                      }
                    : undefined
            }
            {...props}
        />
    );
}
