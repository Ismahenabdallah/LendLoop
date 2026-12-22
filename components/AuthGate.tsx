"use client";
import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";
import { SignInButton } from "@clerk/nextjs";

export function AuthGate({ children }: { children: React.ReactNode }) {
    return (
        <>
            <AuthLoading>
                <div className="max-w-6xl mx-auto px-4 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1, 2, 3].map(i => (
                        <div key={i} className="card p-5 flex flex-col gap-3">
                            <div className="skeleton h-5 w-2/3" />
                            <div className="skeleton h-4 w-1/2" />
                            <div className="skeleton h-4 w-full" />
                        </div>
                    ))}
                </div>
            </AuthLoading>
            <Unauthenticated>
                <div className="text-center py-20 px-4 animate-fade-in-up">
                    <div className="text-4xl mb-3">🔒</div>
                    <h2 className="text-xl font-semibold text-slate-800">Sign in required</h2>
                    <p className="text-sm text-slate-500 mt-1 mb-5">
                        Join LendLoop to lend and borrow tools in your neighborhood.
                    </p>
                    <SignInButton mode="modal">
                        <button className="btn btn-primary">Sign in</button>
                    </SignInButton>
                </div>
            </Unauthenticated>
            <Authenticated>{children}</Authenticated>
        </>
    );
}