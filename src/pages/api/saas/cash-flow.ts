import type { APIRoute } from "astro";
import { json, sameOrigin, currentUser, setting, COOKIE } from "@/lib/api/server";
/** Proxy for the cash-flow module. Workspace and permissions are resolved by Payload from the session JWT. */
const handle: APIRoute = async (ctx) => {
  if (!(await currentUser(ctx))) return json({ error: "Inicia sesión." }, 401);
  if (ctx.request.method === "POST" && !sameOrigin(ctx))
    return json({ error: "Solicitud no válida." }, 403);
  try {
    const raw = ctx.request.method === "POST" ? await ctx.request.text() : undefined;
    if (raw && raw.length > 4000) return json({ error: "Solicitud demasiado extensa." }, 413);
    const months = ctx.url.searchParams.get("months") === "12" ? "12" : "6";
    const query = new URLSearchParams({
      months,
      page: ctx.url.searchParams.get("page") ?? "1",
      kind: ctx.url.searchParams.get("kind") ?? "all",
    });
    const res = await fetch(
      setting(ctx, "PAYLOAD_URL").replace(/\/$/, "") + "/api/cash-flow" + (ctx.request.method === "GET" ? "?" + query : ""),
      {
        method: ctx.request.method,
        headers: { "Content-Type": "application/json", Authorization: "JWT " + ctx.cookies.get(COOKIE)!.value },
        body: raw,
        redirect: "error",
        signal: AbortSignal.timeout(20000),
      },
    );
    return json(await res.json(), res.status);
  } catch {
    return json({ error: "No pudimos conectar con el flujo de caja. Intenta nuevamente." }, 503);
  }
};
export const GET = handle;
export const POST = handle;
