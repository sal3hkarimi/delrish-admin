import type { Metadata } from "next";
import { SimpleEntityFormPage } from "@/components/entities/simple/simple-entity-form-page";

export const metadata: Metadata = { title: "ویرایش مجموعه" };

export default async function EditCollectionPage({
    params
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    return <SimpleEntityFormPage kind="collection" id={id} />;
}
