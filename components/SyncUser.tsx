"use client";
import { useEffect, useState } from "react";
import { useMutation, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";

export function SyncUser({ children }: { children: React.ReactNode }) {
    const { isAuthenticated, isLoading } = useConvexAuth();
    const store = useMutation(api.users.store);
    const [synced, setSynced] = useState(false);

    useEffect(() => {
        if (isLoading) return;
        if (!isAuthenticated) {
            setSynced(true);
            return;
        }
        store()
            .then(() => setSynced(true))
            .catch((e) => {
                console.error("SyncUser failed", e);
                setSynced(true);
            });
    }, [isAuthenticated, isLoading, store]);

    if (!synced) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="text-sm text-slate-400 animate-pulse-soft">Syncing account...</div>
            </div>
        );
    }

    return <>{children}</>;
}