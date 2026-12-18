import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Breadcrumbs, type Crumb } from "./breadcrumbs";

interface PageHeaderProps {
    title: ReactNode;
    description?: ReactNode;
    /** Crumbs after «داشبورد»; the last one is the current page. */
    breadcrumbs?: Crumb[];
    actions?: ReactNode;
    className?: string;
}

export function PageHeader({
    title,
    description,
    breadcrumbs = [],
    actions,
    className
}: PageHeaderProps) {
    return (
        <div className={cn("mb-6 flex flex-col gap-3", className)}>
            <Breadcrumbs
                items={[{ label: "داشبورد", href: "/" }, ...breadcrumbs]}
            />
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="min-w-0 space-y-1">
                    <h1 className="text-2xl font-bold tracking-tight text-balance">
                        {title}
                    </h1>
                    {description ? (
                        <p className="text-sm leading-6 text-muted-foreground">
                            {description}
                        </p>
                    ) : null}
                </div>
                {actions ? (
                    <div className="no-print flex flex-wrap items-center gap-2">
                        {actions}
                    </div>
                ) : null}
            </div>
        </div>
    );
}
