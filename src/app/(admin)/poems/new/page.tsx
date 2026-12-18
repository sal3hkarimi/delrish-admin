import type { Metadata } from "next";
import { PoemEditor } from "@/features/poem-editor/poem-editor";

export const metadata: Metadata = { title: "شعر تازه" };

export default function NewPoemPage() {
    return <PoemEditor />;
}
