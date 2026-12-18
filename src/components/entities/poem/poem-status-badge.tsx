import { CircleCheck, PenLine } from "lucide-react";
import { Badge } from "@/components/ui/badge";

/** پیش‌نویس when publishedAt is null, منتشرشده otherwise. */
export function PoemStatusBadge({
    publishedAt
}: {
    publishedAt: string | null;
}) {
    return publishedAt ? (
        <Badge variant="success">
            <CircleCheck aria-hidden />
            منتشرشده
        </Badge>
    ) : (
        <Badge variant="warning">
            <PenLine aria-hidden />
            پیش‌نویس
        </Badge>
    );
}
