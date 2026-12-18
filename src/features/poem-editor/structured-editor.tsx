"use client";

import {
    closestCenter,
    DndContext,
    DragOverlay,
    KeyboardSensor,
    PointerSensor,
    pointerWithin,
    useSensor,
    useSensors,
    type Announcements,
    type CollisionDetection,
    type DragEndEvent,
    type DragStartEvent,
    type UniqueIdentifier
} from "@dnd-kit/core";
import {
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy
} from "@dnd-kit/sortable";
import {
    GripVertical,
    Plus,
    Redo2,
    Rows3,
    SquarePlus,
    Undo2
} from "lucide-react";
import {
    useCallback,
    useEffect,
    useImperativeHandle,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type ClipboardEvent,
    type KeyboardEvent,
    type Ref
} from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ManuscriptIllustration } from "@/components/shared/ornament";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { formatFaNumber, toFaDigits } from "@/lib/persian/digits";
import { BaytRow } from "./bayt-row";
import {
    emptyLines,
    isContentEmpty,
    listBayts,
    locateBayt,
    parseTextLocally,
    type EditorBayt,
    type EditorStanza
} from "./editor-model";
import type { EditorStore } from "./editor-store";
import { StanzaBlock } from "./stanza-block";
import {
    stanzaDndId,
    StructuredEditorContext,
    type BaytIssues,
    type StructuredEditorContextValue
} from "./structured-context";

export interface StructuredEditorHandle {
    /** Scrolls to a bayt, flashes it and focuses its first hemistich. */
    revealBayt: (baytId: string) => void;
    focusFirst: () => void;
}

type DragData =
    | { type: "bayt"; baytId: string; stanzaId: string }
    | { type: "stanza"; stanzaId: string }
    | { type: "stanza-drop"; stanzaId: string };

interface FocusTarget {
    baytId: string;
    index: number;
    caret: "start" | "end";
    at: number;
}

interface StructuredEditorProps {
    store: EditorStore;
    showInvisible: boolean;
    issuesByBayt?: ReadonlyMap<string, BaytIssues>;
    ref?: Ref<StructuredEditorHandle>;
}

