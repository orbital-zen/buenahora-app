import type { APIRoute } from "astro";
import { currentUser, json, payload, sameOrigin } from "@/lib/api/server";
import { canWrite, sectionForKey } from "@/lib/permissions";
const validKey = (key: unknown) =>
  typeof key === "string" &&
  /^(settings|(?:events|focus):[a-zA-Z0-9 _-]{1,100})$/.test(
    key,
  );
export const GET: APIRoute = async (ctx) => {
  const user = await currentUser(ctx);
  if (!user) return json({ error: "Inicia sesión" }, 401);
  try {
    const query = "documents?limit=1000&depth=0&where[deletedAt][exists]=false";
    const [documents, branding] = await Promise.all([payload(ctx, query), payload(ctx, "branding")]);
    // Never drop documents silently when a workspace holds more than one page of them.
    for (let page = 2; documents.hasNextPage && page <= 50; page++) {
      const next = await payload(ctx, query + "&page=" + page);
      documents.docs.push(...next.docs);
      documents.hasNextPage = next.hasNextPage;
    }
    return json({...documents,palette:branding.palette});
  } catch {
    return json({ error: "Servicio no disponible" }, 503);
  }
};
export const PUT: APIRoute = async (ctx) => {
  if (!sameOrigin(ctx)) return json({ error: "Origen inválido" }, 403);
  const user = await currentUser(ctx);
  if (!user) return json({ error: "Inicia sesión" }, 401);
  try {
    if (Number(ctx.request.headers.get("content-length")) > 2200000)
      return json({ error: "Documento demasiado grande" }, 413);
    // content-length is absent on chunked uploads, so the real size is checked after reading.
    const raw = await ctx.request.text();
    if (raw.length > 2200000) return json({ error: "Documento demasiado grande" }, 413);
    const { key, value } = JSON.parse(raw);
    const section = sectionForKey(key);
    if (!section || !canWrite(user, section))
      return json({ error: "No puedes modificar esta sección." }, 403);
    if (
      !validKey(key) ||
      !value ||
      typeof value !== "object" ||
      JSON.stringify(value).length > 2100000
    )
      return json({ error: "Documento inválido" }, 400);
    const found = await payload(
      ctx,
      "documents?limit=1&depth=0&where[key][equals]=" + encodeURIComponent(key),
    );
    const body = JSON.stringify({
      key,
      value,
      deletedAt: null,
      trashGroup: null,
    });
    if (found.docs[0])
      return json(
        await payload(ctx, "documents/" + found.docs[0].id, {
          method: "PATCH",
          body,
        }),
      );
    return json(await payload(ctx, "documents", { method: "POST", body }));
  } catch {
    return json({ error: "No se pudo guardar" }, 503);
  }
};
export const DELETE: APIRoute = async ctx => {
 if(!sameOrigin(ctx))return json({error:'Solicitud no válida.'},403);
 const user=await currentUser(ctx);if(!user)return json({error:'Inicia sesión.'},401);
 try{const {key}=await ctx.request.json();if(typeof key!=='string'||!key.startsWith('events:')||!canWrite(user,'calendar'))return json({error:'No puedes eliminar esta información.'},403);
 const found=await payload(ctx,'documents?limit=1&depth=0&where[key][equals]='+encodeURIComponent(key));
 if(!found.docs[0])return json({error:'Evento no disponible.'},404);
 await payload(ctx,'documents/'+found.docs[0].id,{method:'PATCH',body:JSON.stringify({deletedAt:new Date().toISOString()})});return json({ok:true});
 }catch{return json({error:'No pudimos eliminar el evento.'},503);}
};
