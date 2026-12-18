"use client";

import { useRouter } from "next/navigation";
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode
} from "react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle
} from "@/components/ui/alert-dialog";

/** Returns true while navigation should be blocked (e.g. unsaved changes). */
export type NavigationBlocker = () => boolean;

interface NavigationGuardValue {
    setBlocker: (blocker: NavigationBlocker | null) => void;
    navigate: (href: string, options?: { replace?: boolean }) => void;
}

const NavigationGuardContext = createContext<NavigationGuardValue | null>(null);

export function NavigationGuardProvider({ children }: { children: ReactNode }) {
    const router = useRouter();
    const blockerRef = useRef<NavigationBlocker | null>(null);
    const [pendingHref, setPendingHref] = useState<string | null>(null);

    const setBlocker = useCallback((blocker: NavigationBlocker | null) => {
        blockerRef.current = blocker;
    }, []);

    const isBlocked = useCallback(() => blockerRef.current?.() ?? false, []);

    const navigate = useCallback(
        (href: string, options?: { replace?: boolean }) => {
            if (isBlocked()) {
                setPendingHref(href);
                return;
            }
            if (options?.replace) router.replace(href);
            else router.push(href);
        },
        [isBlocked, router]
    );

    // Intercept in-app link clicks (sidebar, breadcrumbs, row links) before Next's <Link> handles them.
    useEffect(() => {
        const onClick = (event: MouseEvent) => {
            if (event.defaultPrevented || event.button !== 0) return;
            if (
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
            )
                return;
            const target = event.target;
            if (!(target instanceof Element)) return;
            const anchor = target.closest("a[href]");
            if (!(anchor instanceof HTMLAnchorElement)) return;
            if (
                (anchor.target && anchor.target !== "_self") ||
                anchor.hasAttribute("download")
            )
                return;

            const url = new URL(anchor.href, window.location.href);
            if (url.origin !== window.location.origin) return;
            if (
                url.pathname === window.location.pathname &&
                url.search === window.location.search
            )
                return;
            if (!isBlocked()) return;

            event.preventDefault();
            event.stopPropagation();
            setPendingHref(`${url.pathname}${url.search}${url.hash}`);
        };
        document.addEventListener("click", onClick, true);
        return () => document.removeEventListener("click", onClick, true);
    }, [isBlocked]);

    const value = useMemo(
        () => ({ setBlocker, navigate }),
        [setBlocker, navigate]
    );

    const leave = () => {
        const href = pendingHref;
        setPendingHref(null);
        if (href) router.push(href);
    };

    return (
        <NavigationGuardContext.Provider value={value}>
            {children}
            <AlertDialog
                open={pendingHref !== null}
                onOpenChange={(open) => !open && setPendingHref(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            تغییرات ذخیره نشده‌اند
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            تغییراتی دارید که هنوز روی سرور ذخیره نشده‌اند. اگر
                            صفحه را ترک کنید، فقط پیش‌نویس محلی آن‌ها در همین
                            مرورگر باقی می‌ماند.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>ماندن در صفحه</AlertDialogCancel>
                        <AlertDialogAction
                            variant="destructive"
                            onClick={leave}
                        >
                            ترک صفحه
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </NavigationGuardContext.Provider>
    );
}

export function useNavigationGuard(): NavigationGuardValue {
    const ctx = useContext(NavigationGuardContext);
    if (!ctx)
        throw new Error(
            "useNavigationGuard must be used inside <NavigationGuardProvider>"
        );
    return ctx;
}
