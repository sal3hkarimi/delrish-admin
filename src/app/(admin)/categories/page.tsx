import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoryList } from "@/components/entities/category/category-list";
import { ListPageFallback } from "@/components/shared/page-parts";

export const metadata: Metadata = { title: "دسته‌بندی‌ها" };

export default function CategoriesPage() {
    return (
        <Suspense fallback={<ListPageFallback />}>
            <CategoryList />
        </Suspense>
    );
}
