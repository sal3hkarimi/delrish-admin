"use client";

import {
    createContext,
    useContext,
    type ClipboardEvent,
    type KeyboardEvent
} from "react";
import type { ParseIssue } from "@/lib/api/types";
import type { EditorBayt, EditorStanza } from "./editor-model";
import type { EditorActions } from "./editor-store";

export interface BaytIssues {
    errors: ParseIssue[];
    warnings: ParseIssue[];
}

export interface StructuredEditorContextValue {
    actions: EditorActions;
    showInvisible: boolean;
    issuesByBayt?: ReadonlyMap<string, BaytIssues>;
    flash: { baytId: string; token: number } | null;
    registerLine: (
        baytId: string,
        index: number,
        element: HTMLTextAreaElement | null
    ) => void;
    focusLine: (baytId: string, index: number, caret?: "start" | "end") => void;
    onLineKeyDown: (
        event: KeyboardEvent<HTMLTextAreaElement>,
        bayt: EditorBayt,
        index: number
    ) => void;
    onLinePaste: (
        event: ClipboardEvent<HTMLTextAreaElement>,
        bayt: EditorBayt,
        index: number
    ) => void;
    requestRemoveStanza: (stanza: EditorStanza) => void;
}

export const StructuredEditorContext =
    createContext<StructuredEditorContextValue | null>(null);

export function useStructuredEditor(): StructuredEditorContextValue {
    const value = useContext(StructuredEditorContext);
    if (!value)
        throw new Error(
            "useStructuredEditor must be used inside <StructuredEditor>"
        );
    return value;
}

export const baytDndId = (id: string) => `bayt:${id}`;
export const stanzaDndId = (id: string) => `stanza:${id}`;
export const stanzaDropId = (id: string) => `drop:${id}`;
