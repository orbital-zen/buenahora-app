import type { APIRoute } from "astro";
import { currentUser, json, sameOrigin, payload } from "@/lib/saas/server";
export const GET: APIRoute = async (ctx) => {
  if (!(await currentUser(ctx))) return json({ error: "Inicia sesión." }, 401);
  try {
    return json(await payload(ctx, "native-workspace" + ctx.url.search));
  } catch {
    return json(
      {
        error:
          "No pudimos cargar esta información. Revisa la conexión del backend y las migraciones.",
      },
      503,
    );
  }
};
export const POST: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return json({ error: "Origen no permitido." }, 403);
  if (!(await currentUser(ctx))) return json({ error: "Inicia sesión." }, 401);
  try {
    const raw = await ctx.request.text();
    if (raw.length > 16000)
      return json({ error: "Solicitud demasiado grande." }, 413);
    const b = JSON.parse(raw);
    if (
      ![
        "preferences",
        "new-conversation",
        "rename",
        "delete",
        "draft",
        "tool",
        "confirm",
        "dismiss",
      ].includes(b.action)
    )
      return json({ error: "Operación no disponible." }, 403);
    const base = (await import("@/lib/saas/server")).setting(
      ctx,
      "PAYLOAD_URL",
    );
    const token = ctx.cookies.get("orbita_session")?.value;
    const r = await fetch(base.replace(/\/$/, "") + "/api/native-workspace", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "JWT " + token,
      },
      body: raw,
      signal: AbortSignal.timeout(25000),
      redirect: "error",
    });
    return json(await r.json(), r.status);
  } catch {
    return json(
      {
        error:
          "No pudimos completar la solicitud. Conserva los datos y vuelve a intentarlo.",
      },
      503,
    );
  }
};
