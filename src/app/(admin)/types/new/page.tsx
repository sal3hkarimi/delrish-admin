import type { Metadata } from "next";
import { SimpleEntityFormPage } from "@/components/entities/simple/simple-entity-form-page";

export const metadata: Metadata = { title: "نوع شعر تازه" };

export default function NewTypePage() {
    return <SimpleEntityFormPage kind="type" />;
}
