import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireAdmin } from "./guards";

// Admin: remove any tool 
export const removeAnyTool = mutation({
    args: { toolId: v.id("tools") },
    handler: async (ctx, { toolId }) => {
        await requireAdmin(ctx); // ← strict
        const tool = await ctx.db.get(toolId);
        if (!tool) throw new Error("Tool not found");
        await ctx.db.patch(toolId, { removed: true });
    },
});

// Admin: mark lender as Trusted
export const markTrustedLender = mutation({
    args: { userId: v.id("users") },
    handler: async (ctx, { userId }) => {
        await requireAdmin(ctx); // ← strict
        const target = await ctx.db.get(userId);
        if (!target) throw new Error("User not found");
        await ctx.db.patch(userId, { trustedLender: true });
    },
});

// Admin: view all users
export const listUsers = query({
    args: {},
    handler: async (ctx) => {
        await requireAdmin(ctx); // ← strict
        return await ctx.db.query("users").collect();
    },
});