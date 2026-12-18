"use client";

import { useMemo, useReducer } from "react";
import {
    locateBayt,
    makeBayt,
    newId,
    type EditorBayt,
    type EditorContent,
    type EditorStanza
} from "./editor-model";

type ContentAction =
    | { type: "replace"; content: EditorContent }
    | { type: "setLine"; baytId: string; lineIndex: number; value: string }
    | {
          type: "insertBaytAt";
          stanzaId: string;
          index: number;
          bayt: EditorBayt;
      }
    | { type: "insertBaytAfter"; afterBaytId: string; bayt: EditorBayt }
    | {
          type: "insertBayts";
          afterBaytId: string;
          bayts: EditorBayt[];
          replaceCurrent: boolean;
      }
    | { type: "deleteBayt"; baytId: string }
    | { type: "duplicateBayt"; baytId: string; newId: string }
    | { type: "splitBayt"; baytId: string; at: number; newId: string }
    | { type: "mergeBaytWithNext"; baytId: string }
    | { type: "insertLine"; baytId: string; index: number; value?: string }
    | { type: "removeLine"; baytId: string; index: number }
    | { type: "moveBayt"; baytId: string; toStanzaId: string; toIndex: number }
    | { type: "moveBaytBy"; baytId: string; delta: -1 | 1 }
    | { type: "addStanza"; afterStanzaId: string | null; stanza: EditorStanza }
    | {
          type: "splitStanzaAfter";
          baytId: string;
          newStanzaId: string;
          newBayt: EditorBayt;
      }
    | { type: "removeStanza"; stanzaId: string }
    | { type: "mergeStanzaWithNext"; stanzaId: string }
    | { type: "moveStanza"; stanzaId: string; toIndex: number }
    | { type: "flattenStanzas" };

type Action =
    | ContentAction
    | { type: "reset"; content: EditorContent }
    | { type: "undo" }
    | { type: "redo" };

interface EditorState {
    content: EditorContent;
    past: EditorContent[];
    future: EditorContent[];
    coalesceKey: string | null;
    coalesceAt: number;
    /** Increments on every content change (including undo/redo/reset). */
    version: number;
}

const HISTORY_LIMIT = 200;
const COALESCE_MS = 1200;

const clamp = (n: number, min: number, max: number) =>
    Math.min(Math.max(n, min), max);

function insertAt<T>(list: T[], index: number, item: T): T[] {
    const next = [...list];
    next.splice(clamp(index, 0, next.length), 0, item);
    return next;
}

function removeAt<T>(list: T[], index: number): T[] {
    return list.filter((_, i) => i !== index);
}

function updateBayt(
    content: EditorContent,
    baytId: string,
    fn: (bayt: EditorBayt) => EditorBayt
): EditorContent {
    const loc = locateBayt(content, baytId);
    if (!loc) return content;
    const stanza = content.stanzas[loc.stanzaIndex];
    const current = stanza.bayts[loc.baytIndex];
    const updated = fn(current);
    if (updated === current) return content;
    const bayts = [...stanza.bayts];
    bayts[loc.baytIndex] = updated;
    const stanzas = [...content.stanzas];
    stanzas[loc.stanzaIndex] = { ...stanza, bayts };
    return { ...content, stanzas };
}

function updateStanza(
    content: EditorContent,
    stanzaId: string,
    fn: (stanza: EditorStanza) => EditorStanza
): EditorContent {
    const index = content.stanzas.findIndex((s) => s.id === stanzaId);
    if (index < 0) return content;
    const updated = fn(content.stanzas[index]);
    if (updated === content.stanzas[index]) return content;
    const stanzas = [...content.stanzas];
    stanzas[index] = updated;
    return { ...content, stanzas };
}

function updateStanzaOfBayt(
    content: EditorContent,
    baytId: string,
    fn: (stanza: EditorStanza, baytIndex: number) => EditorStanza
): EditorContent {
    const loc = locateBayt(content, baytId);
    if (!loc) return content;
    return updateStanza(content, content.stanzas[loc.stanzaIndex].id, (s) =>
        fn(s, loc.baytIndex)
    );
}