export function StructuredEditor({
    store,
    showInvisible,
    issuesByBayt,
    ref
}: StructuredEditorProps) {
    const { content, actions, canUndo, canRedo } = store;
    const containerRef = useRef<HTMLDivElement>(null);
    const lineRefs = useRef(new Map<string, HTMLTextAreaElement>());
    const pendingFocus = useRef<FocusTarget | null>(null);
    const [flash, setFlash] = useState<{
        baytId: string;
        token: number;
    } | null>(null);
    const [activeDrag, setActiveDrag] = useState<DragData | null>(null);
    const [stanzaToRemove, setStanzaToRemove] = useState<EditorStanza | null>(
        null
    );

    const entries = useMemo(() => listBayts(content), [content]);
    const numbers = useMemo(
        () => new Map(entries.map((e) => [e.bayt.id, e.number])),
        [entries]
    );
    const firstId = entries[0]?.bayt.id;
    const lastId = entries[entries.length - 1]?.bayt.id;

    /* ---------- focus management ---------- */

    const registerLine = useCallback(
        (
            baytId: string,
            index: number,
            element: HTMLTextAreaElement | null
        ) => {
            const key = `${baytId}:${index}`;
            if (element) lineRefs.current.set(key, element);
            else lineRefs.current.delete(key);
        },
        []
    );

    const applyFocus = useCallback((target: FocusTarget) => {
        const element = lineRefs.current.get(
            `${target.baytId}:${target.index}`
        );
        if (!element) return false;
        if (document.activeElement !== element) element.focus();
        const position = target.caret === "start" ? 0 : element.value.length;
        element.setSelectionRange(position, position);
        return true;
    }, []);

    // Try now (element may already exist) and again after the next render (new elements).
    const focusLine = useCallback(
        (baytId: string, index: number, caret: "start" | "end" = "end") => {
            const target = { baytId, index, caret, at: Date.now() };
            pendingFocus.current = target;
            applyFocus(target);
        },
        [applyFocus]
    );

    useLayoutEffect(() => {
        const target = pendingFocus.current;
        if (!target) return;
        if (Date.now() - target.at > 300) {
            pendingFocus.current = null;
            return;
        }
        if (applyFocus(target)) pendingFocus.current = null;
    });

    useEffect(() => {
        if (!flash) return;
        const timer = setTimeout(() => setFlash(null), 1700);
        return () => clearTimeout(timer);
    }, [flash]);

    useImperativeHandle(
        ref,
        () => ({
            revealBayt: (baytId: string) => {
                const element =
                    containerRef.current?.querySelector<HTMLElement>(
                        `[data-bayt-id="${baytId}"]`
                    );
                const reduce = window.matchMedia(
                    "(prefers-reduced-motion: reduce)"
                ).matches;
                element?.scrollIntoView({
                    block: "center",
                    behavior: reduce ? "auto" : "smooth"
                });
                setFlash({ baytId, token: Date.now() });
                focusLine(baytId, 0, "end");
            },
            focusFirst: () => {
                if (firstId) focusLine(firstId, 0, "end");
            }
        }),
        [focusLine, firstId]
    );

    /* ---------- keyboard ---------- */

    const onLineKeyDown = useCallback(
        (
            event: KeyboardEvent<HTMLTextAreaElement>,
            bayt: EditorBayt,
            index: number
        ) => {
            if (event.nativeEvent.isComposing) return;
            const mod = event.ctrlKey || event.metaKey;

            if (event.key === "Enter") {
                if (mod && event.shiftKey) {
                    event.preventDefault();
                    const id = actions.splitStanzaAfter(
                        bayt.id,
                        emptyLines(bayt.lines.length)
                    );
                    focusLine(id, 0, "start");
                    return;
                }
                if (mod || event.altKey) return;
                event.preventDefault();
                if (event.shiftKey) {
                    actions.insertLine(bayt.id, index + 1);
                    focusLine(bayt.id, index + 1, "start");
                    return;
                }
                if (index < bayt.lines.length - 1) {
                    focusLine(bayt.id, index + 1, "end");
                    return;
                }
                const id = actions.insertBaytAfter(
                    bayt.id,
                    emptyLines(bayt.lines.length)
                );
                focusLine(id, 0, "start");
                return;
            }

            if (event.key === "Backspace" && !mod && !event.altKey) {
                const element = event.currentTarget;
                if (element.selectionStart !== 0 || element.selectionEnd !== 0)
                    return;
                if (bayt.lines.every((line) => line === "")) {
                    event.preventDefault();
                    const position = entries.findIndex(
                        (e) => e.bayt.id === bayt.id
                    );
                    const prev = entries[position - 1];
                    const next = entries[position + 1];
                    actions.deleteBayt(bayt.id);
                    if (prev)
                        focusLine(
                            prev.bayt.id,
                            prev.bayt.lines.length - 1,
                            "end"
                        );
                    else if (next) focusLine(next.bayt.id, 0, "start");
                    return;
                }
                if (bayt.lines[index] === "" && bayt.lines.length > 1) {
                    event.preventDefault();
                    actions.removeLine(bayt.id, index);
                    focusLine(bayt.id, Math.max(0, index - 1), "end");
                }
                return;
            }

            if (
                event.altKey &&
                !mod &&
                (event.key === "ArrowUp" || event.key === "ArrowDown")
            ) {
                event.preventDefault();
                actions.moveBaytBy(bayt.id, event.key === "ArrowUp" ? -1 : 1);
                focusLine(bayt.id, index, "end");
            }
        },
        [actions, entries, focusLine]
    );

    const onLinePaste = useCallback(
        (
            event: ClipboardEvent<HTMLTextAreaElement>,
            bayt: EditorBayt,
            index: number
        ) => {
            const text = event.clipboardData.getData("text/plain");
            if (!/\r|\n/.test(text)) return;
            event.preventDefault();
            const parsed = parseTextLocally(text);
            const bayts = parsed.stanzas.flatMap((s) => s.bayts);
            if (bayts.length === 0) return;
            const replace = bayt.lines.every((line) => line.trim() === "");
            actions.insertBayts(bayt.id, bayts, replace);
            if (parsed.hasStanzas) {
                toast.info(
                    "جداکنندهٔ بندها در چسباندن نادیده گرفته شد؛ برای حفظ بندها متن را در حالت «متن خام» بچسبانید."
                );
            }
            toast.success(`${formatFaNumber(bayts.length)} بیت چسبانده شد.`);
            const last = bayts[bayts.length - 1];
            focusLine(last.id, last.lines.length - 1, "end");
            void index;
        },
        [actions, focusLine]
    );

    // App-level undo/redo replaces the per-textarea native history (physical keys, layout-independent).
    const onContainerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
        if (event.code === "KeyZ" && !event.shiftKey) {
            event.preventDefault();
            actions.undo();
        } else if (
            (event.code === "KeyZ" && event.shiftKey) ||
            event.code === "KeyY"
        ) {
            event.preventDefault();
            actions.redo();
        }
    };

    const requestRemoveStanza = useCallback(
        (stanza: EditorStanza) => {
            if (
                stanza.bayts.every((b) => b.lines.every((l) => l.trim() === ""))
            )
                actions.removeStanza(stanza.id);
            else setStanzaToRemove(stanza);
        },
        [actions]
    );

    const ctxValue = useMemo<StructuredEditorContextValue>(
        () => ({
            actions,
            showInvisible,
            issuesByBayt,
            flash,
            registerLine,
            focusLine,
            onLineKeyDown,
            onLinePaste,
            requestRemoveStanza
        }),
        [
            actions,
            showInvisible,
            issuesByBayt,
            flash,
            registerLine,
            focusLine,
            onLineKeyDown,
            onLinePaste,
            requestRemoveStanza
        ]
    );

    /* ---------- drag and drop ---------- */

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates
        })
    );

    const collisionDetection = useCallback<CollisionDetection>((args) => {
        const activeType = (args.active.data.current as DragData | undefined)
            ?.type;
        const containers = args.droppableContainers.filter((container) => {
            const type = (container.data.current as DragData | undefined)?.type;
            return activeType === "stanza"
                ? type === "stanza"
                : type === "bayt" || type === "stanza-drop";
        });
        const scoped = { ...args, droppableContainers: containers };
        const within = pointerWithin(scoped);
        if (within.length > 0) {
            // Prefer a concrete bayt over its enclosing stanza drop zone.
            return [...within].sort(
                (a, b) =>
                    Number(String(b.id).startsWith("bayt:")) -
                    Number(String(a.id).startsWith("bayt:"))
            );
        }
        return closestCenter(scoped);
    }, []);

    const onDragStart = (event: DragStartEvent) =>
        setActiveDrag(
            (event.active.data.current as DragData | undefined) ?? null
        );

    const onDragEnd = (event: DragEndEvent) => {
        setActiveDrag(null);
        const active = event.active.data.current as DragData | undefined;
        const over = event.over?.data.current as DragData | undefined;
        if (!active || !over) return;

        if (active.type === "stanza") {
            const to = content.stanzas.findIndex((s) => s.id === over.stanzaId);
            if (to >= 0) actions.moveStanza(active.stanzaId, to);
            return;
        }
        if (active.type !== "bayt") return;

        if (over.type === "bayt") {
            if (over.baytId === active.baytId) return;
            const target = locateBayt(content, over.baytId);
            if (!target) return;
            actions.moveBayt(
                active.baytId,
                content.stanzas[target.stanzaIndex].id,
                target.baytIndex
            );
            return;
        }
        const stanza = content.stanzas.find((s) => s.id === over.stanzaId);
        if (stanza)
            actions.moveBayt(active.baytId, stanza.id, stanza.bayts.length);
    };

    const labelFor = (id: UniqueIdentifier): string => {
        const raw = String(id);
        if (raw.startsWith("bayt:"))
            return `بیت ${toFaDigits(numbers.get(raw.slice(5)) ?? 0)}`;
        const stanzaId = raw.slice(raw.indexOf(":") + 1);
        const index = content.stanzas.findIndex((s) => s.id === stanzaId);
        return index >= 0 ? `بند ${toFaDigits(index + 1)}` : "مورد";
    };

    const announcements: Announcements = {
        onDragStart: ({ active }) => `${labelFor(active.id)} برداشته شد.`,
        onDragOver: ({ active, over }) =>
            over
                ? `${labelFor(active.id)} روی ${labelFor(over.id)} است.`
                : `${labelFor(active.id)} بیرون از فهرست است.`,
        onDragEnd: ({ active, over }) =>
            over
                ? `${labelFor(active.id)} در جای ${labelFor(over.id)} گذاشته شد.`
                : `${labelFor(active.id)} رها شد.`,
        onDragCancel: ({ active }) => `جابه‌جایی ${labelFor(active.id)} لغو شد.`
    };

    const overlay = (() => {
        if (!activeDrag) return null;
        if (activeDrag.type === "bayt") {
            const entry = entries.find((e) => e.bayt.id === activeDrag.baytId);
            if (!entry) return null;
            return (
                <div className="poem-text flex max-w-xl items-center gap-2 rounded-xl border bg-card px-4 py-2 shadow-xl">
                    <GripVertical className="size-4 shrink-0 text-muted-foreground" />
                    <span className="truncate">
                        {entry.bayt.lines.filter(Boolean).join(" / ") ||
                            "بیت خالی"}
                    </span>
                </div>
            );
        }
        if (activeDrag.type === "stanza") {
            const index = content.stanzas.findIndex(
                (s) => s.id === activeDrag.stanzaId
            );
            const stanza = content.stanzas[index];
            if (!stanza) return null;
            return (
                <div className="flex items-center gap-2 rounded-xl border bg-card px-4 py-3 text-sm font-semibold shadow-xl">
                    <GripVertical className="size-4 text-muted-foreground" />
                    بند {toFaDigits(index + 1)} ·{" "}
                    {toFaDigits(stanza.bayts.length)} بیت
                </div>
            );
        }
        return null;
    })();

    /* ---------- toolbar actions ---------- */

    const lastStanza = content.stanzas[content.stanzas.length - 1];
    const lastLineCount = entries[entries.length - 1]?.bayt.lines.length ?? 2;

    const addBaytAtEnd = () => {
        if (!lastStanza) return;
        const id = actions.insertBaytAt(
            lastStanza.id,
            lastStanza.bayts.length,
            emptyLines(lastLineCount)
        );
        focusLine(id, 0, "start");
    };

    const addStanza = () => {
        const { baytId } = actions.addStanza(
            lastStanza?.id ?? null,
            emptyLines(lastLineCount)
        );
        focusLine(baytId, 0, "start");
    };

    const startWith = (count: number) => {
        if (!content.stanzas[0]) return;
        const id = actions.insertBaytAt(
            content.stanzas[0].id,
            0,
            emptyLines(count)
        );
        focusLine(id, 0, "start");
    };

    const empty = isContentEmpty(content) && !content.hasStanzas;

    return (
        <StructuredEditorContext.Provider value={ctxValue}>
            <div
                ref={containerRef}
                onKeyDown={onContainerKeyDown}
                className="space-y-4"
            >
                <div className="flex flex-wrap items-center gap-1.5">
                    <SimpleTooltip
                        label={
                            <span className="flex items-center gap-1.5">
                                واگرد <Kbd>Ctrl Z</Kbd>
                            </span>
                        }
                    >
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={actions.undo}
                            disabled={!canUndo}
                            aria-label="واگرد"
                        >
                            <Undo2 />
                        </Button>
                    </SimpleTooltip>
                    <SimpleTooltip
                        label={
                            <span className="flex items-center gap-1.5">
                                ازنو <Kbd>Ctrl Shift Z</Kbd>
                            </span>
                        }
                    >
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={actions.redo}
                            disabled={!canRedo}
                            aria-label="ازنو"
                        >
                            <Redo2 />
                        </Button>
                    </SimpleTooltip>
                    <Separator orientation="vertical" className="mx-1 h-5" />
                    <Button variant="outline" size="sm" onClick={addBaytAtEnd}>
                        <Plus />
                        بیت تازه
                    </Button>
                    <Button variant="outline" size="sm" onClick={addStanza}>
                        <SquarePlus />
                        {content.hasStanzas ? "بند تازه" : "تقسیم به بند"}
                    </Button>
                    {content.hasStanzas ? (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={actions.flattenStanzas}
                        >
                            <Rows3 />
                            حذف تقسیم‌بندی بندها
                        </Button>
                    ) : null}
                </div>

                {empty ? (
                    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed px-6 py-12 text-center">
                        <ManuscriptIllustration />
                        <div className="space-y-1">
                            <p className="font-semibold">
                                هنوز بیتی ننوشته‌اید
                            </p>
                            <p className="text-sm text-muted-foreground">
                                با یکی از قالب‌های زیر شروع کنید، یا متن کامل
                                شعر را در حالت «متن خام» بچسبانید.
                            </p>
                        </div>
                        <div className="flex flex-wrap justify-center gap-2">
                            <Button onClick={() => startWith(2)}>
                                بیت دومصرعی
                            </Button>
                            <Button
                                variant="outline"
                                onClick={() => startWith(1)}
                            >
                                تک‌مصرعی
                            </Button>
                            <Button
                                variant="outline"
                                onClick={() => startWith(4)}
                            >
                                چهارمصرعی
                            </Button>
                        </div>
                    </div>
                ) : (
                    <DndContext
                        sensors={sensors}
                        collisionDetection={collisionDetection}
                        onDragStart={onDragStart}
                        onDragEnd={onDragEnd}
                        onDragCancel={() => setActiveDrag(null)}
                        accessibility={{
                            announcements,
                            screenReaderInstructions: {
                                draggable:
                                    "برای برداشتن، Space یا Enter را بزنید. با کلیدهای جهت‌نما جابه‌جا کنید و برای گذاشتن دوباره Space یا Enter را بزنید. Escape جابه‌جایی را لغو می‌کند."
                            }
                        }}
                    >
                        <SortableContext
                            items={content.stanzas.map((s) =>
                                stanzaDndId(s.id)
                            )}
                            strategy={verticalListSortingStrategy}
                        >
                            <div className="space-y-4">
                                {content.stanzas.map((stanza, stanzaIndex) => (
                                    <StanzaBlock
                                        key={stanza.id}
                                        stanza={stanza}
                                        index={stanzaIndex}
                                        total={content.stanzas.length}
                                        hasStanzas={content.hasStanzas}
                                    >
                                        {stanza.bayts.map((bayt, baytIndex) => (
                                            <BaytRow
                                                key={bayt.id}
                                                bayt={bayt}
                                                number={
                                                    numbers.get(bayt.id) ?? 0
                                                }
                                                stanzaId={stanza.id}
                                                isFirstInPoem={
                                                    bayt.id === firstId
                                                }
                                                isLastInPoem={
                                                    bayt.id === lastId
                                                }
                                                isLastInStanza={
                                                    baytIndex ===
                                                    stanza.bayts.length - 1
                                                }
                                            />
                                        ))}
                                    </StanzaBlock>
                                ))}
                            </div>
                        </SortableContext>
                        <DragOverlay>{overlay}</DragOverlay>
                    </DndContext>
                )}

                <ConfirmDialog
                    open={stanzaToRemove !== null}
                    onOpenChange={(open) => {
                        if (!open) setStanzaToRemove(null);
                    }}
                    title="حذف بند"
                    description={
                        stanzaToRemove ? (
                            <p>
                                این بند با{" "}
                                {toFaDigits(stanzaToRemove.bayts.length)} بیت
                                حذف می‌شود. با <Kbd>Ctrl Z</Kbd> می‌توانید آن را
                                برگردانید.
                            </p>
                        ) : null
                    }
                    confirmLabel="حذف بند"
                    onConfirm={() => {
                        if (stanzaToRemove)
                            actions.removeStanza(stanzaToRemove.id);
                    }}
                />
            </div>
        </StructuredEditorContext.Provider>
    );
}
