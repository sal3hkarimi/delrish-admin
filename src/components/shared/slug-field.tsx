"use client";

import { Link2 } from "lucide-react";
import type { Control, FieldPath, FieldValues } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import {
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { slugify } from "@/lib/persian/slug";

interface SlugFieldProps<T extends FieldValues> {
    control: Control<T>;
    name: FieldPath<T>;
    /** The text the backend derives the slug from (name/title). */
    source: string;
    label?: string;
}

export function SlugField<T extends FieldValues>({
    control,
    name,
    source,
    label = "نامک (slug)"
}: SlugFieldProps<T>) {
    return (
        <FormField
            control={control}
            name={name}
            render={({ field }) => {
                const value =
                    typeof field.value === "string" ? field.value : "";
                const auto = slugify(source);
                const preview = value.trim() || auto;
                return (
                    <FormItem>
                        <FormLabel>{label}</FormLabel>
                        <FormControl>
                            <Input
                                dir="auto"
                                name={field.name}
                                ref={field.ref}
                                onBlur={field.onBlur}
                                value={value}
                                onChange={(event) =>
                                    field.onChange(
                                        event.target.value.replace(/\s+/g, "-")
                                    )
                                }
                                placeholder={
                                    auto
                                        ? `خودکار: ${auto}`
                                        : "خالی بگذارید تا خودکار ساخته شود"
                                }
                            />
                        </FormControl>
                        <p className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                            <Link2 className="size-3.5 shrink-0" aria-hidden />
                            {preview ? (
                                <span dir="ltr" className="truncate">
                                    …/
                                    <bdi className="font-medium text-foreground">
                                        {preview}
                                    </bdi>
                                </span>
                            ) : (
                                <span>
                                    پس از نوشتن نام، پیش‌نمایش نامک اینجا دیده
                                    می‌شود.
                                </span>
                            )}
                            {!value.trim() && preview ? (
                                <Badge variant="secondary">خودکار</Badge>
                            ) : null}
                        </p>
                        <FormDescription>
                            اگر خالی بماند، سرور نامک را می‌سازد؛ پیش‌نمایش
                            خودکار تقریبی است.
                        </FormDescription>
                        <FormMessage />
                    </FormItem>
                );
            }}
        />
    );
}
