"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
    ArrowDown,
    ArrowUp,
    Copy,
    Ellipsis,
    GripVertical,
    Merge,
    Plus,
    Split,
    SquarePlus,
    Trash2,
    X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Kbd } from "@/components/ui/kbd";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger
} from "@/components/ui/tooltip";
import { toFaDigits } from "@/lib/persian/digits";
import { cn } from "@/lib/utils";
import { emptyLines, type EditorBayt } from "./editor-model";
import { RichTextarea } from "./rich-textarea";
import { baytDndId, useStructuredEditor } from "./structured-context";

interface BaytRowProps {
    bayt: EditorBayt;
    number: number;
    stanzaId: string;
    isFirstInPoem: boolean;
    isLastInPoem: boolean;
    isLastInStanza: boolean;
}

function placeholderFor(lines: number, index: number): string {
    if (lines === 2) return index === 0 ? "مصرع نخست" : "مصرع دوم";
    if (lines === 1) return "مصرع";
    return `مصرع ${toFaDigits(index + 1)}`;
}

function IssueBadge({
    errors,
    warnings
}: {
    errors: string[];
    warnings: string[];
}) {
    const count = errors.length + warnings.length;
    if (count === 0) return null;
    const isError = errors.length > 0;
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <span
                    tabIndex={0}
                    role="img"
                    aria-label={`${toFaDigits(count)} ${isError ? "خطا" : "هشدار"}`}
                    className={cn(
                        "grid size-5 place-items-center rounded-full text-[0.65rem] font-bold tabular-nums",
                        isError
                            ? "bg-destructive text-destructive-foreground"
                            : "border border-warning/60 bg-warning-soft text-warning-foreground"
                    )}
                >
                    {toFaDigits(count)}
                </span>
            </TooltipTrigger>
            <TooltipContent side="left" className="max-w-sm">
                <ul className="space-y-1">
                    {[...errors, ...warnings].map((message, i) => (
                        <li key={`${i}-${message}`}>{message}</li>
                    ))}
                </ul>
            </TooltipContent>
        </Tooltip>
    );
}

