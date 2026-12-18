"use client";

import { DirectionProvider } from "@radix-ui/react-direction";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, useTheme } from "next-themes";
import { useState, type ReactNode } from "react";
import { Toaster } from "sonner";
import { SaveStatusProvider } from "@/components/layout/save-status-context";
import { TooltipProvider } from "@/components/ui/tooltip";
import { isApiRequestError } from "@/lib/api/client";

function makeQueryClient(): QueryClient {
    return new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: 30_000,
                refetchOnWindowFocus: false,
                // Retry only transient failures (network, 5xx); never 4xx.
                retry: (failureCount, error) =>
                    isApiRequestError(error) &&
                    (error.kind === "network" || error.kind === "server") &&
                    failureCount < 2
            },
            mutations: { retry: false }
        }
    });
}

function ThemedToaster() {
    const { resolvedTheme } = useTheme();
    return (
        <Toaster
            dir="rtl"
            position="top-center"
            theme={resolvedTheme === "dark" ? "dark" : "light"}
            richColors
            closeButton
            toastOptions={{
                duration: 5000,
                style: {
                    fontFamily: "var(--font-vazirmatn), system-ui, sans-serif"
                }
            }}
        />
    );
}

export function AppProviders({ children }: { children: ReactNode }) {
    const [queryClient] = useState(makeQueryClient);

    return (
        <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
        >
            <DirectionProvider dir="rtl">
                <QueryClientProvider client={queryClient}>
                    <TooltipProvider delayDuration={300}>
                        <SaveStatusProvider>
                            {children}
                            <ThemedToaster />
                        </SaveStatusProvider>
                    </TooltipProvider>
                </QueryClientProvider>
            </DirectionProvider>
        </ThemeProvider>
    );
}
