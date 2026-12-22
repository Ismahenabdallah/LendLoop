// convex/guards.ts
import { ConvexError } from "convex/values";
import { QueryCtx, MutationCtx } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";

// ===== 1. Authentication =====
export async function requireAuth(ctx: QueryCtx | MutationCtx) {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
        throw new ConvexError("Not authenticated");
    }
    return identity;
}

// ===== 2. User exists  =====
export async function requireUser(ctx: QueryCtx | MutationCtx): Promise<Doc<"users">> {
    const identity = await requireAuth(ctx);
    const user = await ctx.db
        .query("users")
        .withIndex("by_clerk", (q) => q.eq("clerkId", identity.subject))
        .unique();
    if (!user) {
        throw new ConvexError("User not found");
    }
    return user;
}

// ===== 3. Admin only =====
export async function requireAdmin(ctx: QueryCtx | MutationCtx): Promise<Doc<"users">> {
    const user = await requireUser(ctx);
    if (user.role !== "admin") {
        throw new ConvexError("Forbidden: admin only");
    }
    return user;
}

// ===== 4. Ownership =====
export async function requireToolOwnerOrAdmin(
    ctx: QueryCtx | MutationCtx,
    toolId: Id<"tools">
): Promise<{ user: Doc<"users">; tool: Doc<"tools"> }> {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get(toolId);
    if (!tool) throw new ConvexError("Tool not found");
    if (tool.ownerId !== user._id && user.role !== "admin") {
        throw new ConvexError("Forbidden: not owner or admin");
    }
    return { user, tool };
}

// ===== 5. Request participation =====
export async function requireRequestParticipant(
    ctx: QueryCtx | MutationCtx,
    requestId: Id<"borrowRequests">
): Promise<{ user: Doc<"users">; request: Doc<"borrowRequests"> }> {
    const user = await requireUser(ctx);
    const request = await ctx.db.get(requestId);
    if (!request) throw new ConvexError("Request not found");
    const isOwner = request.ownerId === user._id;
    const isBorrower = request.borrowerId === user._id;
    const isAdmin = user.role === "admin";
    if (!isOwner && !isBorrower && !isAdmin) {
        throw new ConvexError("Forbidden: not a participant");
    }
    return { user, request };
}