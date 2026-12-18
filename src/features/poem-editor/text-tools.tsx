"use client";

import { Eye, EyeOff, Keyboard, Replace, WandSparkles } from "lucide-react";
import {
    createContext,
    useContext,
    useMemo,
    useRef,
    type ReactNode
} from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Separator } from "@/components/ui/separator";
import { SimpleTooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export type EditableElement = HTMLTextAreaElement | HTMLInputElement;

export const ZWNJ = "\u200C";

export const DIACRITICS = [
    { char: "\u064E", name: "فتحه" },
    { char: "\u0650", name: "کسره" },
    { char: "\u064F", name: "ضمه" },
    { char: "\u064B", name: "تنوین نصب" },
    { char: "\u064D", name: "تنوین جر" },
    { char: "\u064C", name: "تنوین رفع" },
    { char: "\u0651", name: "تشدید" },
    { char: "\u0652", name: "سکون" }
] as const;

/**
 * Inserts text at the caret of a React-controlled field. execCommand keeps the caret and fires
 * a real input event; setRangeText + an input event is the fallback.
 */
export function insertAtCursor(element: EditableElement, text: string): void {
    element.focus();
    let inserted = false;
    try {
        inserted =
            typeof document.execCommand === "function" &&
            document.execCommand("insertText", false, text);
    } catch {
        inserted = false;
    }
    if (!inserted) {
        const start = element.selectionStart ?? element.value.length;
        const end = element.selectionEnd ?? element.value.length;
        element.setRangeText(text, start, end, "end");
        element.dispatchEvent(new Event("input", { bubbles: true }));
    }
}

interface TextToolsValue {
    setActive: (element: EditableElement | null) => void;
    getActive: () => EditableElement | null;
}

const TextToolsContext = createContext<TextToolsValue | null>(null);

/** Remembers the last focused poem field so toolbar buttons insert into it. */
export function TextToolsProvider({ children }: { children: ReactNode }) {
    const activeRef = useRef<EditableElement | null>(null);
    const value = useMemo<TextToolsValue>(
        () => ({
            setActive: (element) => {
                activeRef.current = element;
            },
            getActive: () =>
                activeRef.current && activeRef.current.isConnected
                    ? activeRef.current
                    : null
        }),
        []
    );
    return (
        <TextToolsContext.Provider value={value}>
            {children}
        </TextToolsContext.Provider>
    );
}

export function useTextTools(): TextToolsValue | null {
    return useContext(TextToolsContext);
}

interface TextToolbarProps {
    showInvisible: boolean;
    onShowInvisibleChange: (value: boolean) => void;
    onNormalize: () => void;
    onFindReplace: () => void;
    onShortcuts: () => void;
    extra?: ReactNode;
    className?: string;
}

export function TextToolbar({
    showInvisible,
    onShowInvisibleChange,
    onNormalize,
    onFindReplace,
    onShortcuts,
    extra,
    className
}: TextToolbarProps) {
    const tools = useTextTools();

    const insert = (text: string) => {
        const element = tools?.getActive();
        if (!element) {
            toast.info("اول روی یک مصرع یا متن شعر کلیک کنید.");
            return;
        }
        insertAtCursor(element, text);
    };

    // Keep focus (and the caret) in the poem field when clicking toolbar buttons.
    const keepFocus = (event: React.MouseEvent) => event.preventDefault();

    return (
        <div
            role="toolbar"
            aria-label="ابزارهای متن فارسی"
            className={cn(
                "flex flex-wrap items-center gap-1 rounded-xl border bg-card p-1.5 shadow-xs",
                className
            )}
        >
            {DIACRITICS.map((mark) => (
                <SimpleTooltip key={mark.char} label={`درج ${mark.name}`}>
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        onMouseDown={keepFocus}
                        onClick={() => insert(mark.char)}
                        aria-label={`درج ${mark.name}`}
                        className="text-lg"
                    >
                        <span aria-hidden className="leading-none">
                            {`\u25CC${mark.char}`}
                        </span>
                    </Button>
                </SimpleTooltip>
            ))}

            <Separator orientation="vertical" className="mx-1 h-6" />

            <SimpleTooltip
                label={
                    <span className="flex items-center gap-1.5">
                        درج نیم‌فاصله <Kbd>Shift Space</Kbd>
                    </span>
                }
            >
                <Button
                    variant="ghost"
                    size="sm"
                    onMouseDown={keepFocus}
                    onClick={() => insert(ZWNJ)}
                >
                    نیم‌فاصله
                </Button>
            </SimpleTooltip>

            <Button
                variant="ghost"
                size="sm"
                aria-pressed={showInvisible}
                onClick={() => onShowInvisibleChange(!showInvisible)}
                className={cn(
                    showInvisible && "bg-accent text-accent-foreground"
                )}
            >
                {showInvisible ? <EyeOff /> : <Eye />}
                نمایش نویسه‌های نامرئی
            </Button>

            <Separator orientation="vertical" className="mx-1 h-6" />

            <Button variant="ghost" size="sm" onClick={onNormalize}>
                <WandSparkles />
                یکسان‌سازی نویسه‌ها
            </Button>

            <SimpleTooltip
                label={
                    <span className="flex items-center gap-1.5">
                        جست‌وجو و جایگزینی <Kbd>Ctrl H</Kbd>
                    </span>
                }
            >
                <Button variant="ghost" size="sm" onClick={onFindReplace}>
                    <Replace />
                    جایگزینی
                </Button>
            </SimpleTooltip>

            <SimpleTooltip
                label={
                    <span className="flex items-center gap-1.5">
                        میان‌برهای صفحه‌کلید <Kbd>?</Kbd>
                    </span>
                }
            >
                <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={onShortcuts}
                    aria-label="میان‌برهای صفحه‌کلید"
                >
                    <Keyboard />
                </Button>
            </SimpleTooltip>

            {extra ? (
                <div className="ms-auto flex flex-wrap items-center gap-1">
                    {extra}
                </div>
            ) : null}
        </div>
    );
}
