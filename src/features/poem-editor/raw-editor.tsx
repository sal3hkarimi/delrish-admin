"use client";

import { RotateCcw, TriangleAlert, WandSparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
    DivanView,
    type DivanSection
} from "@/components/entities/poem/divan-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { errorSummary } from "@/lib/api/errors";
import type {
    ParseResult,
    PoemLayout,
    PoemTextSourceRequest
} from "@/lib/api/types";
import { formatFaNumber, toEnDigits, toFaDigits } from "@/lib/persian/digits";
import { POEM_LAYOUT_OPTIONS } from "@/lib/schemas/poem";
import { cn } from "@/lib/utils";
import { RichTextarea } from "./rich-textarea";

export interface RawState {
    text: string;
    layout: PoemLayout;
    linesPerSection: number;
}

export function rawSource(raw: RawState): PoemTextSourceRequest {
    return raw.layout === "paired"
        ? {
              text: raw.text,
              layout: raw.layout,
              linesPerSection: raw.linesPerSection
          }
        : { text: raw.text, layout: raw.layout };
}

const LAYOUT_LABEL = Object.fromEntries(
    POEM_LAYOUT_OPTIONS.map((o) => [o.value, o.label])
) as Record<PoemLayout, string>;

const PLACEHOLDER =
    "مصرع نخست\nمصرع دوم\n\nمصرع نخستِ بیت دوم\nمصرع دومِ بیت دوم\n\n---\n\nنخستین مصرعِ بند تازه…";

interface RawEditorProps {
    value: RawState;
    onChange: (next: RawState) => void;
    showInvisible: boolean;
    parse: {
        data?: ParseResult;
        /** True when data belongs to the current text and options. */
        isCurrent: boolean;
        isFetching: boolean;
        error: unknown;
        onRetry: () => void;
    };
    /** Set by the issues panel; token re-triggers the same section. */
    reveal: { section: number; token: number } | null;
    textareaRef: RefObject<HTMLTextAreaElement | null>;
}

