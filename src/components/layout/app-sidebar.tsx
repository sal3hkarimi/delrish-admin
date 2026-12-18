"use client";

import { PanelRightClose, PanelRightOpen, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment } from "react";
import { ShamsehIcon } from "@/components/shared/ornament";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { isNavActive, NAV_ITEMS } from "./nav-config";

interface AppSidebarProps {
    collapsed: boolean;
    onToggleCollapse?: () => void;
    onNavigate?: () => void;
}

export function AppSidebar({
    collapsed,
    onToggleCollapse,
    onNavigate
}: AppSidebarProps) {
    const pathname = usePathname();

    return (
        <div className="flex h-full flex-col">
            <div
                className={cn(
                    "flex h-16 items-center border-b border-sidebar-border px-4",
                    collapsed && "justify-center px-2"
                )}
            >
                <Link
                    href="/"
                    onClick={onNavigate}
                    className="flex items-center gap-2.5 rounded-lg"
                >
                    <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground shadow-soft">
                        <ShamsehIcon className="size-5" />
                    </span>
                    {collapsed ? (
                        <span className="sr-only">دیوان شعر</span>
                    ) : (
                        <span className="leading-tight">
                            <span className="block text-sm font-bold">
                                دیوان شعر
                            </span>
                            <span className="block text-[0.7rem] text-muted-foreground">
                                پنل مدیریت
                            </span>
                        </span>
                    )}
                </Link>
            </div>

            <ScrollArea className="flex-1">
                <nav
                    aria-label="ناوبری اصلی"
                    className="flex flex-col gap-1 p-3"
                >
                    {NAV_ITEMS.map((item) => {
                        const active = isNavActive(pathname, item.href);
                        const Icon = item.icon;
                        const link = (
                            <Link
                                href={item.href}
                                onClick={onNavigate}
                                aria-current={active ? "page" : undefined}
                                className={cn(
                                    "relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-sidebar-foreground/80 transition-colors duration-150 hover:bg-accent hover:text-accent-foreground",
                                    active &&
                                        "bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary",
                                    collapsed && "justify-center px-0"
                                )}
                            >
                                {active ? (
                                    <span
                                        aria-hidden
                                        className="absolute inset-y-2 start-0 w-1 rounded-full bg-gold"
                                    />
                                ) : null}
                                <Icon
                                    className="size-[1.15rem] shrink-0"
                                    aria-hidden
                                />
                                {collapsed ? (
                                    <span className="sr-only">
                                        {item.label}
                                    </span>
                                ) : (
                                    <span className="truncate">
                                        {item.label}
                                    </span>
                                )}
                            </Link>
                        );
                        return collapsed ? (
                            <SimpleTooltip
                                key={item.href}
                                label={item.label}
                                side="left"
                            >
                                {link}
                            </SimpleTooltip>
                        ) : (
                            <Fragment key={item.href}>{link}</Fragment>
                        );
                    })}
                </nav>
            </ScrollArea>

            <div
                className={cn(
                    "flex flex-col gap-2 border-t border-sidebar-border p-3",
                    collapsed && "items-center"
                )}
            >
                {collapsed ? (
                    <SimpleTooltip label="شعر تازه" side="left">
                        <Button asChild size="icon">
                            <Link href="/poems/new" aria-label="شعر تازه">
                                <Plus />
                            </Link>
                        </Button>
                    </SimpleTooltip>
                ) : (
                    <Button asChild className="w-full">
                        <Link href="/poems/new" onClick={onNavigate}>
                            <Plus />
                            شعر تازه
                        </Link>
                    </Button>
                )}
                {onToggleCollapse ? (
                    <SimpleTooltip
                        label={
                            collapsed
                                ? "باز کردن نوار کناری"
                                : "جمع کردن نوار کناری"
                        }
                        side="left"
                    >
                        <Button
                            variant="ghost"
                            size={collapsed ? "icon" : "sm"}
                            onClick={onToggleCollapse}
                            aria-label={
                                collapsed
                                    ? "باز کردن نوار کناری"
                                    : "جمع کردن نوار کناری"
                            }
                            aria-expanded={!collapsed}
                            className={cn(
                                !collapsed &&
                                    "justify-start text-muted-foreground"
                            )}
                        >
                            {collapsed ? (
                                <PanelRightOpen />
                            ) : (
                                <PanelRightClose />
                            )}
                            {collapsed ? null : "جمع کردن"}
                        </Button>
                    </SimpleTooltip>
                ) : null}
            </div>
        </div>
    );
}