function moveBayt(
    content: EditorContent,
    baytId: string,
    toStanzaId: string,
    toIndex: number
): EditorContent {
    const from = locateBayt(content, baytId);
    if (!from) return content;
    const source = content.stanzas[from.stanzaIndex];
    if (source.id === toStanzaId && from.baytIndex === toIndex) return content;
    const bayt = source.bayts[from.baytIndex];
    const removed = content.stanzas.map((s, i) =>
        i === from.stanzaIndex
            ? { ...s, bayts: removeAt(s.bayts, from.baytIndex) }
            : s
    );
    const target = removed.findIndex((s) => s.id === toStanzaId);
    if (target < 0) return content;
    const stanzas = removed.map((s, i) =>
        i === target ? { ...s, bayts: insertAt(s.bayts, toIndex, bayt) } : s
    );
    return { ...content, stanzas };
}

function transform(c: EditorContent, a: ContentAction): EditorContent {
    switch (a.type) {
        case "replace":
            return a.content;
        case "setLine":
            return updateBayt(c, a.baytId, (b) => {
                if (
                    a.lineIndex >= b.lines.length ||
                    b.lines[a.lineIndex] === a.value
                )
                    return b;
                const lines = [...b.lines];
                lines[a.lineIndex] = a.value;
                return { ...b, lines };
            });
        case "insertBaytAt":
            return updateStanza(c, a.stanzaId, (s) => ({
                ...s,
                bayts: insertAt(s.bayts, a.index, a.bayt)
            }));
        case "insertBaytAfter":
            return updateStanzaOfBayt(c, a.afterBaytId, (s, i) => ({
                ...s,
                bayts: insertAt(s.bayts, i + 1, a.bayt)
            }));
        case "insertBayts":
            return updateStanzaOfBayt(c, a.afterBaytId, (s, i) => {
                const bayts = [...s.bayts];
                bayts.splice(
                    a.replaceCurrent ? i : i + 1,
                    a.replaceCurrent ? 1 : 0,
                    ...a.bayts
                );
                return { ...s, bayts };
            });
        case "deleteBayt":
            return updateStanzaOfBayt(c, a.baytId, (s, i) => ({
                ...s,
                bayts: removeAt(s.bayts, i)
            }));
        case "duplicateBayt":
            return updateStanzaOfBayt(c, a.baytId, (s, i) => ({
                ...s,
                bayts: insertAt(s.bayts, i + 1, {
                    id: a.newId,
                    lines: [...s.bayts[i].lines]
                })
            }));
        case "splitBayt":
            return updateStanzaOfBayt(c, a.baytId, (s, i) => {
                const bayt = s.bayts[i];
                if (a.at <= 0 || a.at >= bayt.lines.length) return s;
                const bayts = [...s.bayts];
                bayts.splice(
                    i,
                    1,
                    { ...bayt, lines: bayt.lines.slice(0, a.at) },
                    { id: a.newId, lines: bayt.lines.slice(a.at) }
                );
                return { ...s, bayts };
            });
        case "mergeBaytWithNext":
            return updateStanzaOfBayt(c, a.baytId, (s, i) => {
                const next = s.bayts[i + 1];
                if (!next) return s;
                const bayts = [...s.bayts];
                bayts.splice(i, 2, {
                    ...s.bayts[i],
                    lines: [...s.bayts[i].lines, ...next.lines]
                });
                return { ...s, bayts };
            });
        case "insertLine":
            return updateBayt(c, a.baytId, (b) => ({
                ...b,
                lines: insertAt(b.lines, a.index, a.value ?? "")
            }));
        case "removeLine":
            return updateBayt(c, a.baytId, (b) =>
                b.lines.length <= 1
                    ? b
                    : { ...b, lines: removeAt(b.lines, a.index) }
            );
        case "moveBayt":
            return moveBayt(c, a.baytId, a.toStanzaId, a.toIndex);
        case "moveBaytBy": {
            const loc = locateBayt(c, a.baytId);
            if (!loc) return c;
            const stanza = c.stanzas[loc.stanzaIndex];
            if (a.delta < 0) {
                if (loc.baytIndex > 0)
                    return moveBayt(c, a.baytId, stanza.id, loc.baytIndex - 1);
                const prev = c.stanzas[loc.stanzaIndex - 1];
                return prev
                    ? moveBayt(c, a.baytId, prev.id, prev.bayts.length)
                    : c;
            }
            if (loc.baytIndex < stanza.bayts.length - 1)
                return moveBayt(c, a.baytId, stanza.id, loc.baytIndex + 1);
            const next = c.stanzas[loc.stanzaIndex + 1];
            return next ? moveBayt(c, a.baytId, next.id, 0) : c;
        }
        case "addStanza": {
            const index = a.afterStanzaId
                ? c.stanzas.findIndex((s) => s.id === a.afterStanzaId)
                : c.stanzas.length - 1;
            return {
                hasStanzas: true,
                stanzas: insertAt(c.stanzas, index + 1, a.stanza)
            };
        }
        case "splitStanzaAfter": {
            const loc = locateBayt(c, a.baytId);
            if (!loc) return c;
            const stanza = c.stanzas[loc.stanzaIndex];
            const head: EditorStanza = {
                ...stanza,
                bayts: stanza.bayts.slice(0, loc.baytIndex + 1)
            };
            const tail: EditorStanza = {
                id: a.newStanzaId,
                description: null,
                bayts: [a.newBayt, ...stanza.bayts.slice(loc.baytIndex + 1)]
            };
            const stanzas = [...c.stanzas];
            stanzas.splice(loc.stanzaIndex, 1, head, tail);
            return { hasStanzas: true, stanzas };
        }
        case "removeStanza": {
            if (c.stanzas.length <= 1)
                return {
                    ...c,
                    stanzas: c.stanzas.map((s) => ({ ...s, bayts: [] }))
                };
            return {
                ...c,
                stanzas: c.stanzas.filter((s) => s.id !== a.stanzaId)
            };
        }
        case "mergeStanzaWithNext": {
            const index = c.stanzas.findIndex((s) => s.id === a.stanzaId);
            const next = c.stanzas[index + 1];
            if (index < 0 || !next) return c;
            const stanzas = [...c.stanzas];
            stanzas.splice(index, 2, {
                ...c.stanzas[index],
                bayts: [...c.stanzas[index].bayts, ...next.bayts]
            });
            return { ...c, stanzas };
        }
        case "moveStanza": {
            const from = c.stanzas.findIndex((s) => s.id === a.stanzaId);
            if (from < 0 || from === a.toIndex) return c;
            const stanzas = [...c.stanzas];
            const [moved] = stanzas.splice(from, 1);
            stanzas.splice(clamp(a.toIndex, 0, stanzas.length), 0, moved);
            return { ...c, stanzas };
        }
        case "flattenStanzas": {
            if (!c.hasStanzas) return c;
            const first = c.stanzas[0];
            return {
                hasStanzas: false,
                stanzas: [
                    {
                        id: first ? first.id : newId("s"),
                        description: null,
                        bayts: c.stanzas.flatMap((s) => s.bayts)
                    }
                ]
            };
        }
        default:
            return c;
    }
}

