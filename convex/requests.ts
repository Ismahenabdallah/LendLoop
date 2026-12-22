import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { ConvexError } from "convex/values";
import {
    requireUser,
    requireRequestParticipant,
    requireAdmin,
} from "./guards";
import { signPayload } from "../lib/hmac";

async function notifyN8n(payload: any) {
    const url = process.env.N8N_WEBHOOK_URL;
    const secret = process.env.N8N_HMAC_SECRET;
    if (!url || !secret) return;
    const body = JSON.stringify(payload);
    const sig = await signPayload(body, secret);
    try {
        await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-Signature": sig },
            body,
        });
    } catch (e) {
        console.error("n8n notify failed", e);
    }
}

export const create = mutation({
    args: {
        toolId: v.id("tools"),
        startDate: v.string(),
        endDate: v.string(),
    },
    handler: async (ctx, { toolId, startDate, endDate }) => {
        const user = await requireUser(ctx); // ← guard
        const tool = await ctx.db.get(toolId);
        if (!tool || tool.removed) throw new ConvexError("Tool not available");
        if (tool.ownerId === user._id)
            throw new ConvexError("Can't borrow your own tool"); // ← business rule

        const owner = await ctx.db.get(tool.ownerId);
        const id = await ctx.db.insert("borrowRequests", {
            toolId,
            borrowerId: user._id,
            ownerId: tool.ownerId,
            startDate,
            endDate,
            status: "pending",
        });

        await notifyN8n({
            event: "request_created",
            requestId: id,
            toolName: tool.name,
            ownerEmail: owner?.email ?? "",
            borrowerEmail: user.email,
            borrowerName: user.name,
            startDate,
            endDate,
        });
        return id;
    },
});

export const myRequests = query({
    args: {},
    handler: async (ctx) => {
        const user = await requireUser(ctx); // ← guard
        const reqs = await ctx.db
            .query("borrowRequests")
            .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
            .collect();
        return await Promise.all(
            reqs.map(async (r) => {
                const tool = await ctx.db.get(r.toolId);
                return { ...r, toolName: tool?.name ?? "Unknown" };
            })
        );
    },
});

export const incoming = query({
    args: {},
    handler: async (ctx) => {
        const user = await requireUser(ctx); // ← guard
        const reqs = await ctx.db
            .query("borrowRequests")
            .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
            .collect();
        return await Promise.all(
            reqs.map(async (r) => {
                const tool = await ctx.db.get(r.toolId);
                const borrower = await ctx.db.get(r.borrowerId);
                return {
                    ...r,
                    toolName: tool?.name ?? "Unknown",
                    borrowerName: borrower?.name ?? "Unknown",
                };
            })
        );
    },
});

// Admin only
export const allLoans = query({
    args: {},
    handler: async (ctx) => {
        await requireAdmin(ctx); // ← strict admin guard
        const reqs = await ctx.db.query("borrowRequests").collect();
        return await Promise.all(
            reqs.map(async (r) => {
                const tool = await ctx.db.get(r.toolId);
                const borrower = await ctx.db.get(r.borrowerId);
                const owner = await ctx.db.get(r.ownerId);
                return {
                    ...r,
                    toolName: tool?.name ?? "Unknown",
                    borrowerName: borrower?.name ?? "Unknown",
                    ownerName: owner?.name ?? "Unknown",
                };
            })
        );
    },
});

export const setStatus = mutation({
    args: {
        requestId: v.id("borrowRequests"),
        status: v.union(
            v.literal("approved"),
            v.literal("declined"),
            v.literal("returned"),
            v.literal("overdue")
        ),
    },
    handler: async (ctx, { requestId, status }) => {
        const { user, request } = await requireRequestParticipant(ctx, requestId); // ← guard

        const isOwner = request.ownerId === user._id;
        const isAdmin = user.role === "admin";

        // Business rules: check who can change to which status
        if (status === "approved" || status === "declined") {
            if (!isOwner && !isAdmin)
                throw new ConvexError("Only the tool owner can approve/decline");
        }
        if (status === "returned") {
            if (!isOwner && !isAdmin)
                throw new ConvexError("Only the tool owner can mark returned");
        }
        if (status === "overdue") {
            if (!isAdmin)
                throw new ConvexError("Only admin can mark overdue");
        }

        await ctx.db.patch(requestId, { status });

        const tool = await ctx.db.get(request.toolId);
        const owner = await ctx.db.get(request.ownerId);
        const borrower = await ctx.db.get(request.borrowerId);

        await notifyN8n({
            event: "request_status_changed",
            requestId,
            status,
            toolName: tool?.name ?? "",
            ownerEmail: owner?.email ?? "",
            borrowerEmail: borrower?.email ?? "",
        });
    },
});