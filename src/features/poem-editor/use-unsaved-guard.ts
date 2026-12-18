"use client";

import { useEffect, useRef } from "react";
import { useNavigationGuard } from "@/components/layout/navigation-guard";

/** Blocks in-app navigation (links, guarded navigate) and warns on tab close while dirty. */
export function useUnsavedGuard(isDirty: boolean): void {
    const { setBlocker } = useNavigationGuard();
    const dirtyRef = useRef(isDirty);

    useEffect(() => {
        dirtyRef.current = isDirty;
    }, [isDirty]);

    useEffect(() => {
        setBlocker(() => dirtyRef.current);
        return () => setBlocker(null);
    }, [setBlocker]);

    useEffect(() => {
        if (!isDirty) return;
        const onBeforeUnload = (event: BeforeUnloadEvent) => {
            event.preventDefault();
            event.returnValue = "";
        };
        window.addEventListener("beforeunload", onBeforeUnload);
        return () => window.removeEventListener("beforeunload", onBeforeUnload);
    }, [isDirty]);
}
