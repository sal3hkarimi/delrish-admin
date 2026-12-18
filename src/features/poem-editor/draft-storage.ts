import type { PoemMetaValues } from "@/lib/schemas/poem";
import { emptyContent, newId, type EditorContent } from "./editor-model";
import type { RawState } from "./raw-editor";

export interface PoemDraft {
    version: 1;
    savedAt: number;
    mode: "structured" | "raw";
    meta: PoemMetaValues;
    content: {
        hasStanzas: boolean;
        stanzas: { description: string | null; bayts: string[][] }[];
    };
    raw: RawState | null;
}

const PREFIX = "pd:poem-draft:";
const keyFor = (id: string) => `${PREFIX}${id}`;

/** id is the poem id, or "new" for an unsaved poem. */
export function loadDraft(id: string): PoemDraft | null {
    try {
        const raw = window.localStorage.getItem(keyFor(id));
        if (!raw) return null;
        const parsed = JSON.parse(raw) as Partial<PoemDraft>;
        if (
            parsed.version !== 1 ||
            typeof parsed.savedAt !== "number" ||
            !parsed.meta ||
            !parsed.content
        )
            return null;
        return parsed as PoemDraft;
    } catch {
        return null;
    }
}

export function saveDraft(id: string, draft: PoemDraft): void {
    try {
        window.localStorage.setItem(keyFor(id), JSON.stringify(draft));
    } catch {
        /* quota exceeded or storage disabled */
    }
}

export function clearDraft(id: string): void {
    try {
        window.localStorage.removeItem(keyFor(id));
    } catch {
        /* storage disabled */
    }
}

export function contentToDraft(content: EditorContent): PoemDraft["content"] {
    return {
        hasStanzas: content.hasStanzas,
        stanzas: content.stanzas.map((s) => ({
            description: s.description,
            bayts: s.bayts.map((b) => [...b.lines])
        }))
    };
}

export function draftToContent(draft: PoemDraft): EditorContent {
    if (draft.content.stanzas.length === 0) return emptyContent();
    return {
        hasStanzas: draft.content.hasStanzas,
        stanzas: draft.content.stanzas.map((s) => ({
            id: newId("s"),
            description: s.description ?? null,
            bayts: s.bayts.map((lines) => ({
                id: newId("b"),
                lines: lines.length > 0 ? lines : [""]
            }))
        }))
    };
}
