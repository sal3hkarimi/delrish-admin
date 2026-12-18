"use client";

import { useWatch, type UseFormReturn } from "react-hook-form";
import { CategoryCombobox } from "@/components/entities/category/category-combobox";
import { PoetCombobox } from "@/components/entities/poet/poet-combobox";
import { TypeCombobox } from "@/components/entities/simple/type-combobox";
import { JalaliDatePicker } from "@/components/shared/jalali-date-picker";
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
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { Poem } from "@/lib/api/types";
import { todayApiDate } from "@/lib/date/jalali";
import type { PoemMetaValues } from "@/lib/schemas/poem";

interface MetadataPanelProps {
    form: UseFormReturn<PoemMetaValues>;
    /** Server version, used for combobox labels of the initial values. */
    poem: Poem | null;
}

export function MetadataPanel({ form, poem }: MetadataPanelProps) {
    const title = useWatch({ control: form.control, name: "title" });
    const isDraft = useWatch({ control: form.control, name: "isDraft" });

    return (
        <Form {...form}>
            <form
                onSubmit={(event) => event.preventDefault()}
                noValidate
                className="space-y-4"
            >
                <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel required>عنوان</FormLabel>
                            <FormControl>
                                <Input
                                    {...field}
                                    placeholder="مثلاً غزل شمارهٔ ۱"
                                    autoComplete="off"
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <SlugField control={form.control} name="slug" source={title} />

                <FormField
                    control={form.control}
                    name="description"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>توضیح کوتاه</FormLabel>
                            <FormControl>
                                <Textarea
                                    {...field}
                                    rows={3}
                                    placeholder="یک جمله دربارهٔ مضمون شعر…"
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="categoryId"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel required>دسته‌بندی</FormLabel>
                            <FormControl>
                                <CategoryCombobox
                                    value={field.value}
                                    onValueChange={(id) => field.onChange(id)}
                                    onBlur={field.onBlur}
                                    selectedLabel={
                                        poem && field.value === poem.categoryId
                                            ? (poem.category?.name ?? null)
                                            : null
                                    }
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="typeId"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel required>نوع شعر</FormLabel>
                            <FormControl>
                                <TypeCombobox
                                    value={field.value}
                                    onValueChange={(id) => field.onChange(id)}
                                    onBlur={field.onBlur}
                                    selectedLabel={
                                        poem && field.value === poem.typeId
                                            ? (poem.type?.name ?? null)
                                            : null
                                    }
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="poetId"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>شاعر</FormLabel>
                            <FormControl>
                                <PoetCombobox
                                    value={field.value}
                                    onValueChange={(id) => field.onChange(id)}
                                    onBlur={field.onBlur}
                                    clearLabel="بدون شاعر"
                                    placeholder="بدون شاعر"
                                    selectedLabel={
                                        poem &&
                                        field.value &&
                                        field.value === poem.poetId
                                            ? (poem.poet?.displayName ?? null)
                                            : null
                                    }
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <div className="space-y-3 rounded-xl border p-3">
                    <FormField
                        control={form.control}
                        name="isDraft"
                        render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between gap-3">
                                <div className="space-y-1">
                                    <FormLabel>پیش‌نویس</FormLabel>
                                    <FormDescription>
                                        شعر پیش‌نویس تاریخ انتشار ندارد.
                                    </FormDescription>
                                </div>
                                <FormControl>
                                    <Switch
                                        checked={field.value}
                                        onBlur={field.onBlur}
                                        onCheckedChange={(checked) => {
                                            field.onChange(checked);
                                            if (
                                                !checked &&
                                                !form.getValues("publishedAt")
                                            ) {
                                                form.setValue(
                                                    "publishedAt",
                                                    todayApiDate(),
                                                    {
                                                        shouldDirty: true,
                                                        shouldValidate: true
                                                    }
                                                );
                                            }
                                        }}
                                    />
                                </FormControl>
                            </FormItem>
                        )}
                    />
                    <FormField
                        control={form.control}
                        name="publishedAt"
                        render={({ field }) => (
                            <FormItem>
                                <FormLabel required={!isDraft}>
                                    تاریخ انتشار
                                </FormLabel>
                                <FormControl>
                                    <JalaliDatePicker
                                        value={field.value}
                                        onChange={(value) =>
                                            field.onChange(value)
                                        }
                                        onBlur={field.onBlur}
                                        disabled={isDraft}
                                        clearable={false}
                                        placeholder={
                                            isDraft
                                                ? "پیش‌نویس است"
                                                : "تاریخ را انتخاب کنید"
                                        }
                                    />
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                </div>
            </form>
        </Form>
    );
}
