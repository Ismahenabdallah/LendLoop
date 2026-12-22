"use client";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Header } from "@/components/Header";
import { EmptyState } from "@/components/EmptyState";
import { AuthGate } from "@/components/AuthGate";

function IncomingContent() {
    const reqs = useQuery(api.requests.incoming);
    const setStatus = useMutation(api.requests.setStatus);

    if (reqs === undefined) {
        return (
            <div className="grid gap-3">
                {[1, 2, 3].map(i => <div key={i} className="skeleton h-20" />)}
            </div>
        );
    }

    if (reqs.length === 0) {
        return <EmptyState icon="📥" title="No incoming requests" subtitle="When someone requests your tool, it will appear here." />;
    }

    return (
        <div className="grid gap-3">
            {reqs.map((r: any) => (
                <div key={r._id} className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in-up">
                    <div>
                        <p className="font-medium text-slate-900">{r.toolName}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                            by {r.borrowerName} · {r.startDate} → {r.endDate}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        {r.status === "pending" && (
                            <>
                                <button
                                    className="btn btn-primary btn-sm"
                                    onClick={() => setStatus({ requestId: r._id, status: "approved" })}
                                >
                                    Approve
                                </button>
                                <button
                                    className="btn btn-ghost btn-sm"
                                    onClick={() => setStatus({ requestId: r._id, status: "declined" })}
                                >
                                    Decline
                                </button>
                            </>
                        )}
                        {r.status === "approved" && (
                            <button
                                className="btn btn-primary btn-sm"
                                onClick={() => setStatus({ requestId: r._id, status: "returned" })}
                            >
                                Mark returned
                            </button>
                        )}
                        {r.status !== "pending" && r.status !== "approved" && (
                            <span className="badge bg-slate-100 text-slate-600">{r.status}</span>
                        )}
                    </div>
                </div>
            ))}
        </div>
    );
}

export default function Incoming() {
    return (
        <>
            <Header />
            <main className="max-w-4xl mx-auto px-4 py-8">
                <h1 className="text-2xl font-bold mb-6">Incoming Requests</h1>
                <AuthGate>
                    <IncomingContent />
                </AuthGate>
            </main>
        </>
    );
}