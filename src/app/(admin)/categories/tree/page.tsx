import type { Metadata } from "next";
import { CategoryTree } from "@/components/entities/category/category-tree";

export const metadata: Metadata = { title: "درخت دسته‌بندی‌ها" };

export default function CategoryTreePage() {
    return <CategoryTree />;
}
