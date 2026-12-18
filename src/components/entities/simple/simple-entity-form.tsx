"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { useNavigationGuard } from "@/components/layout/navigation-guard";
import type { QuickCreateResult } from "@/components/shared/entity-combobox";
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
import { Textarea } from "@/components/ui/textarea";
import { handleFormError } from "@/lib/api/notify";
import { useCreateResource, useUpdateResource } from "@/lib/api/resources";
import type {
    CreateSimpleEntityRequest,
    SimpleEntity,
    UpdateSimpleEntityRequest
} from "@/lib/api/types";
import { toFaDigits } from "@/lib/persian/digits";
import {
    makeSimpleEntitySchema,
    SIMPLE_ENTITY_FORM_FIELDS,
    simpleEntityCreatePayload,
    simpleEntityDefaults,
    simpleEntityUpdatePayload,
    type SimpleEntityFormValues
} from "@/lib/schemas/simple-entity";
import type { SimpleEntityConfig } from "./simple-entity-config";

interface SimpleEntityFormProps {
    config: SimpleEntityConfig;
    entity?: SimpleEntity | null;
    mode?: "page" | "quick";
    initialName?: string;
    onSuccess?: (result: QuickCreateResult<SimpleEntity>) => void;
    onCancel?: () => void;
}

export function SimpleEntityForm({
    config,
    entity = null,
    mode = "page",
    initialName = "",
    onSuccess,
    onCancel
}: SimpleEntityFormProps) {
    const { navigate } = useNavigationGuard();
    const schema = useMemo(
        () => makeSimpleEntitySchema(config.nameLabel, config.limits),
        [config]
    );
    const form = useForm<SimpleEntityFormValues>({
        resolver: zodResolver(schema),
        defaultValues: entity
            ? simpleEntityDefaults(entity)
            : { ...simpleEntityDefaults(null), name: initialName }
    });
    const create = useCreateResource<CreateSimpleEntityRequest>(config.kind);
    const update = useUpdateResource<UpdateSimpleEntityRequest, SimpleEntity>(
        config.kind
    );
    const name = useWatch({ control: form.control, name: "name" });
    const description = useWatch({
        control: form.control,
        name: "description"
    });

    const onSubmit = async (values: SimpleEntityFormValues) => {
        const label = values.name.trim();
        try {
            if (entity) {
                const body = simpleEntityUpdatePayload(values, entity);
                if (Object.keys(body).length === 0) {
                    toast.info("تغییری برای ذخیره وجود ندارد.");
                    return;
                }
                const updated = await update.mutateAsync({
                    id: entity.id,
                    body
                });
                const next: SimpleEntity = updated ?? { ...entity, ...body };
                form.reset(simpleEntityDefaults(next));
                toast.success(`${config.singular} «${label}» به‌روز شد.`);
                onSuccess?.({ id: entity.id, item: next, name: label });
                return;
            }

            const result = await create.mutateAsync(
                simpleEntityCreatePayload(values)
            );
            toast.success(`${config.singular} «${label}» ایجاد شد.`);
            if (mode === "quick") {
                onSuccess?.({ id: result.id, item: null, name: label });
                return;
            }
            if (result.id) {
                navigate(`${config.href}/${result.id}/edit`, { replace: true });
            } else {
                toast.info(
                    "سرور شناسهٔ مورد تازه را برنگرداند؛ به فهرست بازمی‌گردیم."
                );
                navigate(config.href);
            }
        } catch (error) {
            handleFormError(error, form.setError, SIMPLE_ENTITY_FORM_FIELDS);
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
                            <FormLabel required>{config.nameLabel}</FormLabel>
                            <FormControl>
                                <NormalizableInput
                                    name={field.name}
                                    ref={field.ref}
                                    value={field.value}
                                    onValueChange={field.onChange}
                                    onBlur={field.onBlur}
                                    placeholder={config.namePlaceholder}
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
                    name="description"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>توضیحات</FormLabel>
                            <FormControl>
                                <Textarea
                                    {...field}
                                    rows={mode === "quick" ? 3 : 5}
                                    placeholder={config.descriptionPlaceholder}
                                />
                            </FormControl>
                            <FormDescription className="flex justify-between gap-2">
                                <span>اختیاری</span>
                                <span className="tabular-nums">
                                    {toFaDigits(description.length)} /{" "}
                                    {toFaDigits(config.limits.descriptionMax)}
                                </span>
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormActions
                    pending={form.formState.isSubmitting}
                    submitLabel={
                        entity ? "ذخیرهٔ تغییرات" : `ایجاد ${config.singular}`
                    }
                    cancelHref={mode === "page" ? config.href : undefined}
                    onCancel={mode === "quick" ? onCancel : undefined}
                />
            </form>
        </Form>
    );
}
