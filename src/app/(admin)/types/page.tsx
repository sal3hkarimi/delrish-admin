import type { Metadata } from "next";
import { Suspense } from "react";
import { SimpleEntityList } from "@/components/entities/simple/simple-entity-list";
import { ListPageFallback } from "@/components/shared/page-parts";

export const metadata: Metadata = { title: "انواع شعر" };

export default function TypesPage() {
    return (
        <Suspense fallback={<ListPageFallback />}>
            <SimpleEntityList kind="type" />
        </Suspense>
    );
}
