import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import {
    requireUser,
    requireToolOwnerOrAdmin,
    requireAdmin,
} from "./guards";

// Public 
export const listPublic = query({
    args: {},
    handler: async (ctx) => {
        const tools = await ctx.db.query("tools").collect();
        return tools
            .filter((t) => !t.removed)
            .map((t) => ({ _id: t._id, name: t.name, category: t.category }));
    },
});

// Authenticated 
export const listAll = query({
    args: { category: v.optional(v.string()) },
    handler: async (ctx, { category }) => {
        await requireUser(ctx); // ← guard
        let tools = await ctx.db.query("tools").collect();
        tools = tools.filter((t) => !t.removed);
        if (category) tools = tools.filter((t) => t.category === category);
        return await Promise.all(
            tools.map(async (t) => {
                const owner = await ctx.db.get(t.ownerId);
                return {
                    ...t,
                    ownerName: owner?.name ?? "Unknown",
                    ownerTrusted: owner?.trustedLender ?? false,
                };
            })
        );
    },
});

export const myListings = query({
    args: {},
    handler: async (ctx) => {
        const user = await requireUser(ctx); // ← guard
        const tools = await ctx.db
            .query("tools")
            .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
            .collect();
        return tools.filter((t) => !t.removed);
    },
});

export const create = mutation({
    args: {
        name: v.string(),
        category: v.string(),
        condition: v.string(),
        description: v.string(),
    },
    handler: async (ctx, args) => {
        const user = await requireUser(ctx); // ← guard
        return await ctx.db.insert("tools", {
            ownerId: user._id,
            ...args,
            removed: false,
        });
    },
});

export const update = mutation({
    args: {
        toolId: v.id("tools"),
        name: v.string(),
        category: v.string(),
        condition: v.string(),
        description: v.string(),
    },
    handler: async (ctx, { toolId, ...rest }) => {
        await requireToolOwnerOrAdmin(ctx, toolId); // ← guard (owner or admin)
        await ctx.db.patch(toolId, rest);
    },
});

export const remove = mutation({
    args: { toolId: v.id("tools") },
    handler: async (ctx, { toolId }) => {
        await requireToolOwnerOrAdmin(ctx, toolId); // ← guard
        await ctx.db.patch(toolId, { removed: true });
    },
});