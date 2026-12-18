import type { Metadata } from "next";
import { CategoryFormPage } from "@/components/entities/category/category-form-page";

export const metadata: Metadata = { title: "دستهٔ تازه" };

export default async function NewCategoryPage({
    searchParams
}: {
    searchParams: Promise<{ parent?: string | string[] }>;
}) {
    const { parent } = await searchParams;
    return (
        <CategoryFormPage
            parentId={typeof parent === "string" ? parent : undefined}
        />
    );
}
