"use client";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Header } from "@/components/Header";
import { AuthGate } from "@/components/AuthGate";
import { EmptyState } from "@/components/EmptyState";

function AdminContent() {
    const me = useQuery(api.users.me);
    const allLoans = useQuery(api.requests.allLoans);
    const users = useQuery(api.admin.listUsers);
    const markTrusted = useMutation(api.admin.markTrustedLender);
    const removeTool = useMutation(api.admin.removeAnyTool);

    if (me === undefined) return <div className="skeleton h-20" />;

    if (me?.role !== "admin") {
        return (
            <EmptyState
                icon="🚫"
                title="Admin only"
                subtitle="You don't have permission to view this page."
            />
        );
    }

    return (
        <div className="grid gap-8">
            <section>
                <h2 className="text-lg font-semibold mb-3">All Loans</h2>
                {allLoans === undefined ? (
                    <div className="skeleton h-20" />
                ) : allLoans.length === 0 ? (
                    <p className="text-sm text-slate-400">No loans yet.</p>
                ) : (
                    <div className="grid gap-2">
                        {allLoans.map((l: any) => (
                            <div key={l._id} className="card p-4 flex items-center justify-between">
                                <div>
                                    <p className="font-medium">{l.toolName}</p>
                                    <p className="text-xs text-slate-500">
                                        {l.borrowerName} ← {l.ownerName} · {l.startDate} → {l.endDate}
                                    </p>
                                </div>
                                <span className="badge bg-slate-100 text-slate-600">{l.status}</span>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            <section>
                <h2 className="text-lg font-semibold mb-3">Users</h2>
                {users === undefined ? (
                    <div className="skeleton h-20" />
                ) : (
                    <div className="grid gap-2">
                        {users.map((u: any) => (
                            <div key={u._id} className="card p-4 flex items-center justify-between">
                                <div>
                                    <p className="font-medium">{u.name}</p>
                                    <p className="text-xs text-slate-500">{u.email} · {u.role}</p>
                                </div>
                                {!u.trustedLender && (
                                    <button
                                        className="btn btn-ghost btn-sm"
                                        onClick={() => markTrusted({ userId: u._id })}
                                    >
                                        Mark Trusted Lender
                                    </button>
                                )}
                                {u.trustedLender && (
                                    <span className="badge bg-teal-100 text-teal-800">★ Trusted</span>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}

export default function AdminPage() {
    return (
        <>
            <Header />
            <main className="max-w-4xl mx-auto px-4 py-8">
                <h1 className="text-2xl font-bold mb-6">Admin</h1>
                <AuthGate>
                    <AdminContent />
                </AuthGate>
            </main>
        </>
    );
}