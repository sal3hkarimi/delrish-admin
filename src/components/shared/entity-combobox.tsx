"use client";

import { Check, ChevronsUpDown, Plus, X } from "lucide-react";
import {
    useEffect,
    useState,
    type ComponentProps,
    type ReactNode
} from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
    Command,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger
} from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import type { CrudResource } from "@/lib/api/endpoints";
import { errorSummary } from "@/lib/api/errors";
import { useResourceDetail, useResourceList } from "@/lib/api/resources";
import { toFaDigits } from "@/lib/persian/digits";
import { cn } from "@/lib/utils";
import { QuickCreateDialog } from "./quick-create-dialog";

export interface QuickCreateResult<T> {
    /** Null when the backend returned an empty body. */
    id: string | null;
    item?: T | null;
    name: string;
}

export interface QuickCreateRenderContext<T> {
    initialName: string;
    onCreated: (result: QuickCreateResult<T>) => void;
    onCancel: () => void;
}

export interface QuickCreateConfig<T> {
    title: string;
    description?: string;
    render: (ctx: QuickCreateRenderContext<T>) => ReactNode;
}

type TriggerProps = Omit<
    ComponentProps<"button">,
    "value" | "onChange" | "children"
>;

export interface EntityComboboxProps<
    T extends { id: string; intId: number }
> extends TriggerProps {
    resource: CrudResource;
    /** '' means nothing selected. */
    value: string;
    onValueChange: (id: string, item: T | null) => void;
    getLabel: (item: T) => string;
    getDescription?: (item: T) => ReactNode;
    /** Label for the current value when it is known up front (e.g. a poem's nested category). */
    selectedLabel?: string | null;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    /** Shows a "none" option with this label, e.g. «بدون والد». */
    clearLabel?: string;
    excludeIds?: ReadonlySet<string>;
    quickCreate?: QuickCreateConfig<T>;
    pageSize?: number;
}

