import type { Metadata } from "next";
import { PoemPreview } from "@/components/entities/poem/poem-preview";

export const metadata: Metadata = { title: "پیش‌نمایش شعر" };

export default async function PoemPreviewPage({
    params
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    return <PoemPreview id={id} />;
}
