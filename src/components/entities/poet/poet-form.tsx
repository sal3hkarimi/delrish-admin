"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, ChevronsUpDown, TriangleAlert } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { useNavigationGuard } from "@/components/layout/navigation-guard";
import type { QuickCreateResult } from "@/components/shared/entity-combobox";
import { FormActions } from "@/components/shared/page-parts";
import { SlugField } from "@/components/shared/slug-field";
import { Button } from "@/components/ui/button";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList
} from "@/components/ui/command";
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
import {
    Popover,
    PopoverContent,
    PopoverTrigger
} from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { handleFormError } from "@/lib/api/notify";
import { useCreateResource, useUpdateResource } from "@/lib/api/resources";
import {
    isPoetPlace,
    POET_PLACES,
    type CreatePoetRequest,
    type Poet,
    type PoetPlace,
    type UpdatePoetRequest
} from "@/lib/api/types";
import { toEnDigits, toFaDigits } from "@/lib/persian/digits";
import {
    apiDateToYear,
    POET_FORM_FIELDS,
    poetCreatePayload,
    poetDefaults,
    poetFormSchema,
    poetUpdatePayload,
    type PoetFormValues
} from "@/lib/schemas/poet";
import { cn } from "@/lib/utils";

export function formatPoetYears(
    poet: Pick<Poet, "birthYear" | "deathYear">
): string | null {
    const birth = apiDateToYear(poet.birthYear);
    const death = apiDateToYear(poet.deathYear);
    if (birth && death) return `${toFaDigits(birth)}–${toFaDigits(death)}`;
    if (birth) return `زادهٔ ${toFaDigits(birth)}`;
    if (death) return `درگذشتهٔ ${toFaDigits(death)}`;
    return null;
}

function splitName(full: string): { firstName: string; lastName: string } {
    const parts = full.trim().split(/\s+/).filter(Boolean);
    return { firstName: parts[0] ?? "", lastName: parts.slice(1).join(" ") };
}

type YearInputProps = Omit<ComponentProps<"input">, "value" | "onChange"> & {
    value: string;
    onChange: (value: string) => void;
};

/** Stores Latin digits, displays Persian digits, accepts both. */
function YearInput({ value, onChange, ...props }: YearInputProps) {
    return (
        <Input
            inputMode="numeric"
            autoComplete="off"
            className="tabular-nums"
            placeholder="مثلاً ۱۳۱۵"
            value={toFaDigits(value)}
            onChange={(event) =>
                onChange(
                    toEnDigits(event.target.value)
                        .replace(/\D/g, "")
                        .slice(0, 4)
                )
            }
            {...props}
        />
    );
}

type PlaceComboboxProps = Omit<
    ComponentProps<"button">,
    "value" | "onChange"
> & {
    value: PoetPlace | "";
    onValueChange: (value: PoetPlace | "") => void;
};