function reducer(state: EditorState, action: Action): EditorState {
    switch (action.type) {
        case "reset":
            return {
                content: action.content,
                past: [],
                future: [],
                coalesceKey: null,
                coalesceAt: 0,
                version: state.version + 1
            };
        case "undo": {
            if (state.past.length === 0) return state;
            return {
                content: state.past[state.past.length - 1],
                past: state.past.slice(0, -1),
                future: [state.content, ...state.future].slice(
                    0,
                    HISTORY_LIMIT
                ),
                coalesceKey: null,
                coalesceAt: 0,
                version: state.version + 1
            };
        }
        case "redo": {
            if (state.future.length === 0) return state;
            return {
                content: state.future[0],
                past: [...state.past, state.content].slice(-HISTORY_LIMIT),
                future: state.future.slice(1),
                coalesceKey: null,
                coalesceAt: 0,
                version: state.version + 1
            };
        }
        default: {
            const next = transform(state.content, action);
            if (next === state.content) return state;
            const now = Date.now();
            const key =
                action.type === "setLine"
                    ? `line:${action.baytId}:${action.lineIndex}`
                    : null;
            const coalesce =
                key !== null &&
                key === state.coalesceKey &&
                now - state.coalesceAt < COALESCE_MS;
            return {
                content: next,
                past: coalesce
                    ? state.past
                    : [...state.past, state.content].slice(-HISTORY_LIMIT),
                future: [],
                coalesceKey: key,
                coalesceAt: now,
                version: state.version + 1
            };
        }
    }
}