export function BaytRow({
    bayt,
    number,
    stanzaId,
    isFirstInPoem,
    isLastInPoem,
    isLastInStanza
}: BaytRowProps) {
    const ctx = useStructuredEditor();
    const {
        attributes,
        listeners,
        setNodeRef,
        setActivatorNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({
        id: baytDndId(bayt.id),
        data: { type: "bayt", baytId: bayt.id, stanzaId }
    });

    const issues = ctx.issuesByBayt?.get(bayt.id);
    const hasError = Boolean(issues && issues.errors.length > 0);
    const pair = bayt.lines.length === 2;
    const flashing = ctx.flash?.baytId === bayt.id ? ctx.flash.token : null;

    const addBaytAfter = () => {
        const id = ctx.actions.insertBaytAfter(
            bayt.id,
            emptyLines(bayt.lines.length)
        );
        ctx.focusLine(id, 0, "start");
    };

    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            data-bayt-id={bayt.id}
            className={cn(
                "group/bayt relative flex gap-2 rounded-xl border border-transparent p-2 transition-colors duration-150 hover:border-border hover:bg-muted/30 focus-within:border-border focus-within:bg-muted/30",
                isDragging && "z-10 opacity-40",
                hasError && "border-destructive/40 bg-destructive/5"
            )}
        >
            {flashing !== null ? (
                <span
                    key={flashing}
                    aria-hidden
                    className="pointer-events-none absolute inset-0 rounded-xl animate-flash"
                />
            ) : null}

            <div className="flex w-8 shrink-0 flex-col items-center gap-1 pt-1.5">
                <button
                    ref={setActivatorNodeRef}
                    type="button"
                    {...attributes}
                    {...listeners}
                    aria-label={`جابه‌جایی بیت ${toFaDigits(number)}`}
                    className="cursor-grab touch-none rounded p-1 text-muted-foreground/60 transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing"
                >
                    <GripVertical className="size-4" />
                </button>
                <span className="text-xs tabular-nums text-muted-foreground">
                    {toFaDigits(number)}
                </span>
                {issues ? (
                    <IssueBadge
                        errors={issues.errors.map((i) => i.message)}
                        warnings={issues.warnings.map((i) => i.message)}
                    />
                ) : null}
            </div>

            <div
                className={cn(
                    "min-w-0 flex-1",
                    pair
                        ? "grid gap-2 md:grid-cols-2"
                        : "space-y-2 border-s-2 border-gold/40 ps-3"
                )}
            >
                {bayt.lines.map((line, index) => (
                    <div key={index} className="group/line relative">
                        <RichTextarea
                            ref={(element) =>
                                ctx.registerLine(bayt.id, index, element)
                            }
                            value={line}
                            onValueChange={(value) =>
                                ctx.actions.setLine(bayt.id, index, value)
                            }
                            onKeyDown={(event) =>
                                ctx.onLineKeyDown(event, bayt, index)
                            }
                            onPaste={(event) =>
                                ctx.onLinePaste(event, bayt, index)
                            }
                            showInvisible={ctx.showInvisible}
                            placeholder={placeholderFor(
                                bayt.lines.length,
                                index
                            )}
                            aria-label={`بیت ${toFaDigits(number)}، مصرع ${toFaDigits(index + 1)}`}
                            aria-invalid={hasError || undefined}
                            spellCheck={false}
                            dir="rtl"
                            className="poem-text pe-8"
                        />
                        {bayt.lines.length > 1 ? (
                            <button
                                type="button"
                                tabIndex={-1}
                                onClick={() =>
                                    ctx.actions.removeLine(bayt.id, index)
                                }
                                aria-label={`حذف مصرع ${toFaDigits(index + 1)}`}
                                className="absolute end-1.5 top-1.5 hidden rounded p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive group-hover/line:block"
                            >
                                <X className="size-3.5" />
                            </button>
                        ) : null}
                    </div>
                ))}
            </div>

            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`عملیات بیت ${toFaDigits(number)}`}
                        className="mt-1 opacity-0 transition-opacity duration-150 group-focus-within/bayt:opacity-100 group-hover/bayt:opacity-100 data-[state=open]:opacity-100 max-sm:opacity-100"
                    >
                        <Ellipsis />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                    <DropdownMenuLabel>
                        بیت {toFaDigits(number)}
                    </DropdownMenuLabel>
                    <DropdownMenuItem
                        onSelect={() => {
                            ctx.actions.insertLine(bayt.id, bayt.lines.length);
                            ctx.focusLine(bayt.id, bayt.lines.length, "start");
                        }}
                    >
                        <Plus />
                        <span className="flex-1">افزودن مصرع</span>
                        <Kbd>Shift Enter</Kbd>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={addBaytAfter}>
                        <Plus />
                        <span className="flex-1">بیت تازه پس از این</span>
                        <Kbd>Enter</Kbd>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        onSelect={() => {
                            const id = ctx.actions.duplicateBayt(bayt.id);
                            ctx.focusLine(id, 0, "end");
                        }}
                    >
                        <Copy />
                        تکثیر بیت
                    </DropdownMenuItem>
                    {bayt.lines.length >= 2
                        ? bayt.lines.slice(1).map((_, i) => (
                              <DropdownMenuItem
                                  key={`split-${i}`}
                                  onSelect={() => {
                                      const id = ctx.actions.splitBayt(
                                          bayt.id,
                                          i + 1
                                      );
                                      ctx.focusLine(id, 0, "start");
                                  }}
                              >
                                  <Split />
                                  شکستن بیت پیش از مصرع {toFaDigits(i + 2)}
                              </DropdownMenuItem>
                          ))
                        : null}
                    <DropdownMenuItem
                        disabled={isLastInStanza}
                        onSelect={() => ctx.actions.mergeBaytWithNext(bayt.id)}
                    >
                        <Merge />
                        ادغام با بیت بعدی
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        disabled={isFirstInPoem}
                        onSelect={() => ctx.actions.moveBaytBy(bayt.id, -1)}
                    >
                        <ArrowUp />
                        <span className="flex-1">بردن به بالا</span>
                        <Kbd>Alt ↑</Kbd>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        disabled={isLastInPoem}
                        onSelect={() => ctx.actions.moveBaytBy(bayt.id, 1)}
                    >
                        <ArrowDown />
                        <span className="flex-1">بردن به پایین</span>
                        <Kbd>Alt ↓</Kbd>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                        onSelect={() => {
                            const id = ctx.actions.splitStanzaAfter(
                                bayt.id,
                                emptyLines(bayt.lines.length)
                            );
                            ctx.focusLine(id, 0, "start");
                        }}
                    >
                        <SquarePlus />
                        <span className="flex-1">بند تازه پس از این بیت</span>
                        <Kbd>Ctrl Shift Enter</Kbd>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        variant="destructive"
                        onSelect={() => ctx.actions.deleteBayt(bayt.id)}
                    >
                        <Trash2 />
                        حذف بیت
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    );
}
