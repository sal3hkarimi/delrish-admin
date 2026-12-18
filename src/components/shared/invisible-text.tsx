import { segmentInvisible } from "@/lib/persian/invisible";
import { cn } from "@/lib/utils";

/** Renders text with zero-width and other invisible characters visibly marked. */
export function InvisibleText({
    text,
    show = true,
    className
}: {
    text: string;
    show?: boolean;
    className?: string;
}) {
    if (!show) return <span className={className}>{text}</span>;
    return (
        <span className={cn("whitespace-pre-wrap", className)}>
            {segmentInvisible(text).map((segment, index) =>
                segment.type === "text" ? (
                    <span key={index}>{segment.value}</span>
                ) : (
                    <span
                        key={index}
                        className="inv-mark"
                        data-kind={segment.info.kind}
                        title={`${segment.info.name} (${segment.info.code})`}
                    >
                        {segment.value}
                    </span>
                )
            )}
        </span>
    );
}
