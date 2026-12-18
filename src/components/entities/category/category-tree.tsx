"use client";

import {
    ChevronLeft,
    ChevronsDownUp,
    ChevronsUpDown,
    List,
    Pencil,
    Plus,
    Trash2
} from "lucide-react";
import Link from "next/link";
import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type KeyboardEvent
} from "react";
import { PageHeader } from "@/components/layout/page-header";
import { useNavigationGuard } from "@/components/layout/navigation-guard";
import { EmptyState, ErrorState } from "@/components/shared/list-states";
import { SearchInput } from "@/components/shared/search-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SimpleTooltip } from "@/components/ui/tooltip";
import {
    buildCategoryTree,
    categoryPath,
    flattenTree,
    useAllCategories,
    type CategoryNode
} from "@/lib/api/categories";
import type { Category } from "@/lib/api/types";
import { formatFaNumber, toFaDigits } from "@/lib/persian/digits";
import { cn } from "@/lib/utils";
import { CategoryDeleteDialog } from "./category-delete-dialog";

function Highlight({ text, term }: { text: string; term: string }) {
    if (!term) return <>{text}</>;
    const index = text.toLowerCase().indexOf(term);
    if (index < 0) return <>{text}</>;
    return (
        <>
            {text.slice(0, index)}
            <mark className="rounded bg-gold/25 text-inherit">
                {text.slice(index, index + term.length)}
            </mark>
            {text.slice(index + term.length)}
        </>
    );
}

