"use client";

import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

interface SearchInputProps {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    isPending?: boolean;
    className?: string;
    autoFocus?: boolean;
}

export function SearchInput({
    value,
    onChange,
    placeholder = "جست‌وجو…",
    isPending,
    className,
    autoFocus
}: SearchInputProps) {
    return (
        <div className={cn("relative", className)}>
            <Search
                aria-hidden
                className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
                type="search"
                value={value}
                autoFocus={autoFocus}
                onChange={(event) => onChange(event.target.value)}
                onKeyDown={(event) => {
                    if (event.key === "Escape" && value) {
                        event.preventDefault();
                        onChange("");
                    }
                }}
                placeholder={placeholder}
                aria-label={placeholder}
                className="ps-9 pe-9 [&::-webkit-search-cancel-button]:hidden"
            />
            <span className="absolute end-2 top-1/2 flex -translate-y-1/2 items-center">
                {isPending ? (
                    <Spinner
                        className="size-4 text-muted-foreground"
                        label="در حال جست‌وجو"
                    />
                ) : value ? (
                    <button
                        type="button"
                        onClick={() => onChange("")}
                        aria-label="پاک کردن جست‌وجو"
                        className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                        <X className="size-3.5" />
                    </button>
                ) : null}
            </span>
        </div>
    );
}
