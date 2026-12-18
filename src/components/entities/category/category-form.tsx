"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { useNavigationGuard } from "@/components/layout/navigation-guard";
import {
    EntityCombobox,
    type QuickCreateResult
} from "@/components/shared/entity-combobox";
import { NormalizableInput } from "@/components/shared/normalizable-input";
import { FormActions } from "@/components/shared/page-parts";
import { SlugField } from "@/components/shared/slug-field";
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage
} from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
    categoryPath,
    collectDescendantIds,
    useAllCategories
} from "@/lib/api/categories";
import { handleFormError } from "@/lib/api/notify";
import { useCreateResource, useUpdateResource } from "@/lib/api/resources";
import type {
    Category,
    CreateCategoryRequest,
    UpdateCategoryRequest
} from "@/lib/api/types";
import {
    CATEGORY_FORM_FIELDS,
    categoryCreatePayload,
    categoryDefaults,
    categoryFormSchema,
    categoryUpdatePayload,
    type CategoryFormValues
} from "@/lib/schemas/category";

/** "ادبیات › شعر کلاسیک" style path of a category's ancestors, for combobox descriptions. */
export function useCategoryPathLabel(): (category: Category) => string | null {
    const all = useAllCategories();
    return useMemo(() => {
        const list = all.data ?? [];
        return (category: Category) => {
            const path = categoryPath(list, category.id);
            if (path.length === 0) return null;
            if (path.length === 1) return "دستهٔ اصلی";
            return path
                .slice(0, -1)
                .map((c) => c.name)
                .join(" › ");
        };
    }, [all.data]);
}

interface CategoryFormProps {
    category?: Category | null;
    mode?: "page" | "quick";
    initialName?: string;
    defaultParentId?: string;
    onSuccess?: (result: QuickCreateResult<Category>) => void;
    onCancel?: () => void;
}

export function CategoryForm({
    category = null,
    mode = "page",
    initialName = "",
    defaultParentId,
    onSuccess,
    onCancel
}: CategoryFormProps) {
    const { navigate } = useNavigationGuard();
    const all = useAllCategories();
    const describe = useCategoryPathLabel();
    const form = useForm<CategoryFormValues>({
        resolver: zodResolver(categoryFormSchema),
        defaultValues: category
            ? categoryDefaults(category)
            : { ...categoryDefaults(null, defaultParentId), name: initialName }
    });
    const create = useCreateResource<CreateCategoryRequest>("category");
    const update = useUpdateResource<UpdateCategoryRequest, Category>(
        "category"
    );

    const name = useWatch({ control: form.control, name: "name" });
    const parentId = useWatch({ control: form.control, name: "parentId" });

    // The parent selector must not offer the category itself or any of its descendants.
    const excludeIds = useMemo(() => {
        if (!category) return undefined;
        return all.data
            ? collectDescendantIds(all.data, category.id)
            : new Set([category.id]);
    }, [category, all.data]);

    const parentLabel = parentId
        ? (all.data?.find((c) => c.id === parentId)?.name ?? null)
        : null;

    const onSubmit = async (values: CategoryFormValues) => {
        const label = values.name.trim();
        try {
            if (category) {
                const body = categoryUpdatePayload(values, category);
                if (Object.keys(body).length === 0) {
                    toast.info("تغییری برای ذخیره وجود ندارد.");
                    return;
                }
                const updated = await update.mutateAsync({
                    id: category.id,
                    body
                });
                const next: Category = updated ?? { ...category, ...body };
                form.reset(categoryDefaults(next));
                toast.success(`دستهٔ «${label}» به‌روز شد.`);
                onSuccess?.({ id: category.id, item: next, name: label });
                return;
            }

            const result = await create.mutateAsync(
                categoryCreatePayload(values)
            );
            toast.success(`دستهٔ «${label}» ایجاد شد.`);
            if (mode === "quick") {
                onSuccess?.({ id: result.id, item: null, name: label });
                return;
            }
            if (result.id) {
                navigate(`/categories/${result.id}/edit`, { replace: true });
            } else {
                toast.info(
                    "سرور شناسهٔ دستهٔ تازه را برنگرداند؛ به فهرست بازمی‌گردیم."
                );
                navigate("/categories");
            }
        } catch (error) {
            handleFormError(error, form.setError, CATEGORY_FORM_FIELDS);
        }
    };

    return (
        <Form {...form}>
            <form
                onSubmit={form.handleSubmit(onSubmit)}
                noValidate
                className="space-y-5"
            >
                <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel required>نام دسته</FormLabel>
                            <FormControl>
                                <NormalizableInput
                                    name={field.name}
                                    ref={field.ref}
                                    value={field.value}
                                    onValueChange={field.onChange}
                                    onBlur={field.onBlur}
                                    placeholder="مثلاً شعر کلاسیک"
                                    autoFocus={mode === "quick"}
                                    autoComplete="off"
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                {mode === "page" ? (
                    <SlugField
                        control={form.control}
                        name="slug"
                        source={name}
                    />
                ) : null}

                <FormField
                    control={form.control}
                    name="parentId"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>دستهٔ والد</FormLabel>
                            <FormControl>
                                <EntityCombobox<Category>
                                    resource="category"
                                    value={field.value}
                                    onValueChange={(id) => field.onChange(id)}
                                    onBlur={field.onBlur}
                                    getLabel={(c) => c.name}
                                    getDescription={describe}
                                    selectedLabel={parentLabel}
                                    clearLabel="بدون والد (دستهٔ اصلی)"
                                    placeholder="بدون والد (دستهٔ اصلی)"
                                    searchPlaceholder="جست‌وجوی دسته…"
                                    excludeIds={excludeIds}
                                />
                            </FormControl>
                            <FormDescription>
                                {category
                                    ? "خودِ این دسته و زیرشاخه‌هایش در فهرست نیستند تا حلقه ساخته نشود."
                                    : "برای ساختن دستهٔ اصلی، والد را خالی بگذارید."}
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>توضیحات</FormLabel>
                            <FormControl>
                                <Textarea
                                    {...field}
                                    rows={mode === "quick" ? 3 : 4}
                                    placeholder="این دسته چه آثاری را در بر می‌گیرد…"
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="isActive"
                    render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between gap-4 rounded-lg border p-3">
                            <div className="space-y-1">
                                <FormLabel>دستهٔ فعال</FormLabel>
                                <FormDescription>
                                    با خاموش کردن، این دسته غیرفعال علامت
                                    می‌خورد.
                                </FormDescription>
                            </div>
                            <FormControl>
                                <Switch
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                    onBlur={field.onBlur}
                                />
                            </FormControl>
                        </FormItem>
                    )}
                />

                <FormActions
                    pending={form.formState.isSubmitting}
                    submitLabel={category ? "ذخیرهٔ تغییرات" : "ایجاد دسته"}
                    cancelHref={mode === "page" ? "/categories" : undefined}
                    onCancel={mode === "quick" ? onCancel : undefined}
                />
            </form>
        </Form>
    );
}
