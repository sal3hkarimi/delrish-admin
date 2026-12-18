import type { Metadata } from "next";
import { Suspense } from "react";
import { PoetList } from "@/components/entities/poet/poet-list";
import { ListPageFallback } from "@/components/shared/page-parts";

export const metadata: Metadata = { title: "شاعران" };

export default function PoetsPage() {
    return (
        <Suspense fallback={<ListPageFallback />}>
            <PoetList />
        </Suspense>
    );
}
