"use client";

import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { SimpleTooltip } from "@/components/ui/tooltip";

const OPTIONS = [
    { value: "light", label: "روشن", icon: Sun },
    { value: "dark", label: "تیره", icon: Moon },
    { value: "system", label: "هماهنگ با سیستم", icon: Monitor }
] as const;

export function ThemeToggle() {
    const { theme, setTheme, resolvedTheme } = useTheme();
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        setMounted(true);
    }, []);

    const Icon = mounted && resolvedTheme === "dark" ? Moon : Sun;

    return (
        <DropdownMenu>
            <SimpleTooltip label="پوسته">
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label="تغییر پوسته"
                    >
                        <Icon />
                    </Button>
                </DropdownMenuTrigger>
            </SimpleTooltip>
            <DropdownMenuContent align="end">
                {OPTIONS.map((option) => {
                    const OptionIcon = option.icon;
                    return (
                        <DropdownMenuItem
                            key={option.value}
                            onSelect={() => setTheme(option.value)}
                        >
                            <OptionIcon />
                            <span className="flex-1">{option.label}</span>
                            {mounted && theme === option.value ? (
                                <Check className="text-primary" />
                            ) : null}
                        </DropdownMenuItem>
                    );
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
