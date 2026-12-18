"use client";

import { FilePlus2, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
    CommandDialog,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator
} from "@/components/ui/command";
import { Kbd } from "@/components/ui/kbd";
import { Spinner } from "@/components/ui/spinner";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import type { CrudResource } from "@/lib/api/endpoints";
import { useResourceList } from "@/lib/api/resources";
import type {
    Category,
    Collection,
    Poem,
    Poet,
    PoemType,
    Tag
} from "@/lib/api/types";
import { formatFaNumber, toFaDigits } from "@/lib/persian/digits";
import { NAV_ITEMS, RESOURCE_META } from "./nav-config";
import { useNavigationGuard } from "./navigation-guard";

interface SearchHit {
    key: string;
    label: string;
    sub: string | null;
    intId: number;
    href: string;
}

function useHits<T extends { id: string; intId: number }>(
    resource: CrudResource,
    query: string,
    enabled: boolean,
    describe: (item: T) => { label: string; sub: string | null }
) {
    const result = useResourceList<T>(
        resource,
        { page: 1, pageSize: 5, query },
        { enabled }
    );
    const hits: SearchHit[] =
        enabled && result.data
            ? result.data.items.map((item) => ({
                  key: `${resource}-${item.id}`,
                  intId: item.intId,
                  href: `${RESOURCE_META[resource].href}/${item.id}/edit`,
                  ...describe(item)
              }))
            : [];
    return {
        resource,
        hits,
        total: enabled ? (result.data?.total ?? 0) : 0,
        loading: enabled && result.isFetching
    };
}

function isTypingTarget(target: EventTarget | null): boolean {
    return (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
            ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
    );
}

const CREATE_LINKS = [
    { href: "/poems/new", label: "شعر تازه" },
    { href: "/poets/new", label: "شاعر تازه" },
    { href: "/categories/new", label: "دستهٔ تازه" },
    { href: "/types/new", label: "نوع شعر تازه" },
    { href: "/collections/new", label: "مجموعهٔ تازه" },
    { href: "/tags/new", label: "برچسب تازه" }
];

export function GlobalSearch() {
    const { navigate } = useNavigationGuard();
    const [open, setOpen] = useState(false);
    const [text, setText] = useState("");
    const query = useDebouncedValue(text.trim(), 300);
    const enabled = open && query.length > 0;

    const poems = useHits<Poem>("poem", query, enabled, (p) => ({
        label: p.title,
        sub:
            [p.poet?.displayName, p.type?.name].filter(Boolean).join(" · ") ||
            null
    }));
    const poets = useHits<Poet>("poet", query, enabled, (p) => ({
        label: p.displayName || `${p.firstName} ${p.lastName}`,
        sub: p.penName ? `تخلص: ${p.penName}` : null
    }));
    const categories = useHits<Category>("category", query, enabled, (c) => ({
        label: c.name,
        sub: c.isActive ? null : "غیرفعال"
    }));
    const types = useHits<PoemType>("type", query, enabled, (t) => ({
        label: t.name,
        sub: null
    }));
    const collections = useHits<Collection>(
        "collection",
        query,
        enabled,
        (c) => ({ label: c.name, sub: null })
    );
    const tags = useHits<Tag>("tag", query, enabled, (t) => ({
        label: t.name,
        sub: null
    }));
    const groups = [poems, poets, categories, types, collections, tags];

    const loading = groups.some((g) => g.loading);
    const totalHits = groups.reduce((sum, g) => sum + g.hits.length, 0);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if ((event.ctrlKey || event.metaKey) && event.code === "KeyK") {
                event.preventDefault();
                setOpen((prev) => !prev);
                return;
            }
            if (event.key === "/" && !isTypingTarget(event.target)) {
                event.preventDefault();
                setOpen(true);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, []);

    const go = (href: string) => {
        setOpen(false);
        setText("");
        navigate(href);
    };

    return (
        <>
            <Button
                variant="outline"
                onClick={() => setOpen(true)}
                className="h-9 w-9 justify-center px-0 text-muted-foreground sm:w-full sm:max-w-sm sm:justify-start sm:px-3"
                aria-label="جست‌وجوی سراسری"
            >
                <Search />
                <span className="hidden flex-1 text-start sm:inline">
                    جست‌وجو در دیوان…
                </span>
                <Kbd className="hidden sm:inline-flex">Ctrl K</Kbd>
            </Button>

            <CommandDialog
                open={open}
                onOpenChange={(next) => {
                    setOpen(next);
                    if (!next) setText("");
                }}
                shouldFilter={false}
                title="جست‌وجوی سراسری"
                description="نام شعر، شاعر، دسته، نوع، مجموعه یا برچسب را بنویسید."
            >
                <CommandInput
                    value={text}
                    onValueChange={setText}
                    placeholder="نام شعر، شاعر، دسته…"
                />
                <CommandList>
                    {query.length === 0 ? (
                        <>
                            <CommandGroup heading="رفتن به">
                                {NAV_ITEMS.map((item) => {
                                    const Icon = item.icon;
                                    return (
                                        <CommandItem
                                            key={item.href}
                                            value={`nav-${item.href}`}
                                            onSelect={() => go(item.href)}
                                        >
                                            <Icon />
                                            {item.label}
                                        </CommandItem>
                                    );
                                })}
                            </CommandGroup>
                            <CommandSeparator />
                            <CommandGroup heading="ایجاد">
                                {CREATE_LINKS.map((link) => (
                                    <CommandItem
                                        key={link.href}
                                        value={`create-${link.href}`}
                                        onSelect={() => go(link.href)}
                                    >
                                        <FilePlus2 />
                                        {link.label}
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </>
                    ) : null}

                    {query.length > 0 && loading && totalHits === 0 ? (
                        <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                            <Spinner />
                            در حال جست‌وجو…
                        </div>
                    ) : null}

                    {query.length > 0 && !loading && totalHits === 0 ? (
                        <div className="py-8 text-center text-sm text-muted-foreground">
                            نتیجه‌ای برای «{query}» پیدا نشد.
                        </div>
                    ) : null}

                    {groups.map((group) =>
                        group.hits.length > 0 ? (
                            <CommandGroup
                                key={group.resource}
                                heading={RESOURCE_META[group.resource].label}
                            >
                                {group.hits.map((hit) => (
                                    <CommandItem
                                        key={hit.key}
                                        value={hit.key}
                                        onSelect={() => go(hit.href)}
                                    >
                                        <div className="min-w-0 flex-1">
                                            <div className="truncate">
                                                {hit.label}
                                            </div>
                                            {hit.sub ? (
                                                <div className="truncate text-xs text-muted-foreground">
                                                    {hit.sub}
                                                </div>
                                            ) : null}
                                        </div>
                                        <span className="text-xs tabular-nums text-muted-foreground">
                                            #{toFaDigits(hit.intId)}
                                        </span>
                                    </CommandItem>
                                ))}
                                {group.total > group.hits.length ? (
                                    <CommandItem
                                        value={`all-${group.resource}`}
                                        onSelect={() =>
                                            go(
                                                `${RESOURCE_META[group.resource].href}?query=${encodeURIComponent(query)}`
                                            )
                                        }
                                        className="text-primary"
                                    >
                                        مشاهدهٔ همهٔ{" "}
                                        {formatFaNumber(group.total)} نتیجه
                                    </CommandItem>
                                ) : null}
                            </CommandGroup>
                        ) : null
                    )}
                </CommandList>
            </CommandDialog>
        </>
    );
}
