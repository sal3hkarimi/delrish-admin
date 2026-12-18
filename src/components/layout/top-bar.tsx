"use client";

import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlobalSearch } from "./global-search";
import { SaveStatusIndicator } from "./save-status-indicator";
import { ThemeToggle } from "./theme-toggle";

export function TopBar({ onOpenMobileNav }: { onOpenMobileNav: () => void }) {
    return (
        <header className="no-print sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur supports-[backdrop-filter]:bg-background/70 sm:px-6 lg:px-8">
            <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={onOpenMobileNav}
                aria-label="باز کردن منو"
            >
                <Menu />
            </Button>
            <GlobalSearch />
            <div className="ms-auto flex items-center gap-2">
                <SaveStatusIndicator />
                <ThemeToggle />
            </div>
        </header>
    );
}
