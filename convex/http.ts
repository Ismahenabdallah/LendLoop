import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api } from "./_generated/api";
import { verifySignature } from "../lib/hmac";

const http = httpRouter();

http.route({
    path: "/overdueLoans",
    method: "GET",
    handler: httpAction(async (ctx, req) => {
        const sig = req.headers.get("x-signature") ?? "";
        const secret = process.env.CONVEX_HMAC_SECRET!;
        const body = "GET:/overdueLoans";
        const ok = await verifySignature(body, sig, secret);  // ← await
        if (!ok) return new Response("Unauthorized", { status: 401 });
        const loans = await ctx.runQuery(api.automation.listOverdue, {});
        return new Response(JSON.stringify(loans), { status: 200 });
    }),
});

http.route({
    path: "/logReminder",
    method: "POST",
    handler: httpAction(async (ctx, req) => {
        const sig = req.headers.get("x-signature") ?? "";
        const secret = process.env.CONVEX_HMAC_SECRET!;
        const raw = await req.text();
        const ok = await verifySignature(raw, sig, secret);  // ← await
        if (!ok) return new Response("Unauthorized", { status: 401 });
        const { loanId, idempotencyKey, message } = JSON.parse(raw);
        const result = await ctx.runMutation(api.automation.logReminder, {
            loanId, idempotencyKey, message,
        });
        return new Response(JSON.stringify(result), { status: 200 });
    }),
});

export default http;