export function useEditorStore(initial: () => EditorContent) {
    const [state, dispatch] = useReducer(reducer, undefined, () => ({
        content: initial(),
        past: [],
        future: [],
        coalesceKey: null,
        coalesceAt: 0,
        version: 0
    }));

    // Action creators generate ids up front so callers can focus the new element.
    const actions = useMemo(
        () => ({
            reset: (content: EditorContent) =>
                dispatch({ type: "reset", content }),
            replace: (content: EditorContent) =>
                dispatch({ type: "replace", content }),
            setLine: (baytId: string, lineIndex: number, value: string) =>
                dispatch({ type: "setLine", baytId, lineIndex, value }),
            insertBaytAt: (
                stanzaId: string,
                index: number,
                lines?: string[]
            ) => {
                const bayt = makeBayt(lines);
                dispatch({ type: "insertBaytAt", stanzaId, index, bayt });
                return bayt.id;
            },
            insertBaytAfter: (afterBaytId: string, lines?: string[]) => {
                const bayt = makeBayt(lines);
                dispatch({ type: "insertBaytAfter", afterBaytId, bayt });
                return bayt.id;
            },
            insertBayts: (
                afterBaytId: string,
                bayts: EditorBayt[],
                replaceCurrent: boolean
            ) =>
                dispatch({
                    type: "insertBayts",
                    afterBaytId,
                    bayts,
                    replaceCurrent
                }),
            deleteBayt: (baytId: string) =>
                dispatch({ type: "deleteBayt", baytId }),
            duplicateBayt: (baytId: string) => {
                const id = newId("b");
                dispatch({ type: "duplicateBayt", baytId, newId: id });
                return id;
            },
            splitBayt: (baytId: string, at: number) => {
                const id = newId("b");
                dispatch({ type: "splitBayt", baytId, at, newId: id });
                return id;
            },
            mergeBaytWithNext: (baytId: string) =>
                dispatch({ type: "mergeBaytWithNext", baytId }),
            insertLine: (baytId: string, index: number, value?: string) =>
                dispatch({ type: "insertLine", baytId, index, value }),
            removeLine: (baytId: string, index: number) =>
                dispatch({ type: "removeLine", baytId, index }),
            moveBayt: (baytId: string, toStanzaId: string, toIndex: number) =>
                dispatch({ type: "moveBayt", baytId, toStanzaId, toIndex }),
            moveBaytBy: (baytId: string, delta: -1 | 1) =>
                dispatch({ type: "moveBaytBy", baytId, delta }),
            addStanza: (afterStanzaId: string | null, lines?: string[]) => {
                const bayt = makeBayt(lines);
                const stanza: EditorStanza = {
                    id: newId("s"),
                    description: null,
                    bayts: [bayt]
                };
                dispatch({ type: "addStanza", afterStanzaId, stanza });
                return { stanzaId: stanza.id, baytId: bayt.id };
            },
            splitStanzaAfter: (baytId: string, lines?: string[]) => {
                const bayt = makeBayt(lines);
                dispatch({
                    type: "splitStanzaAfter",
                    baytId,
                    newStanzaId: newId("s"),
                    newBayt: bayt
                });
                return bayt.id;
            },
            removeStanza: (stanzaId: string) =>
                dispatch({ type: "removeStanza", stanzaId }),
            mergeStanzaWithNext: (stanzaId: string) =>
                dispatch({ type: "mergeStanzaWithNext", stanzaId }),
            moveStanza: (stanzaId: string, toIndex: number) =>
                dispatch({ type: "moveStanza", stanzaId, toIndex }),
            flattenStanzas: () => dispatch({ type: "flattenStanzas" }),
            undo: () => dispatch({ type: "undo" }),
            redo: () => dispatch({ type: "redo" })
        }),
        []
    );

    return {
        content: state.content,
        version: state.version,
        canUndo: state.past.length > 0,
        canRedo: state.future.length > 0,
        actions
    };
}

export type EditorStore = ReturnType<typeof useEditorStore>;
export type EditorActions = EditorStore["actions"];
