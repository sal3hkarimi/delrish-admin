"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetTitle
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { AppSidebar } from "./app-sidebar";
import { NavigationGuardProvider } from "./navigation-guard";
import { TopBar } from "./top-bar";

const COLLAPSE_KEY = "pd:sidebar-collapsed";

export function AppShell({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        try {
            setCollapsed(window.localStorage.getItem(COLLAPSE_KEY) === "1");
        } catch {
            /* storage unavailable */
        }
    }, []);

    useEffect(() => {
        setMobileOpen(false);
    }, [pathname]);

    const toggleCollapsed = useCallback(() => {
        setCollapsed((prev) => {
            const next = !prev;
            try {
                window.localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
            } catch {
                /* storage unavailable */
            }
            return next;
        });
    }, []);

    return (
        <NavigationGuardProvider>
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
            >
                پرش به محتوای اصلی
            </a>
            <div className="flex min-h-dvh">
                <aside
                    className={cn(
                        "no-print sticky top-0 hidden h-dvh shrink-0 border-e border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-150 ease-out md:block",
                        collapsed ? "w-[4.5rem]" : "w-64"
                    )}
                >
                    <AppSidebar
                        collapsed={collapsed}
                        onToggleCollapse={toggleCollapsed}
                    />
                </aside>

                <div className="flex min-w-0 flex-1 flex-col">
                    <TopBar onOpenMobileNav={() => setMobileOpen(true)} />
                    <main
                        id="main-content"
                        tabIndex={-1}
                        className="flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8"
                    >
                        {children}
                    </main>
                </div>
            </div>

            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                <SheetContent side="right" className="w-72 p-0">
                    <SheetTitle className="sr-only">ناوبری</SheetTitle>
                    <SheetDescription className="sr-only">
                        فهرست بخش‌های پنل مدیریت
                    </SheetDescription>
                    <AppSidebar
                        collapsed={false}
                        onNavigate={() => setMobileOpen(false)}
                    />
                </SheetContent>
            </Sheet>
        </NavigationGuardProvider>
    );
}
