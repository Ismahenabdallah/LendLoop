"use client";
import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Header } from "@/components/Header";
import { ToolCard } from "@/components/ToolCard";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonCard } from "@/components/SkeletonCard";
import { AuthGate } from "@/components/AuthGate";

const CATEGORIES = ["all", "power tools", "garden", "kitchen", "camping", "other"];

function ToolsContent() {
    const [cat, setCat] = useState("all");
    const tools = useQuery(api.tools.listAll, {
        category: cat === "all" ? undefined : cat,
    });

    return (
        <div>
            <div className="flex flex-wrap items-center gap-2 mb-6">
                {CATEGORIES.map((c) => (
                    <button
                        key={c}
                        onClick={() => setCat(c)}
                        className={`btn btn-sm ${cat === c ? "btn-primary" : "btn-ghost"}`}
                    >
                        {c}
                    </button>
                ))}
            </div>

            {tools === undefined ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1, 2, 3, 4, 5, 6].map((i) => <SkeletonCard key={i} />)}
                </div>
            ) : tools.length === 0 ? (
                <EmptyState
                    icon="🔍"
                    title="No tools in this category"
                    subtitle="Try another category or add your own listing."
                />
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {tools.map((t: any) => (
                        <ToolCard key={t._id} tool={t} canRequest />
                    ))}
                </div>
            )}
        </div>
    );
}

export default function ToolsPage() {
    return (
        <>
            <Header />
            <main className="max-w-6xl mx-auto px-4 py-8">
                <h1 className="text-2xl font-bold mb-6">Browse Tools</h1>
                <AuthGate>
                    <ToolsContent />
                </AuthGate>
            </main>
        </>
    );
}