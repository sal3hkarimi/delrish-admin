"use client";

import { useDroppable } from "@dnd-kit/core";
import {
    SortableContext,
    useSortable,
    verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
    ArrowDown,
    ArrowUp,
    Ellipsis,
    GripVertical,
    Info,
    Merge,
    Plus,
    Rows3,
    SquarePlus,
    Trash2
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { toFaDigits } from "@/lib/persian/digits";
import { cn } from "@/lib/utils";
import { emptyLines, type EditorStanza } from "./editor-model";
import {
    baytDndId,
    stanzaDndId,
    stanzaDropId,
    useStructuredEditor
} from "./structured-context";

interface StanzaBlockProps {
    stanza: EditorStanza;
    index: number;
    total: number;
    hasStanzas: boolean;
    children: ReactNode;
}

export function StanzaBlock({
    stanza,
    index,
    total,
    hasStanzas,
    children
}: StanzaBlockProps) {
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
        id: stanzaDndId(stanza.id),
        data: { type: "stanza", stanzaId: stanza.id },
        disabled: !hasStanzas
    });
    const { setNodeRef: setDropRef, isOver } = useDroppable({
        id: stanzaDropId(stanza.id),
        data: { type: "stanza-drop", stanzaId: stanza.id }
    });

    const lastLineCount =
        stanza.bayts[stanza.bayts.length - 1]?.lines.length ?? 2;

    const addBayt = () => {
        const id = ctx.actions.insertBaytAt(
            stanza.id,
            stanza.bayts.length,
            emptyLines(lastLineCount)
        );
        ctx.focusLine(id, 0, "start");
    };

    const body = (
        <div
            ref={setDropRef}
            className={cn(
                "space-y-1 rounded-xl transition-colors duration-150",
                isOver && "bg-primary/5"
            )}
        >
            <SortableContext
                items={stanza.bayts.map((b) => baytDndId(b.id))}
                strategy={verticalListSortingStrategy}
            >
                {children}
            </SortableContext>
            {stanza.bayts.length === 0 ? (
                <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                    این بند خالی است؛ بیتی بیفزایید یا بیتی را به این‌جا بکشید.
                </div>
            ) : null}
            <Button
                variant="ghost"
                size="sm"
                onClick={addBayt}
                className="w-full border border-dashed text-muted-foreground hover:text-foreground"
            >
                <Plus />
                {hasStanzas
                    ? `بیت تازه در بند ${toFaDigits(index + 1)}`
                    : "بیت تازه"}
            </Button>
        </div>
    );

    if (!hasStanzas) return <div ref={setNodeRef}>{body}</div>;

    return (
        <section
            ref={setNodeRef}
            style={{ transform: CSS.Translate.toString(transform), transition }}
            aria-label={`بند ${toFaDigits(index + 1)}`}
            className={cn(
                "rounded-2xl border bg-card/60 p-3 shadow-xs sm:p-4",
                isDragging && "z-20 opacity-60"
            )}
        >
            <header className="mb-2 flex items-center gap-2">
                <button
                    ref={setActivatorNodeRef}
                    type="button"
                    {...attributes}
                    {...listeners}
                    aria-label={`جابه‌جایی بند ${toFaDigits(index + 1)}`}
                    className="cursor-grab touch-none rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing"
                >
                    <GripVertical className="size-4" />
                </button>
                <h3 className="flex items-center gap-2 text-sm font-semibold text-gold-foreground">
                    <span aria-hidden className="h-px w-6 bg-gold/50" />
                    بند {toFaDigits(index + 1)}
                    <span aria-hidden className="h-px w-6 bg-gold/50" />
                </h3>
                <span className="text-xs tabular-nums text-muted-foreground">
                    {toFaDigits(stanza.bayts.length)} بیت
                </span>

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            className="ms-auto"
                            aria-label={`عملیات بند ${toFaDigits(index + 1)}`}
                        >
                            <Ellipsis />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-60">
                        <DropdownMenuLabel>
                            بند {toFaDigits(index + 1)}
                        </DropdownMenuLabel>
                        <DropdownMenuItem onSelect={addBayt}>
                            <Plus />
                            بیت تازه در این بند
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            onSelect={() => {
                                const { baytId } = ctx.actions.addStanza(
                                    stanza.id,
                                    emptyLines(lastLineCount)
                                );
                                ctx.focusLine(baytId, 0, "start");
                            }}
                        >
                            <SquarePlus />
                            بند تازه پس از این
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            disabled={index === total - 1}
                            onSelect={() =>
                                ctx.actions.mergeStanzaWithNext(stanza.id)
                            }
                        >
                            <Merge />
                            ادغام با بند بعدی
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            disabled={index === 0}
                            onSelect={() =>
                                ctx.actions.moveStanza(stanza.id, index - 1)
                            }
                        >
                            <ArrowUp />
                            بردن بند به بالا
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            disabled={index === total - 1}
                            onSelect={() =>
                                ctx.actions.moveStanza(stanza.id, index + 1)
                            }
                        >
                            <ArrowDown />
                            بردن بند به پایین
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            onSelect={() => ctx.actions.flattenStanzas()}
                        >
                            <Rows3 />
                            حذف تقسیم‌بندی بندها
                        </DropdownMenuItem>
                        <DropdownMenuItem
                            variant="destructive"
                            onSelect={() => ctx.requestRemoveStanza(stanza)}
                        >
                            <Trash2 />
                            حذف بند و ابیاتش
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </header>

            {stanza.description ? (
                <p className="mb-2 flex items-start gap-1.5 rounded-lg bg-muted/60 px-3 py-2 text-xs leading-5 text-muted-foreground">
                    <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                    <span>
                        <span className="font-medium">
                            توضیح بند (فقط خواندنی):{" "}
                        </span>
                        {stanza.description}
                    </span>
                </p>
            ) : null}

            {body}
        </section>
    );
}
