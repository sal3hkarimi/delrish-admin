import type { Metadata } from "next";
import { SimpleEntityFormPage } from "@/components/entities/simple/simple-entity-form-page";

export const metadata: Metadata = { title: "ویرایش برچسب" };

export default async function EditTagPage({
    params
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    return <SimpleEntityFormPage kind="tag" id={id} />;
}
