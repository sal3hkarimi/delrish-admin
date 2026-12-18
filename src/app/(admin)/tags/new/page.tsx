import type { Metadata } from "next";
import { SimpleEntityFormPage } from "@/components/entities/simple/simple-entity-form-page";

export const metadata: Metadata = { title: "برچسب تازه" };

export default function NewTagPage() {
    return <SimpleEntityFormPage kind="tag" />;
}
