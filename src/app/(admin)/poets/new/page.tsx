import type { Metadata } from "next";
import { PoetFormPage } from "@/components/entities/poet/poet-form-page";

export const metadata: Metadata = { title: "شاعر تازه" };

export default function NewPoetPage() {
    return <PoetFormPage />;
}
