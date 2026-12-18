import { NotFoundView } from "@/components/shared/not-found-view";

export default function NotFound() {
    return (
        <main className="grid min-h-dvh place-items-center bg-manuscript p-6">
            <NotFoundView description="نشانی واردشده در پنل وجود ندارد یا جابه‌جا شده است." />
        </main>
    );
}
