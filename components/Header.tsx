"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Show, UserButton, SignInButton } from "@clerk/nextjs";
import { useConvexAuth } from "convex/react";

const LINKS = [
    { href: "/tools", label: "Tools" },
    { href: "/my-listings", label: "My Listings" },
    { href: "/my-requests", label: "My Requests" },
    { href: "/incoming-requests", label: "Incoming" },
];

export function Header() {
    const pathname = usePathname();
    const { isAuthenticated } = useConvexAuth();

    return (
        <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-slate-200">
            <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
                <Link href="/" className="font-bold text-xl text-teal-700 flex items-center gap-2">
                    <span className="w-8 h-8 rounded-lg bg-teal-600 text-white flex items-center justify-center text-sm">
                        LL
                    </span>
                    LendLoop
                </Link>

                {isAuthenticated && (
                    <nav className="hidden md:flex items-center gap-1">
                        {LINKS.map((l) => {
                            const active = pathname === l.href;
                            return (
                                <Link
                                    key={l.href}
                                    href={l.href}
                                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${active
                                        ? "bg-teal-50 text-teal-700"
                                        : "text-slate-600 hover:text-teal-700 hover:bg-slate-50"
                                        }`}
                                >
                                    {l.label}
                                </Link>
                            );
                        })}
                    </nav>
                )}

                <div className="flex items-center gap-3">
                    <Show when="signed-out">
                        <SignInButton mode="modal">
                            <button className="btn btn-primary">Sign in</button>
                        </SignInButton>
                    </Show>
                    <Show when="signed-in">
                        <UserButton afterSignOutUrl="/" />
                    </Show>
                </div>
            </div>

            {isAuthenticated && (
                <nav className="md:hidden flex overflow-x-auto gap-1 px-4 pb-2 -mt-1">
                    {LINKS.map((l) => {
                        const active = pathname === l.href;
                        return (
                            <Link
                                key={l.href}
                                href={l.href}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${active ? "bg-teal-50 text-teal-700" : "text-slate-500"
                                    }`}
                            >
                                {l.label}
                            </Link>
                        );
                    })}
                </nav>
            )}
        </header>
    );
}