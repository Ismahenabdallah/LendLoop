"use client";
import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Show, SignInButton } from "@clerk/nextjs";
import { Header } from "@/components/Header";
import { EmptyState } from "@/components/EmptyState";

export default function Home() {
  const tools = useQuery(api.tools.listPublic);

  return (
    <>
      <Header />
      <main className="max-w-6xl mx-auto px-4 py-14">
        <section className="text-center mb-16 animate-fade-in-up">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse" />
            Neighborhood tool-lending board
          </div>
          <h1 className="text-4xl md:text-6xl font-bold text-slate-900 tracking-tight">
            Borrow what you need.<br />
            <span className="text-teal-700">Lend what you don&apos;t.</span>
          </h1>
          <p className="mt-5 text-slate-500 max-w-xl mx-auto text-lg">
            List your tools, request what you need, and let automated reminders handle the rest.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Show when="signed-out">
              <SignInButton mode="modal">
                <button className="btn btn-primary px-6 py-3 text-base">
                  Sign in to lend or borrow
                </button>
              </SignInButton>
            </Show>
            <Show when="signed-in">
              <Link href="/tools" className="btn btn-primary px-6 py-3 text-base">
                Browse all tools →
              </Link>
            </Show>
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-semibold">Available tools</h2>
            <span className="text-xs text-slate-400">
              {tools ? `${tools.length} listed` : "loading..."}
            </span>
          </div>

          {tools === undefined ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="card p-5 flex flex-col gap-3">
                  <div className="skeleton h-5 w-2/3" />
                  <div className="skeleton h-5 w-1/3 rounded-full" />
                </div>
              ))}
            </div>
          ) : tools.length === 0 ? (
            <EmptyState
              icon="🧰"
              title="No tools listed yet"
              subtitle="Be the first to share a tool with your neighbors."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {tools.map((t: { _id: string; name: string; category: string }) => (
                <div key={t._id} className="card card-hover p-5 animate-fade-in-up">
                  <h3 className="font-semibold text-slate-900">{t.name}</h3>
                  <span className="badge bg-slate-100 text-slate-600 mt-2 inline-flex">
                    {t.category}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}