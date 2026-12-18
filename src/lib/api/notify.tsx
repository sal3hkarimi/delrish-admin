"use client";

import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { toast } from "sonner";
import { isApiRequestError } from "./client";
import { errorSummary, mapValidationErrors } from "./errors";

export interface NotifyOptions {
    retry?: () => void;
    title?: string;
}

function OriginalText({ text }: { text: string }) {
    return (
        <span
            dir="ltr"
            className="mt-1 block text-right font-mono text-[0.72rem] leading-5 opacity-80"
        >
            {text}
        </span>
    );
}

function MessageList({ items }: { items: string[] }) {
    return (
        <ul className="mt-1 list-disc space-y-0.5 ps-4">
            {items.map((item, i) => (
                <li key={`${i}-${item}`}>{item}</li>
            ))}
        </ul>
    );
}

export function notifyError(error: unknown, options: NotifyOptions = {}): void {
    const { title, detail } = errorSummary(error);
    const heading = options.title ?? title;
    const action = options.retry
        ? { label: "تلاش دوباره", onClick: options.retry }
        : undefined;

    if (!isApiRequestError(error)) {
        toast.error(heading, {
            description: detail ? <OriginalText text={detail} /> : undefined,
            action
        });
        return;
    }

    switch (error.kind) {
        case "network":
            toast.error(heading, {
                description: detail,
                action,
                duration: 10_000
            });
            return;
        case "server":
            toast.error(heading, {
                description: (
                    <>
                        <span className="block">
                            چند لحظه بعد دوباره امتحان کنید.
                        </span>
                        {detail ? <OriginalText text={detail} /> : null}
                    </>
                ),
                action,
                duration: 10_000
            });
            return;
        case "validation": {
            const { unmatched } = mapValidationErrors(error.messages, []);
            toast.error(heading, {
                description: <MessageList items={unmatched} />,
                duration: 10_000
            });
            return;
        }
        case "business":
            toast.error(heading, {
                description: (
                    <>
                        <span className="block">پیام سرور:</span>
                        <OriginalText text={error.messages.join(" ")} />
                    </>
                ),
                duration: 10_000
            });
            return;
        default:
            toast.error(heading, {
                description: detail ? (
                    <OriginalText text={detail} />
                ) : undefined,
                action
            });
    }
}

/** Maps 400 validation messages onto form fields; everything else becomes a toast. */
export function handleFormError<T extends FieldValues>(
    error: unknown,
    setError: UseFormSetError<T>,
    knownFields: readonly string[],
    options: NotifyOptions = {}
): void {
    if (isApiRequestError(error) && error.kind === "validation") {
        const { fieldErrors, unmatched } = mapValidationErrors(
            error.messages,
            knownFields
        );
        let first = true;
        for (const [field, message] of Object.entries(fieldErrors)) {
            setError(
                field as Path<T>,
                { type: "server", message },
                { shouldFocus: first }
            );
            first = false;
        }
        if (unmatched.length > 0) {
            toast.error("برخی خطاها به فیلد مشخصی مربوط نبودند.", {
                description: <MessageList items={unmatched} />,
                duration: 10_000
            });
        } else if (Object.keys(fieldErrors).length > 0) {
            toast.error("لطفاً خطاهای مشخص‌شده در فرم را برطرف کنید.");
        }
        return;
    }
    notifyError(error, options);
}
