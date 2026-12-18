import type { Metadata } from "next";
import { Suspense } from "react";
import { PoemList } from "@/components/entities/poem/poem-list";
import { ListPageFallback } from "@/components/shared/page-parts";

export const metadata: Metadata = { title: "اشعار" };

export default function PoemsPage() {
    return (
        <Suspense fallback={<ListPageFallback />}>
            <PoemList />
        </Suspense>
    );
}
