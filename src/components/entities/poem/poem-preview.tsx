"use client";

import { Hash, Pencil, Printer } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { OrnamentDivider, ShamsehIcon } from "@/components/shared/ornament";
import { FormPageError } from "@/components/shared/page-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePoemFull } from "@/lib/api/poems";
import { formatJalaliDate } from "@/lib/date/jalali";
import { formatFaNumber } from "@/lib/persian/digits";
import {
    DivanView,
    poemFullToSections,
    stanzaDescriptionMap
} from "./divan-view";
import { PoemStatusBadge } from "./poem-status-badge";

export function PoemPreview({ id }: { id: string }) {
    const poem = usePoemFull(id);
    const [showNumbers, setShowNumbers] = useState(false);

    const sections = useMemo(
        () => (poem.data ? poemFullToSections(poem.data) : []),
        [poem.data]
    );
    const stats = useMemo(() => {
        const stanzaSet = new Set(
            sections
                .map((s) => s.stanzaIndex)
                .filter((i): i is number => i !== null)
        );
        return {
            stanzas: stanzaSet.size,
            bayts: sections.length,
            lines: sections.reduce((sum, s) => sum + s.lines.length, 0)
        };
    }, [sections]);

    if (poem.isPending) {
        return (
            <div className="mx-auto max-w-3xl space-y-6 py-6" aria-busy="true">
                <Skeleton className="mx-auto h-9 w-64" />
                <Skeleton className="mx-auto h-5 w-40" />
                {Array.from({ length: 6 }, (_, i) => (
                    <div key={i} className="grid grid-cols-2 gap-12">
                        <Skeleton className="h-6" />
                        <Skeleton className="h-6" />
                    </div>
                ))}
            </div>
        );
    }

    if (poem.isError) {
        return (
            <FormPageError
                error={poem.error}
                onRetry={() => void poem.refetch()}
                notFoundTitle="این شعر پیدا نشد"
                backHref="/poems"
                backLabel="بازگشت به اشعار"
            />
        );
    }

    const data = poem.data;

    return (
        <>
            <PageHeader
                className="no-print"
                title="پیش‌نمایش شعر"
                breadcrumbs={[
                    { label: "اشعار", href: "/poems" },
                    { label: data.title }
                ]}
                actions={
                    <>
                        <Button
                            variant="outline"
                            aria-pressed={showNumbers}
                            onClick={() => setShowNumbers((v) => !v)}
                        >
                            <Hash />
                            {showNumbers
                                ? "پنهان کردن شمارهٔ ابیات"
                                : "نمایش شمارهٔ ابیات"}
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => window.print()}
                        >
                            <Printer />
                            چاپ
                        </Button>
                        <Button asChild>
                            <Link href={`/poems/${data.id}/edit`}>
                                <Pencil />
                                ویرایش
                            </Link>
                        </Button>
                    </>
                }
            />

            <article className="mx-auto max-w-3xl rounded-2xl border bg-card px-5 py-10 shadow-soft sm:px-12 print:max-w-none print:border-0 print:px-0 print:py-0 print:shadow-none">
                <header className="mb-8 space-y-3 text-center">
                    <ShamsehIcon className="mx-auto size-6 text-gold" />
                    <h1 className="text-3xl font-bold leading-tight text-balance">
                        {data.title}
                    </h1>
                    {data.poet ? (
                        <p className="text-lg">
                            {data.poet.displayName}
                            {data.poet.penName ? (
                                <span className="text-gold-foreground">
                                    {" "}
                                    (تخلص: {data.poet.penName})
                                </span>
                            ) : null}
                        </p>
                    ) : null}
                    <div className="flex flex-wrap items-center justify-center gap-2">
                        {data.type ? (
                            <Badge variant="outline">{data.type.name}</Badge>
                        ) : null}
                        {data.category ? (
                            <Badge variant="secondary">
                                {data.category.name}
                            </Badge>
                        ) : null}
                        <span className="no-print">
                            <PoemStatusBadge publishedAt={data.publishedAt} />
                        </span>
                        {data.publishedAt ? (
                            <Badge variant="outline">
                                {formatJalaliDate(data.publishedAt, "long")}
                            </Badge>
                        ) : null}
                    </div>
                    {data.description ? (
                        <p className="mx-auto max-w-xl text-sm leading-7 text-muted-foreground">
                            {data.description}
                        </p>
                    ) : null}
                </header>

                <OrnamentDivider className="mx-auto mb-8 max-w-xs" />

                <DivanView
                    sections={sections}
                    stanzaDescriptions={stanzaDescriptionMap(data)}
                    showNumbers={showNumbers}
                />

                <OrnamentDivider className="mx-auto mt-10 max-w-xs" />
                <footer className="mt-4 text-center text-xs text-muted-foreground">
                    {[
                        stats.stanzas > 0
                            ? `${formatFaNumber(stats.stanzas)} بند`
                            : null,
                        `${formatFaNumber(stats.bayts)} بیت`,
                        `${formatFaNumber(stats.lines)} مصرع`
                    ]
                        .filter(Boolean)
                        .join(" · ")}
                </footer>
            </article>
        </>
    );
}
