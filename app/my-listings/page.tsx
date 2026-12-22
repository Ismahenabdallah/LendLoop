"use client";
import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Header } from "@/components/Header";
import { EmptyState } from "@/components/EmptyState";
import { SkeletonCard } from "@/components/SkeletonCard";
import { AuthGate } from "@/components/AuthGate";
import { Modal } from "@/components/Modal";

const CATS = ["power tools", "garden", "kitchen", "camping", "other"];

function ListingsContent() {
    const tools = useQuery(api.tools.myListings);
    const create = useMutation(api.tools.create);
    const remove = useMutation(api.tools.remove);

    const [open, setOpen] = useState(false);
    const [form, setForm] = useState({
        name: "",
        category: "power tools",
        condition: "",
        description: "",
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setLoading(true);
        try {
            await create(form);
            setForm({ name: "", category: "power tools", condition: "", description: "" });
            setOpen(false);
        } catch (err: any) {
            setError(err?.message ?? "Failed to create");
        } finally {
            setLoading(false);
        }
    }

    return (
        <>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="text-lg font-semibold text-slate-900">Your tools</h2>
                    <p className="text-sm text-slate-400">
                        {tools ? `${tools.length} listed` : "loading..."}
                    </p>
                </div>
                <button className="btn btn-primary" onClick={() => setOpen(true)}>
                    + Add tool
                </button>
            </div>

            {tools === undefined ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1, 2, 3].map((i) => (
                        <SkeletonCard key={i} />
                    ))}
                </div>
            ) : tools.length === 0 ? (
                <EmptyState
                    icon="📦"
                    title="No listings yet"
                    subtitle="Add your first tool to start lending."
                    action={
                        <button className="btn btn-primary" onClick={() => setOpen(true)}>
                            + Add your first tool
                        </button>
                    }
                />
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {tools.map((t: any) => (
                        <div
                            key={t._id}
                            className="card card-hover p-5 flex flex-col gap-2 animate-fade-in-up"
                        >
                            <h3 className="font-semibold text-slate-900">{t.name}</h3>
                            <span className="badge bg-slate-100 text-slate-600 self-start">
                                {t.category}
                            </span>
                            {t.description && (
                                <p className="text-sm text-slate-500">{t.description}</p>
                            )}
                            <button
                                onClick={() => remove({ toolId: t._id })}
                                className="btn btn-danger btn-sm mt-2 self-start"
                            >
                                Delete
                            </button>
                        </div>
                    ))}
                </div>
            )}

            <Modal open={open} onClose={() => setOpen(false)} title="Add a tool">
                <form onSubmit={onSubmit} className="grid gap-3">
                    {error && (
                        <p className="text-sm text-red-600 bg-red-50 p-2 rounded-lg">
                            {error}
                        </p>
                    )}
                    <label className="text-sm text-slate-600">
                        Tool name
                        <input
                            className="input mt-1"
                            placeholder="e.g. Cordless Drill"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            required
                        />
                    </label>
                    <label className="text-sm text-slate-600">
                        Category
                        <select
                            className="input mt-1"
                            value={form.category}
                            onChange={(e) => setForm({ ...form, category: e.target.value })}
                        >
                            {CATS.map((c) => (
                                <option key={c}>{c}</option>
                            ))}
                        </select>
                    </label>
                    <label className="text-sm text-slate-600">
                        Condition
                        <input
                            className="input mt-1"
                            placeholder="e.g. Good"
                            value={form.condition}
                            onChange={(e) => setForm({ ...form, condition: e.target.value })}
                        />
                    </label>
                    <label className="text-sm text-slate-600">
                        Short description
                        <input
                            className="input mt-1"
                            placeholder="e.g. 18V, 2 batteries included"
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                        />
                    </label>
                    <div className="flex gap-2 mt-2">
                        <button
                            className="btn btn-primary flex-1"
                            type="submit"
                            disabled={loading}
                        >
                            {loading ? "Adding..." : "Add tool"}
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

export default function MyListings() {
    return (
        <>
            <Header />
            <main className="max-w-6xl mx-auto px-4 py-8">
                <h1 className="text-2xl font-bold mb-6">My Listings</h1>
                <AuthGate>
                    <ListingsContent />
                </AuthGate>
            </main>
        </>
    );
}