import type { Metadata } from "next";
import { SimpleEntityFormPage } from "@/components/entities/simple/simple-entity-form-page";

export const metadata: Metadata = { title: "مجموعهٔ تازه" };

export default function NewCollectionPage() {
    return <SimpleEntityFormPage kind="collection" />;
}
