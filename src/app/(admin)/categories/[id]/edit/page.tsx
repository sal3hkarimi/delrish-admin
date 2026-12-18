import type { Metadata } from "next";
import { CategoryFormPage } from "@/components/entities/category/category-form-page";

export const metadata: Metadata = { title: "ویرایش دسته" };

export default async function EditCategoryPage({
    params
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    return <CategoryFormPage id={id} />;
}
