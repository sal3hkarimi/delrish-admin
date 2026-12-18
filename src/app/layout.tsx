import type { Metadata, Viewport } from "next";
import { Vazirmatn } from "next/font/google";
import type { ReactNode } from "react";
import { AppProviders } from "@/components/providers/app-providers";
import "./globals.css";

const vazirmatn = Vazirmatn({
    subsets: ["arabic", "latin"],
    display: "swap",
    variable: "--font-vazirmatn"
});

export const metadata: Metadata = {
    title: { default: "پنل مدیریت دیوان شعر", template: "%s · دیوان شعر" },
    description: "مدیریت شاعران، اشعار، دسته‌بندی‌ها و مجموعه‌های دیوان شعر"
};

export const viewport: Viewport = {
    themeColor: [
        { media: "(prefers-color-scheme: light)", color: "#fbf9f4" },
        { media: "(prefers-color-scheme: dark)", color: "#14171f" }
    ]
};

export default function RootLayout({ children }: { children: ReactNode }) {
    return (
        <html
            lang="fa"
            dir="rtl"
            suppressHydrationWarning
            className={vazirmatn.variable}
        >
            <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
                <AppProviders>{children}</AppProviders>
            </body>
        </html>
    );
}
