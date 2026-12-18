import type { ReactNode } from "react";
import { InvisibleText } from "@/components/shared/invisible-text";
import type { PoemFull } from "@/lib/api/types";
import { toFaDigits } from "@/lib/persian/digits";
import { cn } from "@/lib/utils";

export interface DivanSection {
    stanzaIndex: number | null;
    lines: string[];
    key?: string;
}

export function poemFullToSections(poem: PoemFull): DivanSection[] {
    return [...poem.sections]
        .sort((a, b) => a.position - b.position)
        .map((section) => ({
            key: section.id,
            stanzaIndex: section.stanzaIndex,
            lines: [...section.lines]
                .sort((a, b) => a.position - b.position)
                .map((line) => line.content)
        }));
}

export function stanzaDescriptionMap(
    poem: PoemFull
): Record<number, string | null> {
    return Object.fromEntries(
        poem.stanzas.map((s) => [s.index, s.description])
    );
}

interface Group {
    stanzaIndex: number | null;
    items: { section: DivanSection; number: number }[];
}

function groupByStanza(sections: DivanSection[]): Group[] {
    const groups: Group[] = [];
    sections.forEach((section, i) => {
        const last = groups[groups.length - 1];
        if (last && last.stanzaIndex === section.stanzaIndex)
            last.items.push({ section, number: i + 1 });
        else
            groups.push({
                stanzaIndex: section.stanzaIndex,
                items: [{ section, number: i + 1 }]
            });
    });
    return groups;
}

function Line({
    text,
    showInvisible
}: {
    text: string;
    showInvisible?: boolean;
}) {
    if (!text) return <>{"\u00A0"}</>;
    return showInvisible ? <InvisibleText text={text} /> : <>{text}</>;
}

interface DivanViewProps {
    sections: DivanSection[];
    stanzaDescriptions?: Record<number, string | null>;
    showNumbers?: boolean;
    showInvisible?: boolean;
    /** 1-based bayt numbers to highlight (e.g. parse warnings). */
    highlightSections?: ReadonlySet<number>;
    /** Optional per-bayt badge (e.g. warning icon). */
    renderBadge?: (number: number) => ReactNode;
    emptyText?: string;
    className?: string;
}

/** Classic divan layout: 2-hemistich bayts side by side; others stacked with a bayt boundary. */
export function DivanView({
    sections,
    stanzaDescriptions,
    showNumbers = false,
    showInvisible = false,
    highlightSections,
    renderBadge,
    emptyText = "این شعر هنوز بیتی ندارد.",
    className
}: DivanViewProps) {
    if (sections.length === 0) {
        return (
            <p className="py-10 text-center text-sm text-muted-foreground">
                {emptyText}
            </p>
        );
    }

    const hasStanzas = sections.some((s) => s.stanzaIndex !== null);
    const groups: Group[] = hasStanzas
        ? groupByStanza(sections)
        : [
              {
                  stanzaIndex: null,
                  items: sections.map((section, i) => ({
                      section,
                      number: i + 1
                  }))
              }
          ];

    return (
        <div className={cn("poem-text space-y-8", className)}>
            {groups.map((group, gi) => {
                const description =
                    group.stanzaIndex !== null
                        ? stanzaDescriptions?.[group.stanzaIndex]
                        : null;
                return (
                    <section
                        key={`${group.stanzaIndex ?? "flat"}-${gi}`}
                        aria-label={
                            group.stanzaIndex !== null
                                ? `بند ${toFaDigits(group.stanzaIndex + 1)}`
                                : undefined
                        }
                        className="space-y-1 print:break-inside-avoid-page"
                    >
                        {hasStanzas ? (
                            <header className="mb-3 flex flex-col items-center gap-1 font-sans">
                                <div className="flex items-center gap-3 text-sm font-semibold text-gold-foreground">
                                    <span
                                        aria-hidden
                                        className="h-px w-10 bg-gold/50"
                                    />
                                    {group.stanzaIndex !== null
                                        ? `بند ${toFaDigits(group.stanzaIndex + 1)}`
                                        : "بیرون از بندها"}
                                    <span
                                        aria-hidden
                                        className="h-px w-10 bg-gold/50"
                                    />
                                </div>
                                {description ? (
                                    <p className="text-center text-sm text-muted-foreground">
                                        {description}
                                    </p>
                                ) : null}
                            </header>
                        ) : null}
                        {group.items.map(({ section, number }) => {
                            const pair = section.lines.length === 2;
                            const highlighted = highlightSections?.has(number);
                            return (
                                <div
                                    key={section.key ?? number}
                                    data-section={number}
                                    className={cn(
                                        "flex gap-3 rounded-lg px-2 py-1 transition-colors duration-150 print:break-inside-avoid",
                                        highlighted &&
                                            "bg-gold/10 ring-1 ring-gold/40"
                                    )}
                                >
                                    {showNumbers ? (
                                        <span
                                            aria-hidden
                                            className="w-7 shrink-0 select-none pt-1.5 text-center font-sans text-xs tabular-nums text-muted-foreground"
                                        >
                                            {toFaDigits(number)}
                                        </span>
                                    ) : null}
                                    <div
                                        className={cn(
                                            "min-w-0 flex-1",
                                            !pair &&
                                                "my-2 border-s-2 border-gold/40 ps-4"
                                        )}
                                    >
                                        {pair ? (
                                            <div className="grid gap-x-12 md:grid-cols-2">
                                                <p className="text-start md:text-justify md:[text-align-last:justify]">
                                                    <Line
                                                        text={section.lines[0]}
                                                        showInvisible={
                                                            showInvisible
                                                        }
                                                    />
                                                </p>
                                                <p className="text-end md:text-justify md:[text-align-last:justify]">
                                                    <Line
                                                        text={section.lines[1]}
                                                        showInvisible={
                                                            showInvisible
                                                        }
                                                    />
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="space-y-0.5 text-center">
                                                {section.lines.map(
                                                    (line, li) => (
                                                        <p key={li}>
                                                            <Line
                                                                text={line}
                                                                showInvisible={
                                                                    showInvisible
                                                                }
                                                            />
                                                        </p>
                                                    )
                                                )}
                                            </div>
                                        )}
                                    </div>
                                    {renderBadge ? (
                                        <div className="shrink-0 pt-1 font-sans">
                                            {renderBadge(number)}
                                        </div>
                                    ) : null}
                                </div>
                            );
                        })}
                    </section>
                );
            })}
        </div>
    );
}
