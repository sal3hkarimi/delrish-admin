import type { Metadata } from "next";
import { SimpleEntityFormPage } from "@/components/entities/simple/simple-entity-form-page";

export const metadata: Metadata = { title: "ویرایش نوع شعر" };

export default async function EditTypePage({
    params
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    return <SimpleEntityFormPage kind="type" id={id} />;
}
