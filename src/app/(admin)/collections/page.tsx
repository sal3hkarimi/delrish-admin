import type { Metadata } from "next";
import { Suspense } from "react";
import { SimpleEntityList } from "@/components/entities/simple/simple-entity-list";
import { ListPageFallback } from "@/components/shared/page-parts";

export const metadata: Metadata = { title: "مجموعه‌ها" };

export default function CollectionsPage() {
    return (
        <Suspense fallback={<ListPageFallback />}>
            <SimpleEntityList kind="collection" />
        </Suspense>
    );
}