/** Strict to the backend enum: free text is not allowed. */
function PlaceCombobox({
    value,
    onValueChange,
    className,
    ...triggerProps
}: PlaceComboboxProps) {
    const [open, setOpen] = useState(false);
    const pick = (next: PoetPlace | "") => {
        onValueChange(next);
        setOpen(false);
    };
    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    className={cn(
                        "w-full justify-between px-3 font-normal aria-invalid:border-destructive",
                        !value && "text-muted-foreground",
                        className
                    )}
                    {...triggerProps}
                >
                    {value || "نامشخص"}
                    <ChevronsUpDown className="size-4 opacity-50" aria-hidden />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-48 p-0">
                <Command>
                    <CommandInput placeholder="جست‌وجوی شهر…" />
                    <CommandList>
                        <CommandEmpty>
                            این شهر در فهرست مجاز سرور نیست.
                        </CommandEmpty>
                        <CommandGroup>
                            <CommandItem
                                value="نامشخص"
                                onSelect={() => pick("")}
                            >
                                <Check
                                    className={cn(
                                        "text-primary",
                                        value ? "opacity-0" : "opacity-100"
                                    )}
                                />
                                <span className="text-muted-foreground">
                                    نامشخص
                                </span>
                            </CommandItem>
                            {POET_PLACES.map((place) => (
                                <CommandItem
                                    key={place}
                                    value={place}
                                    onSelect={() => pick(place)}
                                >
                                    <Check
                                        className={cn(
                                            "text-primary",
                                            value === place
                                                ? "opacity-100"
                                                : "opacity-0"
                                        )}
                                    />
                                    {place}
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}

function StoredPlaceNotice({ stored }: { stored: string | null | undefined }) {
    if (!stored || isPoetPlace(stored)) return null;
    return (
        <p className="flex items-start gap-1.5 text-xs leading-5 text-warning-foreground">
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            مقدار ذخیره‌شدهٔ «{stored}» در فهرست مجاز سرور نیست؛ تا وقتی شهر
            دیگری انتخاب نکنید، دست نمی‌خورد.
        </p>
    );
}

interface PoetFormProps {
    poet?: Poet | null;
    mode?: "page" | "quick";
    initialName?: string;
    onSuccess?: (result: QuickCreateResult<Poet>) => void;
    onCancel?: () => void;
}

export function PoetForm({
    poet = null,
    mode = "page",
    initialName = "",
    onSuccess,
    onCancel
}: PoetFormProps) {
    const { navigate } = useNavigationGuard();
    const form = useForm<PoetFormValues>({
        resolver: zodResolver(poetFormSchema),
        defaultValues: poet
            ? poetDefaults(poet)
            : { ...poetDefaults(null), ...splitName(initialName) }
    });
    const create = useCreateResource<CreatePoetRequest>("poet");
    const update = useUpdateResource<UpdatePoetRequest, Poet>("poet");

    const firstName = useWatch({ control: form.control, name: "firstName" });
    const lastName = useWatch({ control: form.control, name: "lastName" });
    const fullName = `${firstName} ${lastName}`.trim();
    const quick = mode === "quick";

    const onSubmit = async (values: PoetFormValues) => {
        const label =
            values.displayName.trim() ||
            `${values.firstName.trim()} ${values.lastName.trim()}`;
        try {
            if (poet) {
                const body = poetUpdatePayload(values, poet);
                if (Object.keys(body).length === 0) {
                    toast.info("تغییری برای ذخیره وجود ندارد.");
                    return;
                }
                const updated = await update.mutateAsync({ id: poet.id, body });
                const next: Poet = updated ?? { ...poet, ...body };
                form.reset(poetDefaults(next));
                toast.success(`اطلاعات «${label}» به‌روز شد.`);
                onSuccess?.({ id: poet.id, item: next, name: label });
                return;
            }

            const result = await create.mutateAsync(poetCreatePayload(values));
            toast.success(`شاعر «${label}» افزوده شد.`);
            if (quick) {
                onSuccess?.({ id: result.id, item: null, name: label });
                return;
            }
            if (result.id) {
                navigate(`/poets/${result.id}/edit`, { replace: true });
            } else {
                toast.info(
                    "سرور شناسهٔ شاعر تازه را برنگرداند؛ به فهرست بازمی‌گردیم."
                );
                navigate("/poets");
            }
        } catch (error) {
            handleFormError(error, form.setError, POET_FORM_FIELDS);
        }
    };

    return (
        <Form {...form}>
            <form
                onSubmit={form.handleSubmit(onSubmit)}
                noValidate
                className="space-y-6"
            >
                <fieldset className="space-y-4">
                    {!quick ? (
                        <legend className="mb-3 text-sm font-semibold text-gold-foreground">
                            نام و نشان
                        </legend>
                    ) : null}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormField
                            control={form.control}
                            name="firstName"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel required>نام</FormLabel>
                                    <FormControl>
                                        <Input
                                            {...field}
                                            placeholder="مثلاً حسن"
                                            autoComplete="off"
                                            autoFocus={quick}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="lastName"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel required>نام خانوادگی</FormLabel>
                                    <FormControl>
                                        <Input
                                            {...field}
                                            placeholder="مثلاً کاشی"
                                            autoComplete="off"
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormField
                            control={form.control}
                            name="displayName"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>نام نمایشی</FormLabel>
                                    <FormControl>
                                        <Input
                                            {...field}
                                            placeholder={
                                                fullName
                                                    ? `خودکار: ${fullName}`
                                                    : "نامی که در سایت نمایش داده می‌شود"
                                            }
                                            autoComplete="off"
                                        />
                                    </FormControl>
                                    <FormDescription>
                                        اگر خالی بماند، از نام و نام خانوادگی
                                        ساخته می‌شود.
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="penName"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>تخلص</FormLabel>
                                    <FormControl>
                                        <Input
                                            {...field}
                                            placeholder="مثلاً حسن"
                                            autoComplete="off"
                                            className="font-semibold"
                                        />
                                    </FormControl>
                                    <FormDescription>
                                        تخلص در فهرست‌ها برجسته نمایش داده
                                        می‌شود.
                                    </FormDescription>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>
                    {!quick ? (
                        <SlugField
                            control={form.control}
                            name="slug"
                            source={fullName}
                        />
                    ) : null}
                </fieldset>

                {!quick ? (
                    <>
                        <fieldset className="space-y-4">
                            <legend className="mb-3 text-sm font-semibold text-gold-foreground">
                                زندگی
                            </legend>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <FormField
                                    control={form.control}
                                    name="birthYear"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>
                                                سال تولد (میلادی)
                                            </FormLabel>
                                            <FormControl>
                                                <YearInput
                                                    name={field.name}
                                                    ref={field.ref}
                                                    value={field.value}
                                                    onChange={field.onChange}
                                                    onBlur={field.onBlur}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="deathYear"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>
                                                سال وفات (میلادی)
                                            </FormLabel>
                                            <FormControl>
                                                <YearInput
                                                    name={field.name}
                                                    ref={field.ref}
                                                    value={field.value}
                                                    onChange={field.onChange}
                                                    onBlur={field.onBlur}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="birthPlace"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>زادگاه</FormLabel>
                                            <FormControl>
                                                <PlaceCombobox
                                                    value={field.value}
                                                    onValueChange={
                                                        field.onChange
                                                    }
                                                    onBlur={field.onBlur}
                                                />
                                            </FormControl>
                                            <StoredPlaceNotice
                                                stored={poet?.birthPlace}
                                            />
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="deathPlace"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>محل وفات</FormLabel>
                                            <FormControl>
                                                <PlaceCombobox
                                                    value={field.value}
                                                    onValueChange={
                                                        field.onChange
                                                    }
                                                    onBlur={field.onBlur}
                                                />
                                            </FormControl>
                                            <StoredPlaceNotice
                                                stored={poet?.deathPlace}
                                            />
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                            <p className="text-xs leading-5 text-muted-foreground">
                                فهرست شهرها همان فهرست مجاز سرور است. سال‌ها به
                                شکل «سال-۰۱-۰۱» میلادی ذخیره می‌شوند و فقط سال
                                نمایش داده می‌شود.
                            </p>
                        </fieldset>

                        <FormField
                            control={form.control}
                            name="biography"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>زندگی‌نامه</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            {...field}
                                            rows={8}
                                            placeholder="شرح کوتاهی از زندگی و آثار شاعر…"
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </>
                ) : null}

                <FormActions
                    pending={form.formState.isSubmitting}
                    submitLabel={poet ? "ذخیرهٔ تغییرات" : "افزودن شاعر"}
                    cancelHref={quick ? undefined : "/poets"}
                    onCancel={quick ? onCancel : undefined}
                />
            </form>
        </Form>
    );
}