export function RawEditor({
    value,
    onChange,
    showInvisible,
    parse,
    reveal,
    textareaRef
}: RawEditorProps) {
    const previewRef = useRef<HTMLDivElement>(null);
    const [highlighted, setHighlighted] = useState<number | null>(null);
    const option =
        POEM_LAYOUT_OPTIONS.find((o) => o.value === value.layout) ??
        POEM_LAYOUT_OPTIONS[0];
    const data = parse.data;

    const sections = useMemo<DivanSection[]>(
        () =>
            data
                ? data.structure.sections.map((s, i) => ({
                      key: String(i),
                      stanzaIndex: s.stanzaIndex,
                      lines: s.lines
                  }))
                : [],
        [data]
    );

    const issueKinds = useMemo(() => {
        const map = new Map<number, "error" | "warning">();
        data?.warnings.forEach((w) => map.set(w.section, "warning"));
        data?.errors.forEach((e) => map.set(e.section, "error"));
        return map;
    }, [data]);

    const highlightSet = useMemo(
        () => new Set(highlighted ? [highlighted] : []),
        [highlighted]
    );

    useEffect(() => {
        if (!reveal) return;
        setHighlighted(reveal.section);
        const element = previewRef.current?.querySelector<HTMLElement>(
            `[data-section="${reveal.section}"]`
        );
        const reduce = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;
        element?.scrollIntoView({
            block: "center",
            behavior: reduce ? "auto" : "smooth"
        });

        // Best effort: select the first hemistich of that bayt in the textarea.
        const needle =
            data?.structure.sections[reveal.section - 1]?.lines[0]?.trim();
        const textarea = textareaRef.current;
        if (needle && textarea) {
            const index = textarea.value.indexOf(needle);
            if (index >= 0) {
                textarea.focus({ preventScroll: true });
                textarea.setSelectionRange(index, index + needle.length);
            }
        }
        const timer = setTimeout(() => setHighlighted(null), 2500);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [reveal?.token]);

    const canUseNormalized = Boolean(
        data && parse.isCurrent && data.text !== value.text
    );

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-3">
                <div className="space-y-1.5">
                    <Label htmlFor="raw-layout">چیدمان ابیات</Label>
                    <Select
                        value={value.layout}
                        onValueChange={(layout) =>
                            onChange({ ...value, layout: layout as PoemLayout })
                        }
                    >
                        <SelectTrigger id="raw-layout" className="w-40">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {POEM_LAYOUT_OPTIONS.map((o) => (
                                <SelectItem key={o.value} value={o.value}>
                                    {o.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                {value.layout === "paired" ? (
                    <div className="space-y-1.5">
                        <Label htmlFor="raw-lps">مصرع در هر بیت</Label>
                        <Input
                            id="raw-lps"
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={12}
                            className="w-24 tabular-nums"
                            value={value.linesPerSection}
                            onChange={(event) => {
                                const n = Number(
                                    toEnDigits(event.target.value)
                                );
                                onChange({
                                    ...value,
                                    linesPerSection: Number.isFinite(n)
                                        ? Math.min(
                                              Math.max(Math.round(n) || 1, 1),
                                              12
                                          )
                                        : 2
                                });
                            }}
                        />
                    </div>
                ) : null}
                <p className="min-w-56 flex-1 text-xs leading-6 text-muted-foreground">
                    {option.description}
                </p>
                <details className="w-full text-xs text-muted-foreground">
                    <summary className="cursor-pointer select-none font-medium text-foreground/80">
                        راهنمای همهٔ چیدمان‌ها
                    </summary>
                    <dl className="mt-2 grid gap-2 sm:grid-cols-2">
                        {POEM_LAYOUT_OPTIONS.map((o) => (
                            <div
                                key={o.value}
                                className="rounded-lg bg-muted/50 p-2"
                            >
                                <dt className="font-semibold text-foreground">
                                    {o.label}
                                </dt>
                                <dd className="leading-6">{o.description}</dd>
                            </div>
                        ))}
                    </dl>
                </details>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                <div className="space-y-2">
                    <Label htmlFor="raw-text">متن شعر</Label>
                    <RichTextarea
                        id="raw-text"
                        ref={textareaRef}
                        value={value.text}
                        onValueChange={(text) => onChange({ ...value, text })}
                        showInvisible={showInvisible}
                        placeholder={PLACEHOLDER}
                        spellCheck={false}
                        dir="rtl"
                        rows={18}
                        className="poem-text min-h-[26rem] py-3"
                    />
                    <p className="text-xs leading-5 text-muted-foreground">
                        هر خط یک مصرع است. یک خط خالی بیت تازه را آغاز می‌کند و
                        خطی از خط تیره (<code dir="ltr">---</code> یا بلندتر)
                        بند تازه را.
                    </p>
                </div>

                <section
                    aria-label="پیش‌نمایش زنده"
                    className="rounded-2xl border bg-card p-4 shadow-xs"
                >
                    <header className="mb-3 flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold">پیش‌نمایش</h3>
                        {data ? (
                            <Badge
                                variant="gold"
                                title={`layout: ${data.layout}`}
                            >
                                چیدمان به‌کاررفته:{" "}
                                {LAYOUT_LABEL[data.layout] ?? data.layout}
                            </Badge>
                        ) : null}
                        {data ? (
                            <span className="text-xs tabular-nums text-muted-foreground">
                                {[
                                    data.stats.stanzas > 0
                                        ? `${formatFaNumber(data.stats.stanzas)} بند`
                                        : null,
                                    `${formatFaNumber(data.stats.sections)} بیت`,
                                    `${formatFaNumber(data.stats.lines)} مصرع`
                                ]
                                    .filter(Boolean)
                                    .join(" · ")}
                            </span>
                        ) : null}
                        {parse.isFetching ? (
                            <span className="ms-auto flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Spinner className="size-3.5" />
                                در حال تحلیل…
                            </span>
                        ) : null}
                    </header>

                    {canUseNormalized ? (
                        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-gold/40 bg-gold/5 p-2.5 text-xs leading-5">
                            <WandSparkles
                                className="size-4 shrink-0 text-gold-foreground"
                                aria-hidden
                            />
                            <span className="flex-1">
                                سرور متن را یکسان کرده است (مثلاً خط‌های تیرهٔ
                                بلند به --- تبدیل شده‌اند).
                            </span>
                            <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                    data &&
                                    onChange({ ...value, text: data.text })
                                }
                            >
                                استفاده از متن یکسان‌شده
                            </Button>
                        </div>
                    ) : null}

                    <div
                        ref={previewRef}
                        className={cn(
                            "max-h-[36rem] overflow-y-auto pe-1 scrollbar-thin",
                            !parse.isCurrent && data && "opacity-60"
                        )}
                    >
                        {!value.text.trim() ? (
                            <p className="py-10 text-center text-sm text-muted-foreground">
                                متن را بنویسید یا بچسبانید؛ پیش‌نمایش این‌جا
                                ظاهر می‌شود.
                            </p>
                        ) : parse.error && !data ? (
                            <div
                                role="alert"
                                className="flex flex-col items-center gap-2 py-10 text-center text-sm"
                            >
                                <TriangleAlert
                                    className="size-5 text-destructive"
                                    aria-hidden
                                />
                                <p>{errorSummary(parse.error).title}</p>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={parse.onRetry}
                                >
                                    <RotateCcw />
                                    تلاش دوباره
                                </Button>
                            </div>
                        ) : !data ? (
                            <div className="flex justify-center py-10">
                                <Spinner />
                            </div>
                        ) : (
                            <DivanView
                                sections={sections}
                                showNumbers
                                showInvisible={showInvisible}
                                highlightSections={highlightSet}
                                renderBadge={(n) => {
                                    const kind = issueKinds.get(n);
                                    if (!kind) return null;
                                    return (
                                        <TriangleAlert
                                            aria-label={
                                                kind === "error"
                                                    ? `خطا در بیت ${toFaDigits(n)}`
                                                    : `هشدار در بیت ${toFaDigits(n)}`
                                            }
                                            className={cn(
                                                "size-4",
                                                kind === "error"
                                                    ? "text-destructive"
                                                    : "text-warning-foreground"
                                            )}
                                        />
                                    );
                                }}
                            />
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
}
