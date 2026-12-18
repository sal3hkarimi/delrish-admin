"use client";

import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode
} from "react";

export type SaveStatus = "idle" | "saved" | "dirty" | "saving" | "error";

export interface SaveStatusState {
    status: SaveStatus;
    retry?: () => void;
}

const IDLE: SaveStatusState = { status: "idle" };
const StateContext = createContext<SaveStatusState>(IDLE);
const SetterContext = createContext<(state: SaveStatusState) => void>(
    () => undefined
);

export function SaveStatusProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<SaveStatusState>(IDLE);
    return (
        <SetterContext.Provider value={setState}>
            <StateContext.Provider value={state}>
                {children}
            </StateContext.Provider>
        </SetterContext.Provider>
    );
}

/** Read by the top-bar indicator. */
export function useSaveStatus(): SaveStatusState {
    return useContext(StateContext);
}

/** Called by the poem editor; resets to idle when the editor unmounts. */
export function usePublishSaveStatus(
    status: SaveStatus,
    retry?: () => void
): void {
    const set = useContext(SetterContext);
    useEffect(() => {
        set({ status, retry });
    }, [set, status, retry]);
    useEffect(() => () => set(IDLE), [set]);
}