export function CategoryTree() {
    const all = useAllCategories();
    const { navigate } = useNavigationGuard();
    const [search, setSearch] = useState("");
    const [expanded, setExpanded] = useState<Set<string>>(new Set());
    const [initialized, setInitialized] = useState(false);
    const [focusedId, setFocusedId] = useState<string | null>(null);
    const [toDelete, setToDelete] = useState<Category | null>(null);
    const treeRef = useRef<HTMLDivElement>(null);

    const tree = useMemo(() => buildCategoryTree(all.data ?? []), [all.data]);
    const allNodes = useMemo(() => flattenTree(tree), [tree]);

    // Expand root nodes once, after the first load.
    useEffect(() => {
        if (initialized || !all.data) return;
        setExpanded(
            new Set(tree.filter((n) => n.children.length > 0).map((n) => n.id))
        );
        setInitialized(true);
    }, [all.data, tree, initialized]);

    const term = search.trim().toLowerCase();
    const { visibleIds, matchIds } = useMemo(() => {
        if (!term || !all.data)
            return { visibleIds: null, matchIds: new Set<string>() };
        const visible = new Set<string>();
        const matches = new Set<string>();
        for (const c of all.data) {
            if (
                c.name.toLowerCase().includes(term) ||
                c.slug.toLowerCase().includes(term)
            ) {
                matches.add(c.id);
                categoryPath(all.data, c.id).forEach((p) => visible.add(p.id));
            }
        }
        return { visibleIds: visible, matchIds: matches };
    }, [term, all.data]);

    const isOpen = (id: string) => (visibleIds ? true : expanded.has(id));

    const rows = useMemo(() => {
        const out: CategoryNode[] = [];
        const walk = (list: CategoryNode[]) => {
            for (const node of list) {
                if (visibleIds && !visibleIds.has(node.id)) continue;
                out.push(node);
                if (
                    node.children.length > 0 &&
                    (visibleIds || expanded.has(node.id))
                )
                    walk(node.children);
            }
        };
        walk(tree);
        return out;
    }, [tree, expanded, visibleIds]);

    const activeId = rows.some((r) => r.id === focusedId)
        ? focusedId
        : (rows[0]?.id ?? null);

    const toggle = (id: string) =>
        setExpanded((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });

    const expandAll = () =>
        setExpanded(
            new Set(
                allNodes.filter((n) => n.children.length > 0).map((n) => n.id)
            )
        );
    const collapseAll = () => setExpanded(new Set());

    const focusRow = (id: string | undefined) => {
        if (!id) return;
        setFocusedId(id);
        requestAnimationFrame(() =>
            treeRef.current
                ?.querySelector<HTMLElement>(`[data-node-id="${id}"]`)
                ?.focus()
        );
    };

    const onRowKeyDown = (
        event: KeyboardEvent<HTMLDivElement>,
        node: CategoryNode,
        index: number
    ) => {
        if (event.target !== event.currentTarget) return;
        const hasChildren = node.children.length > 0;
        switch (event.key) {
            case "ArrowDown":
                event.preventDefault();
                focusRow(rows[index + 1]?.id);
                break;
            case "ArrowUp":
                event.preventDefault();
                focusRow(rows[index - 1]?.id);
                break;
            case "Home":
                event.preventDefault();
                focusRow(rows[0]?.id);
                break;
            case "End":
                event.preventDefault();
                focusRow(rows[rows.length - 1]?.id);
                break;
            case "ArrowLeft": // RTL: expand, or step into the first child
                event.preventDefault();
                if (hasChildren && !isOpen(node.id)) toggle(node.id);
                else if (hasChildren) focusRow(rows[index + 1]?.id);
                break;
            case "ArrowRight": // RTL: collapse, or step out to the parent
                event.preventDefault();
                if (hasChildren && isOpen(node.id) && !visibleIds)
                    toggle(node.id);
                else if (node.parentId) focusRow(node.parentId);
                break;
            case "Enter":
                event.preventDefault();
                navigate(`/categories/${node.id}/edit`);
                break;
            default:
        }
    };

    let body;
    if (all.isPending) {
        body = (
            <div className="space-y-2 p-4" aria-busy="true">
                <p className="mb-3 text-xs text-muted-foreground">
                    در حال بارگذاری همهٔ دسته‌ها (صفحه‌به‌صفحه)…
                </p>
                {Array.from({ length: 6 }, (_, i) => (
                    <Skeleton
                        key={i}
                        className="h-8"
                        style={{ marginInlineStart: `${(i % 3) * 1.5}rem` }}
                    />
                ))}
            </div>
        );
    } else if (all.isError) {
        body = (
            <ErrorState error={all.error} onRetry={() => void all.refetch()} />
        );
    } else if (allNodes.length === 0) {
        body = (
            <EmptyState
                title="هنوز دسته‌ای نساخته‌اید"
                description="نخستین دستهٔ اصلی را بسازید؛ زیردسته‌ها را بعداً از همین‌جا اضافه کنید."
                action={
                    <Button asChild>
                        <Link href="/categories/new">
                            <Plus />
                            دستهٔ تازه
                        </Link>
                    </Button>
                }
            />
        );
    } else if (rows.length === 0) {
        body = (
            <EmptyState
                title={`دسته‌ای با «${search.trim()}» پیدا نشد`}
                description="عبارت دیگری را امتحان کنید."
            />
        );
    } else {
        body = (
            <div
                ref={treeRef}
                role="tree"
                aria-label="درخت دسته‌بندی‌ها"
                className="p-2 sm:p-3"
            >
                {rows.map((node, index) => {
                    const hasChildren = node.children.length > 0;
                    const open = isOpen(node.id);
                    return (
                        <div
                            key={node.id}
                            role="treeitem"
                            aria-level={node.depth + 1}
                            aria-expanded={hasChildren ? open : undefined}
                            aria-selected={false}
                            tabIndex={node.id === activeId ? 0 : -1}
                            data-node-id={node.id}
                            onFocus={(event) => {
                                if (event.target === event.currentTarget)
                                    setFocusedId(node.id);
                            }}
                            onKeyDown={(event) =>
                                onRowKeyDown(event, node, index)
                            }
                            className="group relative flex items-center gap-2 rounded-lg py-1.5 pe-2 outline-none transition-colors duration-150 hover:bg-muted/60 focus-visible:ring-[3px] focus-visible:ring-ring/40"
                            style={{
                                paddingInlineStart: `${node.depth * 1.5 + 0.5}rem`
                            }}
                        >
                            {node.depth > 0 ? (
                                <span
                                    aria-hidden
                                    className="absolute inset-y-0 border-s border-dashed border-border"
                                    style={{
                                        insetInlineStart: `${node.depth * 1.5 - 0.45}rem`
                                    }}
                                />
                            ) : null}
                            {hasChildren ? (
                                <button
                                    type="button"
                                    tabIndex={-1}
                                    onClick={() => toggle(node.id)}
                                    aria-label={
                                        open
                                            ? `بستن «${node.name}»`
                                            : `باز کردن «${node.name}»`
                                    }
                                    className="grid size-6 shrink-0 place-items-center rounded text-muted-foreground hover:bg-accent"
                                >
                                    <ChevronLeft
                                        className={cn(
                                            "size-4 transition-transform duration-150",
                                            open && "-rotate-90"
                                        )}
                                    />
                                </button>
                            ) : (
                                <span
                                    aria-hidden
                                    className="grid size-6 shrink-0 place-items-center"
                                >
                                    <span className="size-1.5 rounded-full bg-gold/70" />
                                </span>
                            )}
                            <Link
                                href={`/categories/${node.id}/edit`}
                                tabIndex={-1}
                                className={cn(
                                    "truncate text-sm font-medium hover:text-primary",
                                    matchIds.has(node.id) && "text-primary"
                                )}
                            >
                                <Highlight text={node.name} term={term} />
                            </Link>
                            {!node.isActive ? (
                                <Badge variant="secondary">غیرفعال</Badge>
                            ) : null}
                            {hasChildren ? (
                                <span className="text-xs tabular-nums text-muted-foreground">
                                    {toFaDigits(node.children.length)} زیردسته
                                </span>
                            ) : null}
                            <bdi className="hidden truncate text-xs text-muted-foreground/70 md:inline">
                                {node.slug}
                            </bdi>
                            <div className="ms-auto flex items-center gap-0.5 opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 max-sm:opacity-100">
                                <SimpleTooltip label="افزودن زیردسته">
                                    <Button
                                        asChild
                                        variant="ghost"
                                        size="icon-sm"
                                    >
                                        <Link
                                            href={`/categories/new?parent=${node.id}`}
                                            aria-label={`افزودن زیردسته به «${node.name}»`}
                                        >
                                            <Plus />
                                        </Link>
                                    </Button>
                                </SimpleTooltip>
                                <SimpleTooltip label="ویرایش">
                                    <Button
                                        asChild
                                        variant="ghost"
                                        size="icon-sm"
                                    >
                                        <Link
                                            href={`/categories/${node.id}/edit`}
                                            aria-label={`ویرایش «${node.name}»`}
                                        >
                                            <Pencil />
                                        </Link>
                                    </Button>
                                </SimpleTooltip>
                                <SimpleTooltip label="حذف">
                                    <Button
                                        variant="ghost"
                                        size="icon-sm"
                                        className="text-destructive hover:text-destructive"
                                        onClick={() => setToDelete(node)}
                                        aria-label={`حذف «${node.name}»`}
                                    >
                                        <Trash2 />
                                    </Button>
                                </SimpleTooltip>
                            </div>
                        </div>
                    );
                })}
            </div>
        );
    }

    return (
        <>
            <PageHeader
                title="درخت دسته‌بندی‌ها"
                description="همهٔ دسته‌ها با ساختار والد و فرزندی. با کلیدهای جهت‌نما در درخت حرکت کنید؛ Enter دسته را برای ویرایش باز می‌کند."
                breadcrumbs={[
                    { label: "دسته‌بندی‌ها", href: "/categories" },
                    { label: "نمای درختی" }
                ]}
                actions={
                    <>
                        <Button asChild variant="outline">
                            <Link href="/categories">
                                <List />
                                نمای جدولی
                            </Link>
                        </Button>
                        <Button asChild>
                            <Link href="/categories/new">
                                <Plus />
                                دستهٔ تازه
                            </Link>
                        </Button>
                    </>
                }
            />
            <Card className="overflow-hidden">
                <div className="flex flex-wrap items-center gap-3 border-b p-3 sm:p-4">
                    <SearchInput
                        className="w-full sm:max-w-xs"
                        value={search}
                        onChange={setSearch}
                        placeholder="جست‌وجو در درخت…"
                    />
                    <div className="ms-auto flex items-center gap-2">
                        {all.data ? (
                            <span className="text-xs tabular-nums text-muted-foreground">
                                {formatFaNumber(all.data.length)} دسته
                            </span>
                        ) : null}
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={expandAll}
                            disabled={Boolean(visibleIds)}
                        >
                            <ChevronsUpDown />
                            باز کردن همه
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={collapseAll}
                            disabled={Boolean(visibleIds)}
                        >
                            <ChevronsDownUp />
                            بستن همه
                        </Button>
                    </div>
                </div>
                {body}
            </Card>
            <CategoryDeleteDialog
                category={toDelete}
                onClose={() => setToDelete(null)}
            />
        </>
    );
}
