"use client";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Header } from "@/components/Header";
import { EmptyState } from "@/components/EmptyState";
import { AuthGate } from "@/components/AuthGate";

const statusColors: Record<string, string> = {
    pending: "bg-slate-100 text-slate-600",
    approved: "bg-teal-100 text-teal-800",
    declined: "bg-red-100 text-red-700",
    returned: "bg-blue-100 text-blue-700",
    overdue: "bg-orange-100 text-orange-700",
};

function RequestsContent() {
    const reqs = useQuery(api.requests.myRequests);

    if (reqs === undefined) {
        return (
            <div className="grid gap-3">
                {[1, 2, 3].map(i => <div key={i} className="skeleton h-20" />)}
            </div>
        );
    }

    if (reqs.length === 0) {
        return <EmptyState icon="📨" title="No requests yet" subtitle="Browse tools and request to borrow." />;
    }

    return (
        <div className="grid gap-3">
            {reqs.map((r: any) => (
                <div key={r._id} className="card card-hover p-4 flex items-center justify-between animate-fade-in-up">
                    <div>
                        <p className="font-medium text-slate-900">{r.toolName}</p>
                        <p className="text-xs text-slate-500 mt-0.5">
                            {r.startDate} → {r.endDate}
                        </p>
                    </div>
                    <span className={`badge ${statusColors[r.status] ?? "bg-slate-100"}`}>
                        {r.status}
                    </span>
                </div>
            ))}
        </div>
    );
}

export default function MyRequests() {
    return (
        <>
            <Header />
            <main className="max-w-4xl mx-auto px-4 py-8">
                <h1 className="text-2xl font-bold mb-6">My Requests</h1>
                <AuthGate>
                    <RequestsContent />
                </AuthGate>
            </main>
        </>
    );
}