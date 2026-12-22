import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
    users: defineTable({
        clerkId: v.string(),
        email: v.string(),
        name: v.string(),
        role: v.union(v.literal("user"), v.literal("admin")),
        trustedLender: v.boolean(),
    }).index("by_clerk", ["clerkId"]),

    tools: defineTable({
        ownerId: v.id("users"),
        name: v.string(),
        category: v.string(),
        condition: v.string(),
        description: v.string(),
        removed: v.boolean(),
    }).index("by_owner", ["ownerId"]).index("by_category", ["category"]),

    borrowRequests: defineTable({
        toolId: v.id("tools"),
        borrowerId: v.id("users"),
        ownerId: v.id("users"),
        startDate: v.string(),
        endDate: v.string(),
        status: v.union(
            v.literal("pending"), v.literal("approved"),
            v.literal("declined"), v.literal("returned"), v.literal("overdue")
        ),
        reminderSentAt: v.optional(v.number()),
    }).index("by_owner", ["ownerId"])
        .index("by_borrower", ["borrowerId"])
        .index("by_status", ["status"]),

    automationLogs: defineTable({
        loanId: v.id("borrowRequests"),
        type: v.string(),
        message: v.string(),
        createdAt: v.number(),
    }).index("by_loan", ["loanId"]),

    idempotencyKeys: defineTable({
        key: v.string(),
        createdAt: v.number(),
    }).index("by_key", ["key"]),
});