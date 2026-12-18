"use client";

import { Eye, Replace, ReplaceAll } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatFaNumber, toFaDigits } from "@/lib/persian/digits";

interface SearchOptions {
    ignoreDiacritics: boolean;
    wholeWord: boolean;
    regex: boolean;
}

const MARKS = "\\u064B-\\u065F\\u0670";
const MAX_LISTED = 300;

function escapeRegExp(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function buildSearchRegex(
    query: string,
    options: SearchOptions
): { regex: RegExp | null; error: string | null } {
    if (!query) return { regex: null, error: null };
    let source: string;
    if (options.regex) {
        source = query;
    } else {
        const base = options.ignoreDiacritics
            ? query.replace(/[\u064B-\u065F\u0670]/g, "")
            : query;
        if (!base) return { regex: null, error: null };
        source = options.ignoreDiacritics
            ? [...base].map((ch) => `${escapeRegExp(ch)}[${MARKS}]*`).join("")
            : escapeRegExp(base);
    }
    if (options.wholeWord)
        source = `(?<![\\p{L}\\p{M}\\u200C])(?:${source})(?![\\p{L}\\p{M}\\u200C])`;
    try {
        return { regex: new RegExp(source, "gu"), error: null };
    } catch {
        return { regex: null, error: "عبارت باقاعده معتبر نیست." };
    }
}

interface Match {
    segment: number;
    start: number;
    end: number;
    text: string;
}

function findMatches(
    segments: string[],
    regex: RegExp
): { matches: Match[]; total: number } {
    const matches: Match[] = [];
    let total = 0;
    segments.forEach((segment, index) => {
        regex.lastIndex = 0;
        let m: RegExpExecArray | null;
        while ((m = regex.exec(segment)) !== null) {
            if (m[0].length === 0) {
                regex.lastIndex += 1;
                continue;
            }
            total += 1;
            if (matches.length < MAX_LISTED)
                matches.push({
                    segment: index,
                    start: m.index,
                    end: m.index + m[0].length,
                    text: m[0]
                });
        }
    });
    return { matches, total };
}

interface FindReplaceDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Hemistichs (structured mode) or lines of the raw text. */
    segments: string[];
    describeSegment: (index: number) => string;
    onApply: (next: string[], replaced: number) => void;
    onReveal?: (index: number, start: number, end: number) => void;
}

export function FindReplaceDialog({
    open,
    onOpenChange,
    segments,
    describeSegment,
    onApply,
    onReveal
}: FindReplaceDialogProps) {
    const [query, setQuery] = useState("");
    const [replacement, setReplacement] = useState("");
    const [options, setOptions] = useState<SearchOptions>({
        ignoreDiacritics: true,
        wholeWord: false,
        regex: false
    });

    const { regex, error } = useMemo(
        () => buildSearchRegex(query, options),
        [query, options]
    );
    const { matches, total } = useMemo(
        () =>
            regex ? findMatches(segments, regex) : { matches: [], total: 0 },
        [regex, segments]
    );

    const replaceAll = () => {
        if (!regex || total === 0) return;
        const next = segments.map((segment) => {
            regex.lastIndex = 0;
            return options.regex
                ? segment.replace(regex, replacement)
                : segment.replace(regex, () => replacement);
        });
        onApply(next, total);
    };

    const replaceOne = (match: Match) => {
        if (!regex) return;
        let text = replacement;
        if (options.regex) {
            const single = new RegExp(
                regex.source,
                regex.flags.replace("g", "")
            );
            text = match.text.replace(single, replacement);
        }
        const next = [...segments];
        const segment = next[match.segment];
        next[match.segment] =
            segment.slice(0, match.start) + text + segment.slice(match.end);
        onApply(next, 1);
    };

    const toggle = (key: keyof SearchOptions) =>
        setOptions((prev) => ({ ...prev, [key]: !prev[key] }));

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>جست‌وجو و جایگزینی</DialogTitle>
                    <DialogDescription>
                        در همهٔ مصرع‌های شعر جست‌وجو کنید و یک‌به‌یک یا یک‌جا
                        جایگزین کنید.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                        <Label htmlFor="fr-query">جست‌وجو</Label>
                        <Input
                            id="fr-query"
                            dir="auto"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            autoFocus
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="fr-replace">جایگزینی با</Label>
                        <Input
                            id="fr-replace"
                            dir="auto"
                            value={replacement}
                            onChange={(e) => setReplacement(e.target.value)}
                        />
                    </div>
                </div>

                <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                    <label className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            className="size-4 accent-primary"
                            checked={options.ignoreDiacritics && !options.regex}
                            disabled={options.regex}
                            onChange={() => toggle("ignoreDiacritics")}
                        />
                        نادیده گرفتن اعراب
                    </label>
                    <label className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            className="size-4 accent-primary"
                            checked={options.wholeWord}
                            onChange={() => toggle("wholeWord")}
                        />
                        فقط واژهٔ کامل
                    </label>
                    <label className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            className="size-4 accent-primary"
                            checked={options.regex}
                            onChange={() => toggle("regex")}
                        />
                        عبارت باقاعده (RegExp)
                    </label>
                </div>

                <div aria-live="polite" className="text-sm">
                    {error ? (
                        <p className="text-destructive">{error}</p>
                    ) : query ? (
                        <p className="text-muted-foreground">
                            {total === 0
                                ? "موردی پیدا نشد."
                                : `${formatFaNumber(total)} مورد پیدا شد.`}
                            {total > MAX_LISTED
                                ? ` فقط ${toFaDigits(MAX_LISTED)} مورد نخست فهرست شده است.`
                                : ""}
                        </p>
                    ) : null}
                </div>

                {matches.length > 0 ? (
                    <ul className="max-h-72 divide-y overflow-y-auto rounded-lg border scrollbar-thin">
                        {matches.map((match, i) => {
                            const segment = segments[match.segment];
                            const before = segment.slice(
                                Math.max(0, match.start - 24),
                                match.start
                            );
                            const after = segment.slice(
                                match.end,
                                match.end + 24
                            );
                            return (
                                <li
                                    key={`${match.segment}-${match.start}-${i}`}
                                    className="flex items-center gap-3 px-3 py-2"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs text-muted-foreground">
                                            {describeSegment(match.segment)}
                                        </p>
                                        <p className="truncate text-sm">
                                            {match.start > 24 ? "…" : ""}
                                            {before}
                                            <mark className="rounded bg-gold/30 text-inherit">
                                                {match.text}
                                            </mark>
                                            {after}
                                            {match.end + 24 < segment.length
                                                ? "…"
                                                : ""}
                                        </p>
                                    </div>
                                    {onReveal ? (
                                        <Button
                                            variant="ghost"
                                            size="icon-sm"
                                            onClick={() =>
                                                onReveal(
                                                    match.segment,
                                                    match.start,
                                                    match.end
                                                )
                                            }
                                            aria-label={`نمایش ${describeSegment(match.segment)}`}
                                        >
                                            <Eye />
                                        </Button>
                                    ) : null}
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => replaceOne(match)}
                                    >
                                        <Replace />
                                        جایگزینی
                                    </Button>
                                </li>
                            );
                        })}
                    </ul>
                ) : null}

                <DialogFooter>
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        بستن
                    </Button>
                    <Button
                        onClick={replaceAll}
                        disabled={!regex || total === 0}
                    >
                        <ReplaceAll />
                        جایگزینی همه
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
