import type { PoemFull, PoemSectionRequest } from "@/lib/api/types";
import { toFaDigits } from "@/lib/persian/digits";

export interface EditorBayt {
    id: string;
    /** Hemistichs; never empty (at least one, possibly ''). */
    lines: string[];
}

export interface EditorStanza {
    id: string;
    bayts: EditorBayt[];
    /** Read-only description from the server (no endpoint can set it). */
    description: string | null;
}

export interface EditorContent {
    /** false: a single hidden stanza holds every bayt and stanzaIndex is omitted on save. */
    hasStanzas: boolean;
    stanzas: EditorStanza[];
}

let sequence = 0;

export function newId(prefix: "b" | "s"): string {
    sequence += 1;
    return `${prefix}-${Date.now().toString(36)}-${sequence.toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function emptyLines(count: number): string[] {
    return Array.from({ length: Math.max(1, count) }, () => "");
}

export function makeBayt(lines: string[] = ["", ""]): EditorBayt {
    return { id: newId("b"), lines: lines.length > 0 ? lines : [""] };
}

export function emptyContent(): EditorContent {
    return {
        hasStanzas: false,
        stanzas: [{ id: newId("s"), bayts: [], description: null }]
    };
}

interface RawSection {
    stanzaIndex: number | null;
    lines: string[];
}

/** Groups consecutive sections with the same stanzaIndex into stanzas. */
export function fromSections(
    sections: RawSection[],
    descriptions: Record<number, string | null> = {}
): EditorContent {
    const hasStanzas = sections.some((s) => s.stanzaIndex !== null);
    if (!hasStanzas) {
        return {
            hasStanzas: false,
            stanzas: [
                {
                    id: newId("s"),
                    description: null,
                    bayts: sections.map((s) => makeBayt([...s.lines]))
                }
            ]
        };
    }

    const stanzas: EditorStanza[] = [];
    let currentIndex: number | null = null;
    for (const section of sections) {
        if (stanzas.length === 0 || section.stanzaIndex !== currentIndex) {
            stanzas.push({
                id: newId("s"),
                bayts: [],
                description:
                    section.stanzaIndex !== null
                        ? (descriptions[section.stanzaIndex] ?? null)
                        : null
            });
            currentIndex = section.stanzaIndex;
        }
        stanzas[stanzas.length - 1].bayts.push(makeBayt([...section.lines]));
    }
    return { hasStanzas: true, stanzas };
}

export function fromPoemFull(poem: PoemFull): EditorContent {
    const sections = [...poem.sections]
        .sort((a, b) => a.position - b.position)
        .map((s) => ({
            stanzaIndex: s.stanzaIndex,
            lines: [...s.lines]
                .sort((a, b) => a.position - b.position)
                .map((l) => l.content)
        }));
    const descriptions = Object.fromEntries(
        poem.stanzas.map((s) => [s.index, s.description])
    );
    return fromSections(sections, descriptions);
}

const STANZA_LINE = /^\s*-{3,}\s*$/;

/** Local parser used for multi-line paste: blank line = new bayt, a line of dashes = new stanza. */
export function parseTextLocally(text: string): EditorContent {
    const lines = text.replace(/\r\n?/g, "\n").split("\n");
    const blocks: string[][][] = [[]];
    let current: string[] = [];
    const flush = () => {
        if (current.length > 0) {
            blocks[blocks.length - 1].push(current);
            current = [];
        }
    };
    for (const raw of lines) {
        const line = raw.trim();
        if (STANZA_LINE.test(line)) {
            flush();
            blocks.push([]);
        } else if (line === "") {
            flush();
        } else {
            current.push(line);
        }
    }
    flush();

    const filled = blocks.filter((b) => b.length > 0);
    if (filled.length === 0) return emptyContent();
    return {
        hasStanzas: filled.length > 1,
        stanzas: filled.map((bayts) => ({
            id: newId("s"),
            description: null,
            bayts: bayts.map((l) => makeBayt(l))
        }))
    };
}

export interface SerializedContent {
    /** Canonical text: "\n" between hemistichs, "\n\n" between bayts, "\n\n---\n\n" between stanzas. */
    text: string;
    sections: PoemSectionRequest[];
    /** baytIds[i] = local id of server bayt number i + 1 (used to map parse issues). */
    baytIds: string[];
}

/** Drops empty hemistichs, empty bayts and empty stanzas; trims hemistich edges. */
export function serializeContent(content: EditorContent): SerializedContent {
    const sections: PoemSectionRequest[] = [];
    const baytIds: string[] = [];
    const stanzaTexts: string[] = [];
    let stanzaCounter = 0;

    for (const stanza of content.stanzas) {
        const bayts = stanza.bayts
            .map((b) => ({
                id: b.id,
                lines: b.lines.map((l) => l.trim()).filter((l) => l.length > 0)
            }))
            .filter((b) => b.lines.length > 0);
        if (bayts.length === 0) continue;
        const index = stanzaCounter;
        stanzaCounter += 1;
        for (const bayt of bayts) {
            sections.push(
                content.hasStanzas
                    ? { stanzaIndex: index, lines: bayt.lines }
                    : { lines: bayt.lines }
            );
            baytIds.push(bayt.id);
        }
        stanzaTexts.push(bayts.map((b) => b.lines.join("\n")).join("\n\n"));
    }

    return {
        text: stanzaTexts.join(content.hasStanzas ? "\n\n---\n\n" : "\n\n"),
        sections,
        baytIds
    };
}

/** Stable comparison key for dirty tracking. */
export function contentKey(content: EditorContent): string {
    return JSON.stringify(serializeContent(content).sections);
}

export interface ContentStats {
    stanzas: number;
    bayts: number;
    hemistichs: number;
}

export function contentStats(content: EditorContent): ContentStats {
    const { sections } = serializeContent(content);
    return {
        stanzas: content.hasStanzas
            ? new Set(sections.map((s) => s.stanzaIndex)).size
            : 0,
        bayts: sections.length,
        hemistichs: sections.reduce((sum, s) => sum + s.lines.length, 0)
    };
}

export interface BaytEntry {
    bayt: EditorBayt;
    stanzaId: string;
    stanzaIndex: number;
    baytIndex: number;
    /** 1-based number across the whole editor (empty bayts included). */
    number: number;
}

export function listBayts(content: EditorContent): BaytEntry[] {
    const out: BaytEntry[] = [];
    content.stanzas.forEach((stanza, stanzaIndex) =>
        stanza.bayts.forEach((bayt, baytIndex) =>
            out.push({
                bayt,
                stanzaId: stanza.id,
                stanzaIndex,
                baytIndex,
                number: out.length + 1
            })
        )
    );
    return out;
}

export function locateBayt(
    content: EditorContent,
    baytId: string
): { stanzaIndex: number; baytIndex: number } | null {
    for (let si = 0; si < content.stanzas.length; si += 1) {
        const bi = content.stanzas[si].bayts.findIndex((b) => b.id === baytId);
        if (bi >= 0) return { stanzaIndex: si, baytIndex: bi };
    }
    return null;
}

export function isContentEmpty(content: EditorContent): boolean {
    return content.stanzas.every((s) => s.bayts.length === 0);
}

export interface LineRef {
    baytId: string;
    lineIndex: number;
    baytNumber: number;
}

/** All hemistichs in order, for find/replace and normalization. */
export function flattenLines(content: EditorContent): {
    segments: string[];
    refs: LineRef[];
} {
    const segments: string[] = [];
    const refs: LineRef[] = [];
    for (const entry of listBayts(content)) {
        entry.bayt.lines.forEach((line, lineIndex) => {
            segments.push(line);
            refs.push({
                baytId: entry.bayt.id,
                lineIndex,
                baytNumber: entry.number
            });
        });
    }
    return { segments, refs };
}

/** Inverse of flattenLines (same order and count). */
export function applyLines(
    content: EditorContent,
    segments: string[]
): EditorContent {
    let cursor = 0;
    return {
        ...content,
        stanzas: content.stanzas.map((stanza) => ({
            ...stanza,
            bayts: stanza.bayts.map((bayt) => ({
                ...bayt,
                lines: bayt.lines.map((line) => {
                    const next = segments[cursor] ?? line;
                    cursor += 1;
                    return next;
                })
            }))
        }))
    };
}

export function describeLineRef(ref: LineRef): string {
    return `بیت ${toFaDigits(ref.baytNumber)}، مصرع ${toFaDigits(ref.lineIndex + 1)}`;
}
