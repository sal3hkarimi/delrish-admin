"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
    Eye,
    FileText,
    History,
    Maximize2,
    Minimize2,
    Rows3,
    Save,
    X
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState
} from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/page-header";
import {
    usePublishSaveStatus,
    type SaveStatus
} from "@/components/layout/save-status-context";
import { SaveStatusIndicator } from "@/components/layout/save-status-indicator";
import { FormPageError } from "@/components/shared/page-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Kbd } from "@/components/ui/kbd";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { isApiRequestError } from "@/lib/api/client";
import { handleFormError, notifyError } from "@/lib/api/notify";
import {
    parsePoemText,
    useCreatePoem,
    usePoemFull,
    usePoemParse,
    useReplacePoemContent,
    useReplacePoemContentText,
    useUpdatePoemMeta,
    type CreatePoemInput
} from "@/lib/api/poems";
import type {
    ParseIssue,
    ParseResult,
    Poem,
    PoemFull,
    PoemSectionRequest,
    PoemTextSourceRequest
} from "@/lib/api/types";
import { formatRelativeFa } from "@/lib/date/jalali";
import { formatFaNumber, toFaDigits } from "@/lib/persian/digits";
import {
    POEM_META_FIELDS,
    poemMetaCreateFields,
    poemMetaDefaults,
    poemMetaSchema,
    poemMetaUpdatePayload,
    type PoemMetaValues
} from "@/lib/schemas/poem";
import { cn } from "@/lib/utils";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { ContentNormalizeDialog } from "./content-normalize-dialog";
import { DiffDialog, type DiffBayt } from "./diff-dialog";
import {
    clearDraft,
    contentToDraft,
    draftToContent,
    loadDraft,
    saveDraft,
    type PoemDraft
} from "./draft-storage";
import {
    applyLines,
    contentKey,
    contentStats,
    describeLineRef,
    emptyContent,
    flattenLines,
    fromPoemFull,
    fromSections,
    parseTextLocally,
    serializeContent,
    type EditorContent
} from "./editor-model";
import { useEditorStore } from "./editor-store";
import { FindReplaceDialog } from "./find-replace-dialog";
import { IssuesPanel } from "./issues-panel";
import { MetadataPanel } from "./metadata-panel";
import { RawEditor, rawSource, type RawState } from "./raw-editor";
import { ShortcutsDialog } from "./shortcuts-dialog";
import {
    StructuredEditor,
    type StructuredEditorHandle
} from "./structured-editor";
import type { BaytIssues } from "./structured-context";
import { TextToolbar, TextToolsProvider } from "./text-tools";
import { useUnsavedGuard } from "./use-unsaved-guard";

type EditorMode = "structured" | "raw";

type SavePlan = {
    metaDirty: boolean;
    content:
        | null
        | { kind: "sections"; sections: PoemSectionRequest[] }
        | { kind: "text"; source: PoemTextSourceRequest };
};

const AUTOSAVE_MS = 4000;

function isTypingTarget(target: EventTarget | null): boolean {
    return (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
            ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
    );
}

function toDiffBayts(sections: { lines: string[] }[]): DiffBayt[] {
    return sections.map((s) => ({ lines: s.lines }));
}

/* ------------------------------------------------------------------ */

export function PoemEditor({ poemId }: { poemId?: string }) {
    const full = usePoemFull(poemId);

    if (poemId && full.isPending) return <EditorSkeleton />;
    if (poemId && full.isError) {
        return (
            <FormPageError
                error={full.error}
                onRetry={() => void full.refetch()}
                notFoundTitle="این شعر پیدا نشد"
                backHref="/poems"
                backLabel="بازگشت به اشعار"
            />
        );
    }
    return (
        <PoemEditorWorkspace key={poemId ?? "new"} poem={full.data ?? null} />
    );
}

