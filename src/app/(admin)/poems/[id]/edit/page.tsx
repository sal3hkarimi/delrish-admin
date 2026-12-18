import type { Metadata } from "next";
import { PoemEditor } from "@/features/poem-editor/poem-editor";

export const metadata: Metadata = { title: "ویرایش شعر" };

export default async function EditPoemPage({
    params
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    return <PoemEditor poemId={id} />;
}
