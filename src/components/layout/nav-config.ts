import {
    Feather,
    FolderTree,
    LayoutDashboard,
    Library,
    ScrollText,
    Shapes,
    Tags,
    type LucideIcon
} from "lucide-react";
import type { CrudResource } from "@/lib/api/endpoints";

export interface ResourceMeta {
    label: string;
    singular: string;
    href: string;
    icon: LucideIcon;
}

export const RESOURCE_META: Record<CrudResource, ResourceMeta> = {
    poem: { label: "اشعار", singular: "شعر", href: "/poems", icon: ScrollText },
    poet: { label: "شاعران", singular: "شاعر", href: "/poets", icon: Feather },
    category: {
        label: "دسته‌بندی‌ها",
        singular: "دسته",
        href: "/categories",
        icon: FolderTree
    },
    type: {
        label: "انواع شعر",
        singular: "نوع شعر",
        href: "/types",
        icon: Shapes
    },
    collection: {
        label: "مجموعه‌ها",
        singular: "مجموعه",
        href: "/collections",
        icon: Library
    },
    tag: { label: "برچسب‌ها", singular: "برچسب", href: "/tags", icon: Tags }
};

export interface NavItem {
    href: string;
    label: string;
    icon: LucideIcon;
    resource?: CrudResource;
}

const ORDER: CrudResource[] = [
    "poem",
    "poet",
    "category",
    "type",
    "collection",
    "tag"
];

export const NAV_ITEMS: NavItem[] = [
    { href: "/", label: "داشبورد", icon: LayoutDashboard },
    ...ORDER.map((resource) => ({
        href: RESOURCE_META[resource].href,
        label: RESOURCE_META[resource].label,
        icon: RESOURCE_META[resource].icon,
        resource
    }))
];

export function isNavActive(pathname: string, href: string): boolean {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
}
