import { useQuery } from "@tanstack/react-query";
import { apiList } from "./client";
import { resourceEndpoints } from "./endpoints";
import { qk } from "./query-keys";
import type { Category } from "./types";

const PAGE_SIZE = 100;
const MAX_PAGES = 500;
const collator = new Intl.Collator("fa");

/** Loads every category by walking pages of 100 until totalPage. */
export async function fetchAllCategories(
    signal?: AbortSignal
): Promise<Category[]> {
    const byId = new Map<string, Category>();
    let page = 1;
    let totalPages = 1;
    do {
        const result = await apiList<Category>(
            resourceEndpoints.category.list,
            { page, pageSize: PAGE_SIZE },
            signal
        );
        result.items.forEach((item) => byId.set(item.id, item));
        totalPages = result.totalPages;
        if (result.items.length === 0) break;
        page += 1;
    } while (page <= totalPages && page <= MAX_PAGES);
    return [...byId.values()];
}

export function useAllCategories() {
    return useQuery({
        queryKey: qk.categoryAll(),
        queryFn: ({ signal }) => fetchAllCategories(signal),
        staleTime: 60_000
    });
}

export interface CategoryNode extends Category {
    children: CategoryNode[];
    depth: number;
}

/** Builds a forest from parentId. Orphans and cycle members become roots. */
export function buildCategoryTree(categories: Category[]): CategoryNode[] {
    const nodes = new Map<string, CategoryNode>();
    categories.forEach((c) =>
        nodes.set(c.id, { ...c, children: [], depth: 0 })
    );

    const roots: CategoryNode[] = [];
    for (const node of nodes.values()) {
        const parent = node.parentId ? nodes.get(node.parentId) : undefined;
        if (parent && !isAncestor(nodes, node.id, parent.id))
            parent.children.push(node);
        else roots.push(node);
    }

    const sortAndDepth = (list: CategoryNode[], depth: number) => {
        list.sort((a, b) => collator.compare(a.name, b.name));
        list.forEach((n) => {
            n.depth = depth;
            sortAndDepth(n.children, depth + 1);
        });
    };
    sortAndDepth(roots, 0);
    return roots;
}

/** True when `candidateId` is `nodeId` itself or one of the ancestors of `startId`. */
function isAncestor(
    nodes: Map<string, CategoryNode>,
    nodeId: string,
    startId: string
): boolean {
    const seen = new Set<string>();
    let current: string | null = startId;
    while (current && !seen.has(current)) {
        if (current === nodeId) return true;
        seen.add(current);
        current = nodes.get(current)?.parentId ?? null;
    }
    return false;
}

/** The category itself plus all of its descendants (used to filter the parent selector). */
export function collectDescendantIds(
    categories: Category[],
    rootId: string
): Set<string> {
    const children = new Map<string, string[]>();
    categories.forEach((c) => {
        if (!c.parentId) return;
        const list = children.get(c.parentId) ?? [];
        list.push(c.id);
        children.set(c.parentId, list);
    });

    const result = new Set<string>([rootId]);
    const stack = [rootId];
    while (stack.length > 0) {
        const current = stack.pop() as string;
        for (const child of children.get(current) ?? []) {
            if (!result.has(child)) {
                result.add(child);
                stack.push(child);
            }
        }
    }
    return result;
}

/** Ancestors from root to the given category (inclusive). */
export function categoryPath(categories: Category[], id: string): Category[] {
    const byId = new Map(categories.map((c) => [c.id, c]));
    const path: Category[] = [];
    const seen = new Set<string>();
    let current = byId.get(id);
    while (current && !seen.has(current.id)) {
        path.unshift(current);
        seen.add(current.id);
        current = current.parentId ? byId.get(current.parentId) : undefined;
    }
    return path;
}

export function flattenTree(nodes: CategoryNode[]): CategoryNode[] {
    const out: CategoryNode[] = [];
    const walk = (list: CategoryNode[]) =>
        list.forEach((n) => {
            out.push(n);
            walk(n.children);
        });
    walk(nodes);
    return out;
}
