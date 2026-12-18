import { cn } from "@/lib/utils";

/** An eight-pointed star (شمسه), the app's small manuscript motif. */
export function ShamsehIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" fill="none" aria-hidden className={className}>
            <rect
                x="5.5"
                y="5.5"
                width="13"
                height="13"
                rx="1.5"
                stroke="currentColor"
                strokeWidth="1.6"
            />
            <rect
                x="5.5"
                y="5.5"
                width="13"
                height="13"
                rx="1.5"
                stroke="currentColor"
                strokeWidth="1.6"
                transform="rotate(45 12 12)"
            />
            <circle cx="12" cy="12" r="2.2" fill="currentColor" />
        </svg>
    );
}

export function OrnamentDivider({ className }: { className?: string }) {
    return (
        <div
            aria-hidden
            className={cn("flex items-center gap-3 text-gold", className)}
        >
            <span className="h-px flex-1 bg-gradient-to-l from-transparent via-gold/50 to-gold/70" />
            <ShamsehIcon className="size-4" />
            <span className="h-px flex-1 bg-gradient-to-r from-transparent via-gold/50 to-gold/70" />
        </div>
    );
}

/** Open manuscript illustration for empty and not-found states. */
export function ManuscriptIllustration({ className }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 160 120"
            fill="none"
            aria-hidden
            className={cn("h-28 w-auto", className)}
        >
            <ellipse
                cx="80"
                cy="110"
                rx="56"
                ry="6"
                className="fill-foreground/5"
            />
            <path
                d="M80 30 C64 22 44 20 26 24 V98 C44 94 64 96 80 104 Z"
                className="fill-card stroke-border"
                strokeWidth="1.5"
            />
            <path
                d="M80 30 C96 22 116 20 134 24 V98 C116 94 96 96 80 104 Z"
                className="fill-card stroke-border"
                strokeWidth="1.5"
            />
            <path d="M80 30 V104" className="stroke-border" strokeWidth="1.5" />
            <g
                className="stroke-gold"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.75"
            >
                <path d="M38 44 Q54 41 70 45" />
                <path d="M38 56 Q54 53 70 57" />
                <path d="M38 68 Q54 65 70 69" />
                <path d="M90 45 Q106 41 122 44" />
                <path d="M90 57 Q106 53 122 56" />
                <path d="M90 69 Q106 65 116 67" />
            </g>
            <g
                transform="translate(80 12)"
                className="stroke-primary"
                strokeWidth="1.4"
            >
                <rect x="-6" y="-6" width="12" height="12" rx="1" />
                <rect
                    x="-6"
                    y="-6"
                    width="12"
                    height="12"
                    rx="1"
                    transform="rotate(45)"
                />
            </g>
        </svg>
    );
}
