"use client";

import { Fragment } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle
} from "@/components/ui/dialog";
import { Kbd } from "@/components/ui/kbd";

const GROUPS: {
    title: string;
    items: { keys: string[]; description: string }[];
}[] = [
    {
        title: "ساختار شعر (حالت ساختاریافته)",
        items: [
            {
                keys: ["Enter"],
                description: "رفتن به مصرع بعد؛ در مصرع آخر، ساختن بیت تازه"
            },
            {
                keys: ["Shift", "Enter"],
                description: "افزودن مصرع به همین بیت"
            },
            {
                keys: ["Backspace"],
                description:
                    "در بیت خالی: حذف بیت و رفتن به بیت قبل؛ در مصرع خالی: حذف همان مصرع"
            },
            {
                keys: ["Alt", "↑"],
                description: "بردن بیت به بالا (از مرز بندها هم می‌گذرد)"
            },
            { keys: ["Alt", "↓"], description: "بردن بیت به پایین" },
            {
                keys: ["Ctrl", "Shift", "Enter"],
                description: "شکستن بند و شروع بند تازه پس از بیت جاری"
            }
        ]
    },
    {
        title: "ویرایش متن",
        items: [
            { keys: ["Shift", "Space"], description: "درج نیم‌فاصله" },
            { keys: ["Ctrl", "Z"], description: "واگرد" },
            { keys: ["Ctrl", "Shift", "Z"], description: "ازنو" },
            { keys: ["Ctrl", "H"], description: "جست‌وجو و جایگزینی" }
        ]
    },
    {
        title: "عمومی",
        items: [
            { keys: ["Ctrl", "S"], description: "ذخیره" },
            {
                keys: ["?"],
                description: "نمایش همین راهنما (وقتی در فیلد متنی نیستید)"
            },
            { keys: ["Esc"], description: "بستن پنجره یا خروج از حالت تمرکز" }
        ]
    }
];

export function ShortcutsDialog({
    open,
    onOpenChange
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-xl">
                <DialogHeader>
                    <DialogTitle>میان‌برهای صفحه‌کلید</DialogTitle>
                    <DialogDescription>
                        در macOS به‌جای Ctrl از ⌘ استفاده کنید. بیت‌ها و بندها
                        را با دستگیرهٔ کنارشان می‌توانید بکشید و جابه‌جا کنید؛
                        با صفحه‌کلید هم روی دستگیره Space را بزنید.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-5">
                    {GROUPS.map((group) => (
                        <section key={group.title} className="space-y-2">
                            <h3 className="text-sm font-semibold text-gold-foreground">
                                {group.title}
                            </h3>
                            <dl className="divide-y rounded-lg border">
                                {group.items.map((item) => (
                                    <div
                                        key={item.description}
                                        className="flex items-center justify-between gap-4 px-3 py-2 text-sm"
                                    >
                                        <dt className="text-muted-foreground">
                                            {item.description}
                                        </dt>
                                        <dd
                                            className="flex shrink-0 items-center gap-1"
                                            dir="ltr"
                                        >
                                            {item.keys.map((key, i) => (
                                                <Fragment key={key}>
                                                    {i > 0 ? (
                                                        <span className="text-xs text-muted-foreground">
                                                            +
                                                        </span>
                                                    ) : null}
                                                    <Kbd>{key}</Kbd>
                                                </Fragment>
                                            ))}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    ))}
                </div>
            </DialogContent>
        </Dialog>
    );
}
