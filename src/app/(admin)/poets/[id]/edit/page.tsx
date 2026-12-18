import type { Metadata } from "next";
import { PoetFormPage } from "@/components/entities/poet/poet-form-page";

export const metadata: Metadata = { title: "ویرایش شاعر" };

export default async function EditPoetPage({
    params
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    return <PoetFormPage id={id} />;
}