export function EntityCombobox<T extends { id: string; intId: number }>({
    resource,
    value,
    onValueChange,
    getLabel,
    getDescription,
    selectedLabel,
    placeholder = "انتخاب کنید",
    searchPlaceholder = "جست‌وجو…",
    emptyText = "موردی پیدا نشد.",
    clearLabel,
    excludeIds,
    quickCreate,
    pageSize = 20,
    disabled,
    className,
    ...triggerProps
}: EntityComboboxProps<T>) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const debounced = useDebouncedValue(search.trim(), 300);
    const list = useResourceList<T>(
        resource,
        { page: 1, pageSize, query: debounced },
        { enabled: open }
    );

    const [known, setKnown] = useState<Record<string, T>>({});
    useEffect(() => {
        const items = list.data?.items;
        if (!items || items.length === 0) return;
        setKnown((prev) => {
            const next = { ...prev };
            items.forEach((item) => {
                next[item.id] = item;
            });
            return next;
        });
    }, [list.data]);

    const cached = value ? known[value] : undefined;
    const detail = useResourceDetail<T>(
        resource,
        value && !cached && !selectedLabel ? value : undefined
    );
    const label = !value
        ? null
        : cached
          ? getLabel(cached)
          : selectedLabel
            ? selectedLabel
            : detail.data
              ? getLabel(detail.data)
              : null;

    const items = (list.data?.items ?? []).filter(
        (item) => !excludeIds?.has(item.id)
    );

    const [createOpen, setCreateOpen] = useState(false);
    const [createName, setCreateName] = useState("");

    const select = (item: T | null) => {
        if (item) setKnown((prev) => ({ ...prev, [item.id]: item }));
        onValueChange(item?.id ?? "", item);
        setOpen(false);
        setSearch("");
    };

    const startCreate = () => {
        setCreateName(search.trim());
        setOpen(false);
        setCreateOpen(true);
    };

    const handleCreated = (result: QuickCreateResult<T>) => {
        setCreateOpen(false);
        if (result.id) {
            const item = result.item ?? null;
            if (item) setKnown((prev) => ({ ...prev, [item.id]: item }));
            onValueChange(result.id, item);
            toast.success(`«${result.name}» ساخته و انتخاب شد.`);
        } else {
            toast.info("مورد تازه ساخته شد؛ آن را از فهرست انتخاب کنید.");
            setSearch(result.name);
            setOpen(true);
        }
    };

    let status: ReactNode = null;
    if (list.isPending) {
        status = (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                <Spinner />
                در حال جست‌وجو…
            </div>
        );
    } else if (list.isError) {
        status = (
            <div className="flex flex-col items-center gap-1 px-3 py-5 text-center text-sm text-destructive">
                {errorSummary(list.error).title}
                <Button
                    variant="link"
                    size="sm"
                    onClick={() => void list.refetch()}
                >
                    تلاش دوباره
                </Button>
            </div>
        );
    } else if (items.length === 0) {
        status = (
            <div className="py-6 text-center text-sm text-muted-foreground">
                {emptyText}
            </div>
        );
    }

    return (
        <>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        aria-haspopup="listbox"
                        disabled={disabled}
                        className={cn(
                            "w-full justify-between px-3 font-normal aria-invalid:border-destructive",
                            !label && "text-muted-foreground",
                            className
                        )}
                        {...triggerProps}
                    >
                        <span className="truncate">
                            {label ??
                                (value && detail.isFetching
                                    ? "در حال بارگذاری…"
                                    : placeholder)}
                        </span>
                        <ChevronsUpDown
                            className="size-4 opacity-50"
                            aria-hidden
                        />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-64 p-0">
                    <Command shouldFilter={false}>
                        <CommandInput
                            value={search}
                            onValueChange={setSearch}
                            placeholder={searchPlaceholder}
                        />
                        <CommandList>
                            {clearLabel ? (
                                <CommandGroup>
                                    <CommandItem
                                        value="__none__"
                                        onSelect={() => select(null)}
                                    >
                                        <X
                                            className={cn(
                                                value
                                                    ? "opacity-60"
                                                    : "opacity-0"
                                            )}
                                        />
                                        <span className="flex-1 text-muted-foreground">
                                            {clearLabel}
                                        </span>
                                        {!value ? (
                                            <Check className="text-primary" />
                                        ) : null}
                                    </CommandItem>
                                </CommandGroup>
                            ) : null}
                            {status}
                            {items.length > 0 ? (
                                <CommandGroup>
                                    {items.map((item) => (
                                        <CommandItem
                                            key={item.id}
                                            value={item.id}
                                            onSelect={() => select(item)}
                                        >
                                            <Check
                                                className={cn(
                                                    "text-primary",
                                                    item.id === value
                                                        ? "opacity-100"
                                                        : "opacity-0"
                                                )}
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="truncate">
                                                    {getLabel(item)}
                                                </div>
                                                {getDescription ? (
                                                    <div className="truncate text-xs text-muted-foreground">
                                                        {getDescription(item)}
                                                    </div>
                                                ) : null}
                                            </div>
                                            <span className="text-xs tabular-nums text-muted-foreground">
                                                #{toFaDigits(item.intId)}
                                            </span>
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            ) : null}
                            {list.data &&
                            list.data.total > list.data.items.length ? (
                                <p className="px-3 py-2 text-xs text-muted-foreground">
                                    برای دیدن موارد بیشتر، دقیق‌تر جست‌وجو کنید.
                                </p>
                            ) : null}
                            {quickCreate ? (
                                <>
                                    <CommandSeparator />
                                    <CommandGroup>
                                        <CommandItem
                                            value="__create__"
                                            onSelect={startCreate}
                                            className="text-primary"
                                        >
                                            <Plus />
                                            ایجاد مورد جدید
                                            {search.trim() ? (
                                                <span className="truncate text-muted-foreground">
                                                    «{search.trim()}»
                                                </span>
                                            ) : null}
                                        </CommandItem>
                                    </CommandGroup>
                                </>
                            ) : null}
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>

            {quickCreate ? (
                <QuickCreateDialog
                    open={createOpen}
                    onOpenChange={setCreateOpen}
                    title={quickCreate.title}
                    description={quickCreate.description}
                >
                    {createOpen
                        ? quickCreate.render({
                              initialName: createName,
                              onCreated: handleCreated,
                              onCancel: () => setCreateOpen(false)
                          })
                        : null}
                </QuickCreateDialog>
            ) : null}
        </>
    );
}
