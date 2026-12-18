"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";
import { cn } from "@/lib/utils";

export interface Crumb {
    label: string;
    href?: string;
}

export function Breadcrumbs({
    items,
    className
}: {
    items: Crumb[];
    className?: string;
}) {
    return (
        <nav aria-label="مسیر صفحه" className={cn("no-print", className)}>
            <ol className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
                {items.map((item, index) => {
                    const last = index === items.length - 1;
                    return (
                        <Fragment key={`${index}-${item.label}`}>
                            <li className="max-w-[16rem] truncate">
                                {item.href && !last ? (
                                    <Link
                                        href={item.href}
                                        className="rounded transition-colors hover:text-foreground"
                                    >
                                        {item.label}
                                    </Link>
                                ) : (
                                    <span
                                        aria-current={last ? "page" : undefined}
                                        className={cn(
                                            last &&
                                                "font-medium text-foreground"
                                        )}
                                    >
                                        {item.label}
                                    </span>
                                )}
                            </li>
                            {!last ? (
                                <li aria-hidden className="text-border">
                                    <ChevronLeft className="size-3.5" />
                                </li>
                            ) : null}
                        </Fragment>
                    );
                })}
            </ol>
        </nav>
    );
}