function EditorSkeleton() {
    return (
        <div
            className="space-y-6"
            aria-busy="true"
            aria-label="در حال بارگذاری ویرایشگر"
        >
            <div className="space-y-3">
                <Skeleton className="h-3 w-48" />
                <Skeleton className="h-8 w-72" />
            </div>
            <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
                <div className="space-y-3">
                    <Skeleton className="h-10 w-full" />
                    {Array.from({ length: 6 }, (_, i) => (
                        <div key={i} className="grid grid-cols-2 gap-3">
                            <Skeleton className="h-11" />
                            <Skeleton className="h-11" />
                        </div>
                    ))}
                </div>
                <Skeleton className="h-96" />
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ */

function PoemEditorWorkspace({ poem }: { poem: PoemFull | null }) {
    const router = useRouter();
    const isNew = poem === null;
    const draftId = poem?.id ?? "new";

    const stanzaDescriptions = useMemo(
        () =>
            poem
                ? Object.fromEntries(
                      poem.stanzas.map((s) => [s.index, s.description])
                  )
                : {},
        [poem]
    );

    /* ---------- server baselines ---------- */
    const [serverPoem, setServerPoem] = useState<Poem | null>(poem);
    const [serverText, setServerText] = useState(poem?.text ?? "");
    const [baselineContent, setBaselineContent] = useState<EditorContent>(() =>
        poem ? fromPoemFull(poem) : emptyContent()
    );
    const baselineKey = useMemo(
        () => contentKey(baselineContent),
        [baselineContent]
    );

    /* ---------- local state ---------- */
    const store = useEditorStore(() =>
        poem ? fromPoemFull(poem) : emptyContent()
    );
    const form = useForm<PoemMetaValues>({
        resolver: zodResolver(poemMetaSchema),
        defaultValues: poemMetaDefaults(poem)
    });

    const [mode, setMode] = useState<EditorMode>("structured");
    const [raw, setRaw] = useState<RawState>({
        text: poem?.text ?? "",
        layout: "auto",
        linesPerSection: 2
    });
    const [rawEntry, setRawEntry] = useState<RawState | null>(null);
    const [showInvisible, setShowInvisible] = useState(false);
    const [sideTab, setSideTab] = useState<"meta" | "issues">("meta");
    const [findOpen, setFindOpen] = useState(false);
    const [normalizeOpen, setNormalizeOpen] = useState(false);
    const [shortcutsOpen, setShortcutsOpen] = useState(false);
    const [focusMode, setFocusMode] = useState(false);
    const [saving, setSaving] = useState(false);
    const [validating, setValidating] = useState(false);
    const [switching, setSwitching] = useState(false);
    const [saveError, setSaveError] = useState(false);
    const [skipDiff, setSkipDiff] = useState(false);
    const [diffState, setDiffState] = useState<{
        before: DiffBayt[];
        after: DiffBayt[];
        plan: SavePlan;
    } | null>(null);
    const [rawReveal, setRawReveal] = useState<{
        section: number;
        token: number;
    } | null>(null);
    const [draftOffer, setDraftOffer] = useState<PoemDraft | null>(null);
    const [draftChecked, setDraftChecked] = useState(false);

    const structuredRef = useRef<StructuredEditorHandle>(null);
    const rawTextareaRef = useRef<HTMLTextAreaElement>(null);

    const createPoem = useCreatePoem();
    const updateMeta = useUpdatePoemMeta(poem?.id ?? "");
    const replaceSections = useReplacePoemContent(poem?.id ?? "");
    const replaceText = useReplacePoemContentText(poem?.id ?? "");

    /* ---------- dirty tracking ---------- */
    const serialized = useMemo(
        () => serializeContent(store.content),
        [store.content]
    );
    const structuredDirty = JSON.stringify(serialized.sections) !== baselineKey;
    const rawTouched =
        mode === "raw" &&
        rawEntry !== null &&
        (raw.text !== rawEntry.text ||
            raw.layout !== rawEntry.layout ||
            (raw.layout === "paired" &&
                raw.linesPerSection !== rawEntry.linesPerSection));
    const contentDirty = rawTouched || structuredDirty;
    const metaDirty = form.formState.isDirty;
    const dirty = contentDirty || metaDirty;

    useUnsavedGuard(dirty);

    /* ---------- live parse (debounced, stale requests aborted) ---------- */
    const parseInput = useMemo<{
        source: PoemTextSourceRequest;
        baytIds: string[] | null;
    } | null>(() => {
        if (mode === "raw")
            return raw.text.trim()
                ? { source: rawSource(raw), baytIds: null }
                : null;
        return serialized.text.trim()
            ? {
                  source: { text: serialized.text, layout: "blank-line" },
                  baytIds: serialized.baytIds
              }
            : null;
    }, [mode, raw, serialized]);
    const debouncedInput = useDebouncedValue(parseInput, 500);
    const parse = usePoemParse(debouncedInput?.source ?? null);
    const parseIsCurrent =
        parseInput !== null &&
        debouncedInput === parseInput &&
        parse.isSuccess &&
        !parse.isPlaceholderData;
    const parseData: ParseResult | undefined = parseInput
        ? parse.data
        : undefined;

    const issuesByBayt = useMemo(() => {
        if (
            mode !== "structured" ||
            !parse.data ||
            parse.isPlaceholderData ||
            !debouncedInput?.baytIds
        )
            return undefined;
        const ids = debouncedInput.baytIds;
        const map = new Map<string, BaytIssues>();
        const add = (issue: ParseIssue, kind: keyof BaytIssues) => {
            const id = ids[issue.section - 1];
            if (!id) return;
            const entry = map.get(id) ?? { errors: [], warnings: [] };
            entry[kind].push(issue);
            map.set(id, entry);
        };
        parse.data.errors.forEach((i) => add(i, "errors"));
        parse.data.warnings.forEach((i) => add(i, "warnings"));
        return map;
    }, [mode, parse.data, parse.isPlaceholderData, debouncedInput]);

    const stats = useMemo(() => {
        if (mode === "raw") {
            if (parseIsCurrent && parse.data) {
                return {
                    stanzas: parse.data.stats.stanzas,
                    bayts: parse.data.stats.sections,
                    hemistichs: parse.data.stats.lines
                };
            }
            return contentStats(parseTextLocally(raw.text));
        }
        return contentStats(store.content);
    }, [mode, parseIsCurrent, parse.data, raw.text, store.content]);

    const errorCount = parseData?.errors.length ?? 0;
    const warningCount = parseData?.warnings.length ?? 0;

    /* ---------- refs to latest values (for async flows and timers) ---------- */
    const versionRef = useRef(store.version);
    const rawRef = useRef(raw);
    useLayoutEffect(() => {
        versionRef.current = store.version;
        rawRef.current = raw;
    });

    /* ---------- mode switching ---------- */
    const toRaw = () => {
        if (mode === "raw") return;
        const text =
            structuredDirty || !serverText ? serialized.text : serverText;
        const next: RawState = { ...raw, text };
        setRaw(next);
        setRawEntry(next);
        setMode("raw");
    };

    const toStructured = async () => {
        if (mode === "structured" || switching) return;
        if (!rawTouched) {
            setMode("structured");
            setRawEntry(null);
            return;
        }
        if (!raw.text.trim()) {
            store.actions.replace(emptyContent());
            setMode("structured");
            setRawEntry(null);
            return;
        }
        let result: ParseResult | undefined = parseIsCurrent
            ? parse.data
            : undefined;
        if (!result) {
            setSwitching(true);
            try {
                result = await parsePoemText(rawSource(raw));
            } catch (error) {
                notifyError(error, { title: "تبدیل متن به ساختار انجام نشد." });
                return;
            } finally {
                setSwitching(false);
            }
        }
        if (result.structure.sections.length === 0) {
            toast.error(
                "ساختاری از این متن به دست نیامد؛ متن و چیدمان را بررسی کنید."
            );
            return;
        }
        store.actions.replace(
            fromSections(result.structure.sections, stanzaDescriptions)
        );
        setMode("structured");
        setRawEntry(null);
        if (result.errors.length > 0) {
            toast.warning(
                `متن ${toFaDigits(result.errors.length)} خطا دارد؛ فهرست آن در پنل «بررسی متن» است.`
            );
        }
    };

    /* ---------- saving ---------- */
    const performSave = async (plan: SavePlan) => {
        setSaving(true);
        setSaveError(false);
        const versionAtStart = versionRef.current;
        const rawAtStart = rawRef.current;
        const meta = form.getValues();

        try {
            if (isNew) {
                const fields = poemMetaCreateFields(meta);
                const input: CreatePoemInput =
                    plan.content?.kind === "text"
                        ? {
                              kind: "text",
                              body: { ...fields, ...plan.content.source }
                          }
                        : {
                              kind: "sections",
                              body: {
                                  ...fields,
                                  ...(plan.content &&
                                  plan.content.kind === "sections" &&
                                  plan.content.sections.length > 0
                                      ? { sections: plan.content.sections }
                                      : {})
                              }
                          };
                let id: string | null;
                try {
                    id = await createPoem.mutateAsync(input);
                } catch (error) {
                    setSaveError(true);
                    if (
                        isApiRequestError(error) &&
                        error.kind === "validation"
                    ) {
                        setSideTab("meta");
                        handleFormError(error, form.setError, POEM_META_FIELDS);
                    } else {
                        notifyError(error, {
                            title: "ساختن شعر انجام نشد.",
                            retry: save
                        });
                    }
                    return;
                }
                clearDraft("new");
                if (id) {
                    toast.success("شعر ساخته شد.");
                    router.replace(`/poems/${id}/edit`);
                } else {
                    toast.warning(
                        "شعر ساخته شد، ولی شناسهٔ آن پیدا نشد؛ آن را از فهرست اشعار باز کنید."
                    );
                    router.replace("/poems");
                }
                return;
            }

            // Existing poem: metadata first, then content.
            if (plan.metaDirty && serverPoem) {
                const body = poemMetaUpdatePayload(meta, serverPoem);
                if (Object.keys(body).length > 0) {
                    try {
                        const updated = await updateMeta.mutateAsync(body);
                        const next: Poem = updated
                            ? { ...serverPoem, ...updated }
                            : { ...serverPoem, ...body };
                        setServerPoem(next);
                        form.reset(updated ? poemMetaDefaults(next) : meta);
                    } catch (error) {
                        setSaveError(true);
                        setSideTab("meta");
                        handleFormError(
                            error,
                            form.setError,
                            POEM_META_FIELDS,
                            { retry: save }
                        );
                        return;
                    }
                } else {
                    form.reset(meta);
                }
            }

            if (plan.content) {
                let full: PoemFull;
                try {
                    full =
                        plan.content.kind === "text"
                            ? await replaceText.mutateAsync(plan.content.source)
                            : await replaceSections.mutateAsync({
                                  sections: plan.content.sections
                              });
                } catch (error) {
                    setSaveError(true);
                    notifyError(error, {
                        title: "ذخیرهٔ متن شعر انجام نشد.",
                        retry: save
                    });
                    return;
                }
                const saved = fromPoemFull(full);
                setBaselineContent(saved);
                setServerText(full.text);
                setServerPoem((prev) => (prev ? { ...prev, ...full } : full));
                // Replace local state with the server's version, unless the user kept typing during the save.
                if (versionRef.current === versionAtStart)
                    store.actions.reset(fromPoemFull(full));
                if (mode === "raw" && rawRef.current === rawAtStart) {
                    const next: RawState = {
                        text: full.text,
                        layout: "auto",
                        linesPerSection: rawAtStart.linesPerSection
                    };
                    setRaw(next);
                    setRawEntry(next);
                }
            }

            clearDraft(draftId);
            toast.success("تغییرات ذخیره شد.");
        } finally {
            setSaving(false);
        }
    };

    const startSave = async () => {
        if (saving || validating || diffState) return;

        const metaValid = await form.trigger();
        if (!metaValid) {
            setSideTab("meta");
            toast.error(
                "مشخصات شعر کامل نیست؛ خطاهای پنل «مشخصات» را برطرف کنید."
            );
            return;
        }
        if (!isNew && !dirty) {
            toast.info("تغییری برای ذخیره وجود ندارد.");
            return;
        }

        const plan: SavePlan = { metaDirty, content: null };
        let after: DiffBayt[] = [];

        if (isNew || contentDirty) {
            const useText =
                mode === "raw" &&
                (rawTouched || isNew) &&
                raw.text.trim().length > 0;
            const source: PoemTextSourceRequest | null = useText
                ? rawSource(raw)
                : serialized.text.trim()
                  ? { text: serialized.text, layout: "blank-line" }
                  : null;

            if (source) {
                let result: ParseResult;
                setValidating(true);
                try {
                    result = await parsePoemText(source);
                } catch (error) {
                    notifyError(error, {
                        title: "بررسی متن شعر پیش از ذخیره انجام نشد.",
                        retry: save
                    });
                    return;
                } finally {
                    setValidating(false);
                }
                if (result.errors.length > 0) {
                    setSideTab("issues");
                    toast.error(
                        `متن شعر ${toFaDigits(result.errors.length)} خطا دارد و تا رفع آن‌ها ذخیره نمی‌شود.`,
                        {
                            description:
                                "فهرست خطاها در پنل «بررسی متن» است؛ روی هر خطا بزنید تا به بیت مربوط بروید."
                        }
                    );
                    return;
                }
                plan.content = useText
                    ? { kind: "text", source }
                    : { kind: "sections", sections: serialized.sections };
                after = useText
                    ? toDiffBayts(result.structure.sections)
                    : toDiffBayts(serialized.sections);
            } else {
                plan.content = { kind: "sections", sections: [] };
                after = [];
            }
        }

        if (plan.content && !isNew && !skipDiff) {
            setDiffState({
                before: toDiffBayts(serializeContent(baselineContent).sections),
                after,
                plan
            });
            return;
        }
        await performSave(plan);
    };

    const startSaveRef = useRef(startSave);
    useLayoutEffect(() => {
        startSaveRef.current = startSave;
    });
    const save = useCallback(() => {
        void startSaveRef.current();
    }, []);

    const status: SaveStatus =
        saving || validating
            ? "saving"
            : saveError && dirty
              ? "error"
              : dirty
                ? "dirty"
                : isNew
                  ? "idle"
                  : "saved";
    usePublishSaveStatus(status, status === "error" ? save : undefined);

    /* ---------- local draft ---------- */
    useEffect(() => {
        const draft = loadDraft(draftId);
        if (draft) {
            const serverTime = poem ? Date.parse(poem.updatedAt) : 0;
            const differs =
                contentKey(draftToContent(draft)) !== baselineKey ||
                JSON.stringify(draft.meta) !==
                    JSON.stringify(poemMetaDefaults(poem)) ||
                (draft.mode === "raw" &&
                    draft.raw !== null &&
                    draft.raw.text !== (poem?.text ?? ""));
            if (differs && draft.savedAt > serverTime) setDraftOffer(draft);
            else clearDraft(draftId);
        }
        setDraftChecked(true);
        // Only on mount: compare against the version that was just loaded.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const latestRef = useRef({ dirty, build: (): PoemDraft | null => null });
    useLayoutEffect(() => {
        latestRef.current = {
            dirty,
            build: () => ({
                version: 1,
                savedAt: Date.now(),
                mode,
                meta: form.getValues(),
                content: contentToDraft(store.content),
                raw: mode === "raw" ? raw : null
            })
        };
    });

    useEffect(() => {
        if (!draftChecked || draftOffer) return;
        const timer = setInterval(() => {
            const { dirty: isDirtyNow, build } = latestRef.current;
            if (isDirtyNow) {
                const draft = build();
                if (draft) saveDraft(draftId, draft);
            } else {
                clearDraft(draftId);
            }
        }, AUTOSAVE_MS);
        return () => clearInterval(timer);
    }, [draftChecked, draftOffer, draftId]);

    const restoreDraft = () => {
        const draft = draftOffer;
        if (!draft) return;
        store.actions.replace(draftToContent(draft));
        form.reset(draft.meta, { keepDefaultValues: true });
        if (draft.mode === "raw" && draft.raw) {
            setRaw(draft.raw);
            setRawEntry({
                text: serverText,
                layout: "auto",
                linesPerSection: draft.raw.linesPerSection
            });
            setMode("raw");
        }
        setDraftOffer(null);
        toast.success("پیش‌نویس بازیابی شد؛ برای ماندگاری آن را ذخیره کنید.");
    };

    const discardDraft = () => {
        clearDraft(draftId);
        setDraftOffer(null);
    };

    /* ---------- issues navigation ---------- */
    const onSelectIssue = (issue: ParseIssue) => {
        if (mode === "structured") {
            const id = debouncedInput?.baytIds?.[issue.section - 1];
            if (id) structuredRef.current?.revealBayt(id);
            else
                toast.info(
                    "این بیت دیگر وجود ندارد؛ بررسی متن به‌زودی به‌روز می‌شود."
                );
            return;
        }
        setRawReveal({ section: issue.section, token: Date.now() });
    };

    /* ---------- find/replace and normalize targets ---------- */
    const structuredLines = useMemo(
        () => flattenLines(store.content),
        [store.content]
    );
    const rawLines = useMemo(() => raw.text.split("\n"), [raw.text]);
    const segments =
        mode === "structured" ? structuredLines.segments : rawLines;

    const applySegments = (next: string[]) => {
        if (mode === "structured")
            store.actions.replace(applyLines(store.content, next));
        else setRaw((prev) => ({ ...prev, text: next.join("\n") }));
    };

    const describeSegment = (index: number) =>
        mode === "structured"
            ? describeLineRef(structuredLines.refs[index])
            : `خط ${toFaDigits(index + 1)}`;

    const revealSegment = (index: number, start: number, end: number) => {
        setFindOpen(false);
        requestAnimationFrame(() => {
            if (mode === "structured") {
                const ref = structuredLines.refs[index];
                if (ref) structuredRef.current?.revealBayt(ref.baytId);
                return;
            }
            const textarea = rawTextareaRef.current;
            if (!textarea) return;
            const offset = rawLines
                .slice(0, index)
                .reduce((sum, line) => sum + line.length + 1, 0);
            textarea.focus();
            textarea.setSelectionRange(offset + start, offset + end);
        });
    };

    /* ---------- keyboard ---------- */
    const exitFocusMode = useCallback(() => {
        setFocusMode(false);
        if (document.fullscreenElement)
            void document.exitFullscreen().catch(() => undefined);
    }, []);

    const toggleFocusMode = () => {
        if (focusMode) {
            exitFocusMode();
            return;
        }
        setFocusMode(true);
        if (document.fullscreenEnabled && !document.fullscreenElement) {
            void document.documentElement
                .requestFullscreen()
                .catch(() => undefined);
        }
    };

    useEffect(() => {
        const onFullscreenChange = () => {
            if (!document.fullscreenElement) setFocusMode(false);
        };
        document.addEventListener("fullscreenchange", onFullscreenChange);
        return () => {
            document.removeEventListener(
                "fullscreenchange",
                onFullscreenChange
            );
            if (document.fullscreenElement)
                void document.exitFullscreen().catch(() => undefined);
        };
    }, []);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const mod = event.ctrlKey || event.metaKey;
            if (mod && !event.altKey && event.code === "KeyS") {
                event.preventDefault();
                save();
                return;
            }
            if (mod && !event.altKey && event.code === "KeyH") {
                event.preventDefault();
                setFindOpen(true);
                return;
            }
            if (
                (event.key === "?" || event.key === "؟") &&
                !mod &&
                !isTypingTarget(event.target)
            ) {
                event.preventDefault();
                setShortcutsOpen(true);
                return;
            }
            if (
                event.key === "Escape" &&
                focusMode &&
                !document.querySelector(
                    '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]'
                )
            ) {
                exitFocusMode();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [save, focusMode, exitFocusMode]);

    /* ---------- render ---------- */
    const title = form.watch("title");
    const busy = saving || validating;

    const saveButton = (
        <SimpleTooltip
            label={
                <span className="flex items-center gap-1.5">
                    ذخیره <Kbd>Ctrl S</Kbd>
                </span>
            }
        >
            <Button onClick={save} disabled={busy}>
                {busy ? <Spinner /> : <Save />}
                {validating
                    ? "در حال بررسی…"
                    : saving
                      ? "در حال ذخیره…"
                      : isNew
                        ? "ساختن شعر"
                        : "ذخیره"}
            </Button>
        </SimpleTooltip>
    );

    const focusButton = (
        <Button
            variant="outline"
            onClick={toggleFocusMode}
            aria-pressed={focusMode}
        >
            {focusMode ? <Minimize2 /> : <Maximize2 />}
            {focusMode ? "خروج از حالت تمرکز" : "حالت تمرکز"}
        </Button>
    );

    return (
        <TextToolsProvider>
            <div
                className={cn(
                    focusMode &&
                        "fixed inset-0 z-40 overflow-y-auto bg-background bg-manuscript px-4 py-4 sm:px-8"
                )}
            >
                {focusMode ? (
                    <div className="sticky top-0 z-10 -mx-4 mb-4 flex flex-wrap items-center gap-3 border-b bg-background/90 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8">
                        <h1 className="min-w-0 flex-1 truncate text-lg font-bold">
                            {title || (isNew ? "شعر تازه" : "بی‌عنوان")}
                        </h1>
                        <SaveStatusIndicator />
                        {saveButton}
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={exitFocusMode}
                            aria-label="خروج از حالت تمرکز"
                        >
                            <X />
                        </Button>
                    </div>
                ) : (
                    <PageHeader
                        title={
                            isNew
                                ? "شعر تازه"
                                : `ویرایش: ${title || poem?.title || ""}`
                        }
                        description={
                            isNew
                                ? "مشخصات را در پنل کناری کامل کنید و متن را بیت‌به‌بیت بنویسید یا یک‌جا بچسبانید."
                                : undefined
                        }
                        breadcrumbs={[
                            { label: "اشعار", href: "/poems" },
                            {
                                label: isNew
                                    ? "شعر تازه"
                                    : poem?.title || "ویرایش"
                            }
                        ]}
                        actions={
                            <>
                                {!isNew && poem ? (
                                    <Button asChild variant="outline">
                                        <Link href={`/poems/${poem.id}`}>
                                            <Eye />
                                            پیش‌نمایش
                                        </Link>
                                    </Button>
                                ) : null}
                                {focusButton}
                                {saveButton}
                            </>
                        }
                    />
                )}

                {draftOffer ? (
                    <div
                        role="status"
                        className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-gold/40 bg-gold/10 p-3 text-sm"
                    >
                        <History
                            className="size-5 shrink-0 text-gold-foreground"
                            aria-hidden
                        />
                        <p className="flex-1 leading-6">
                            پیش‌نویس ذخیره‌نشده‌ای از{" "}
                            {formatRelativeFa(draftOffer.savedAt)} در این مرورگر
                            پیدا شد که با نسخهٔ سرور فرق دارد.
                        </p>
                        <Button size="sm" onClick={restoreDraft}>
                            بازیابی پیش‌نویس
                        </Button>
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={discardDraft}
                        >
                            نادیده گرفتن
                        </Button>
                    </div>
                ) : null}

                <div
                    className={cn(
                        "grid gap-6",
                        !focusMode && "xl:grid-cols-[minmax(0,1fr)_22rem]"
                    )}
                >
                    <div className="min-w-0 space-y-4">
                        <div className="flex flex-wrap items-center gap-3">
                            <Tabs
                                value={mode}
                                onValueChange={(value) => {
                                    if (value === "raw") toRaw();
                                    else void toStructured();
                                }}
                            >
                                <TabsList aria-label="حالت ویرایش">
                                    <TabsTrigger
                                        value="structured"
                                        disabled={switching}
                                    >
                                        {switching ? (
                                            <Spinner className="size-4" />
                                        ) : (
                                            <Rows3 />
                                        )}
                                        ساختاریافته
                                    </TabsTrigger>
                                    <TabsTrigger value="raw">
                                        <FileText />
                                        متن خام
                                    </TabsTrigger>
                                </TabsList>
                            </Tabs>
                            <p className="text-xs text-muted-foreground">
                                {mode === "structured"
                                    ? "بیت‌به‌بیت بنویسید؛ دستگیرهٔ کنار هر بیت برای جابه‌جایی است."
                                    : "متن کامل را بنویسید یا بچسبانید؛ پیش‌نمایش با تحلیل سرور به‌روز می‌شود."}
                            </p>
                        </div>

                        <TextToolbar
                            showInvisible={showInvisible}
                            onShowInvisibleChange={setShowInvisible}
                            onNormalize={() => setNormalizeOpen(true)}
                            onFindReplace={() => setFindOpen(true)}
                            onShortcuts={() => setShortcutsOpen(true)}
                            extra={
                                focusMode &&
                                (errorCount > 0 || warningCount > 0) ? (
                                    <Badge
                                        variant={
                                            errorCount > 0
                                                ? "destructive"
                                                : "warning"
                                        }
                                    >
                                        {errorCount > 0
                                            ? `${toFaDigits(errorCount)} خطا`
                                            : `${toFaDigits(warningCount)} هشدار`}
                                    </Badge>
                                ) : undefined
                            }
                        />

                        {mode === "structured" ? (
                            <StructuredEditor
                                ref={structuredRef}
                                store={store}
                                showInvisible={showInvisible}
                                issuesByBayt={issuesByBayt}
                            />
                        ) : (
                            <RawEditor
                                value={raw}
                                onChange={setRaw}
                                showInvisible={showInvisible}
                                textareaRef={rawTextareaRef}
                                reveal={rawReveal}
                                parse={{
                                    data: parseData,
                                    isCurrent: parseIsCurrent,
                                    isFetching: parse.isFetching,
                                    error: parse.error,
                                    onRetry: () => void parse.refetch()
                                }}
                            />
                        )}
                    </div>

                    {!focusMode ? (
                        <aside className="space-y-4 xl:sticky xl:top-20 xl:max-h-[calc(100dvh-6rem)] xl:overflow-y-auto xl:pe-1 scrollbar-thin">
                            <Card>
                                <CardContent className="grid grid-cols-3 gap-2 p-4 text-center">
                                    {(
                                        [
                                            ["بند", stats.stanzas],
                                            ["بیت", stats.bayts],
                                            ["مصرع", stats.hemistichs]
                                        ] as const
                                    ).map(([label, value]) => (
                                        <div
                                            key={label}
                                            className="rounded-lg bg-muted/50 py-2"
                                        >
                                            <p className="text-xl font-bold tabular-nums">
                                                {formatFaNumber(value)}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {label}
                                            </p>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>

                            <Card>
                                <CardContent className="p-4">
                                    <Tabs
                                        value={sideTab}
                                        onValueChange={(v) =>
                                            setSideTab(v as "meta" | "issues")
                                        }
                                    >
                                        <TabsList className="mb-4 w-full">
                                            <TabsTrigger
                                                value="meta"
                                                className="flex-1"
                                            >
                                                مشخصات
                                                {metaDirty ? (
                                                    <span
                                                        aria-label="تغییر ذخیره‌نشده"
                                                        className="size-1.5 rounded-full bg-gold"
                                                    />
                                                ) : null}
                                            </TabsTrigger>
                                            <TabsTrigger
                                                value="issues"
                                                className="flex-1"
                                            >
                                                بررسی متن
                                                {errorCount > 0 ? (
                                                    <Badge
                                                        variant="destructive"
                                                        className="px-1.5 py-0"
                                                    >
                                                        {toFaDigits(errorCount)}
                                                    </Badge>
                                                ) : warningCount > 0 ? (
                                                    <Badge
                                                        variant="warning"
                                                        className="px-1.5 py-0"
                                                    >
                                                        {toFaDigits(
                                                            warningCount
                                                        )}
                                                    </Badge>
                                                ) : null}
                                            </TabsTrigger>
                                        </TabsList>
                                        <TabsContent value="meta">
                                            <MetadataPanel
                                                form={form}
                                                poem={serverPoem}
                                            />
                                        </TabsContent>
                                        <TabsContent value="issues">
                                            <IssuesPanel
                                                result={parseData}
                                                isCurrent={parseIsCurrent}
                                                isFetching={parse.isFetching}
                                                error={parse.error}
                                                empty={parseInput === null}
                                                onRetry={() =>
                                                    void parse.refetch()
                                                }
                                                onSelect={onSelectIssue}
                                            />
                                        </TabsContent>
                                    </Tabs>
                                </CardContent>
                            </Card>
                        </aside>
                    ) : null}
                </div>

                <FindReplaceDialog
                    open={findOpen}
                    onOpenChange={setFindOpen}
                    segments={segments}
                    describeSegment={describeSegment}
                    onApply={(next, replaced) => {
                        applySegments(next);
                        toast.success(
                            `${formatFaNumber(replaced)} مورد جایگزین شد.`
                        );
                    }}
                    onReveal={revealSegment}
                />
                <ContentNormalizeDialog
                    open={normalizeOpen}
                    onOpenChange={setNormalizeOpen}
                    segments={segments}
                    onApply={(next) => {
                        applySegments(next);
                        toast.success("نویسه‌های متن شعر یکسان شد.");
                    }}
                />
                <ShortcutsDialog
                    open={shortcutsOpen}
                    onOpenChange={setShortcutsOpen}
                />
                <DiffDialog
                    open={diffState !== null}
                    onOpenChange={(open) => {
                        if (!open) setDiffState(null);
                    }}
                    before={diffState?.before ?? []}
                    after={diffState?.after ?? []}
                    metaAlsoChanged={Boolean(diffState?.plan.metaDirty)}
                    skipForSession={skipDiff}
                    onSkipForSessionChange={setSkipDiff}
                    onConfirm={() => {
                        const plan = diffState?.plan;
                        setDiffState(null);
                        if (plan) void performSave(plan);
                    }}
                />
            </div>
        </TextToolsProvider>
    );
}
