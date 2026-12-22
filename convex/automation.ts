// convex/automation.ts
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const listOverdue = query({
    args: {},
    handler: async (ctx) => {
        const all = await ctx.db.query("borrowRequests")
            .withIndex("by_status", q => q.eq("status", "approved")).collect();
        const now = Date.now();
        return all.filter(r => new Date(r.endDate).getTime() < now);
    },
});

export const markOverdue = mutation({
    args: { requestId: v.id("borrowRequests") },
    handler: async (ctx, { requestId }) => {
        await ctx.db.patch(requestId, { status: "overdue" });
    },
});

export const logReminder = mutation({
    args: {
        loanId: v.id("borrowRequests"),
        idempotencyKey: v.string(),
        message: v.string(),
    },
    handler: async (ctx, { loanId, idempotencyKey, message }) => {
        const existing = await ctx.db.query("idempotencyKeys")
            .withIndex("by_key", q => q.eq("key", idempotencyKey)).unique();
        if (existing) return { duplicate: true };
        await ctx.db.insert("idempotencyKeys", { key: idempotencyKey, createdAt: Date.now() });
        await ctx.db.patch(loanId, { reminderSentAt: Date.now() });
        await ctx.db.insert("automationLogs", {
            loanId, type: "reminder_sent", message, createdAt: Date.now(),
        });
        return { duplicate: false };
    },
});

export const logsForLoan = query({
    args: { loanId: v.id("borrowRequests") },
    handler: async (ctx, { loanId }) => {
        return await ctx.db.query("automationLogs")
            .withIndex("by_loan", q => q.eq("loanId", loanId)).collect();
    },
});