"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ManuscriptIllustration, OrnamentDivider } from "./ornament";

interface NotFoundViewProps {
    title?: string;
    description?: string;
    backHref?: string;
    backLabel?: string;
}

export function NotFoundView({
    title = "صفحه‌ای که دنبالش بودید پیدا نشد",
    description = "ممکن است این مورد حذف شده باشد یا نشانی آن اشتباه باشد.",
    backHref = "/",
    backLabel = "بازگشت به داشبورد"
}: NotFoundViewProps) {
    return (
        <div className="mx-auto flex max-w-md flex-col items-center gap-5 py-16 text-center">
            <ManuscriptIllustration className="h-32" />
            <p className="text-5xl font-black tracking-tight text-gold/80 tabular-nums">
                ۴۰۴
            </p>
            <OrnamentDivider className="w-48" />
            <div className="space-y-2">
                <h1 className="text-xl font-bold">{title}</h1>
                <p className="text-sm leading-6 text-muted-foreground">
                    {description}
                </p>
            </div>
            <Button asChild variant="outline">
                <Link href={backHref}>
                    {backLabel}
                    <ArrowLeft />
                </Link>
            </Button>
        </div>
    );
}
