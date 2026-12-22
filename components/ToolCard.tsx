"use client";
import { useState } from "react";
import { useMutation, useQuery, useConvexAuth } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Modal } from "@/components/Modal";

type Tool = {
    _id: string;
    name: string;
    category: string;
    condition?: string;
    description?: string;
    ownerId: string;
    ownerName?: string;
    ownerTrusted?: boolean;
};

export function ToolCard({ tool, canRequest }: { tool: Tool; canRequest?: boolean }) {
    const { isAuthenticated } = useConvexAuth();
    const me = useQuery(api.users.me);
    const [open, setOpen] = useState(false);
    const [start, setStart] = useState("");
    const [end, setEnd] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const create = useMutation(api.requests.create);

    const isOwner = me?._id === tool.ownerId;

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            await create({
                toolId: tool._id as any,
                startDate: start,
                endDate: end,
            });
            setOpen(false);
            setStart("");
            setEnd("");
        } catch (err: any) {
            setError(err?.message ?? "Request failed");
        } finally {
            setLoading(false);
        }
    }

    const catColors: Record<string, string> = {
        "power tools": "bg-amber-100 text-amber-800",
        garden: "bg-green-100 text-green-800",
        kitchen: "bg-rose-100 text-rose-800",
        camping: "bg-sky-100 text-sky-800",
        other: "bg-slate-100 text-slate-600",
    };

    return (
        <>
            <div className="card card-hover p-5 flex flex-col gap-2.5 animate-fade-in-up">
                <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-slate-900 text-lg">{tool.name}</h3>
                    {tool.ownerTrusted && (
                        <span className="badge bg-teal-100 text-teal-800">★ Trusted</span>
                    )}
                </div>

                <span
                    className={`badge self-start ${catColors[tool.category] ?? "bg-slate-100 text-slate-600"
                        }`}
                >
                    {tool.category}
                </span>

                {tool.description && (
                    <p className="text-sm text-slate-500 line-clamp-2">{tool.description}</p>
                )}
                {tool.condition && (
                    <p className="text-xs text-slate-400">Condition: {tool.condition}</p>
                )}
                {tool.ownerName && (
                    <p className="text-xs text-slate-400">by {tool.ownerName}</p>
                )}

                {canRequest && isAuthenticated && !isOwner && (
                    <button
                        className="btn btn-primary btn-sm mt-2 self-start"
                        onClick={() => setOpen(true)}
                    >
                        Request to borrow
                    </button>
                )}

                {canRequest && isAuthenticated && isOwner && (
                    <p className="text-xs text-slate-400 mt-2 italic">Your listing</p>
                )}
            </div>

            <Modal open={open} onClose={() => setOpen(false)} title={`Request ${tool.name}`}>
                <form onSubmit={onSubmit} className="grid gap-3">
                    {error && (
                        <p className="text-sm text-red-600 bg-red-50 p-2 rounded-lg">
                            {error}
                        </p>
                    )}
                    <label className="text-sm text-slate-600">
                        From
                        <input
                            type="date"
                            className="input mt-1"
                            value={start}
                            onChange={(e) => setStart(e.target.value)}
                            required
                        />
                    </label>
                    <label className="text-sm text-slate-600">
                        To
                        <input
                            type="date"
                            className="input mt-1"
                            value={end}
                            onChange={(e) => setEnd(e.target.value)}
                            required
                        />
                    </label>
                    <div className="flex gap-2 mt-2">
                        <button
                            className="btn btn-primary flex-1"
                            type="submit"
                            disabled={loading}
                        >
                            {loading ? "Sending..." : "Send request"}
                        </button>
                        <button
                            className="btn btn-ghost"
                            type="button"
                            onClick={() => setOpen(false)}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </Modal>
        </>
    );
}