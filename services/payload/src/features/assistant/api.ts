import type { Endpoint, PayloadRequest } from "payload";
import { randomUUID, createHmac, timingSafeEqual } from "node:crypto";
import { reservationPool as db } from "../appointments/store.ts";
import { reservationsGET, reservationsPOST } from "../appointments/api.ts";
import { billingEndpoint } from "../billing/api.ts";
import { moduleGranted } from "../../modules/grants.ts";
import { canView, isAdmin } from "../../access/permissions.ts";
import {
  tenantOf,
  permittedTools,
  validToolInput,
  type ToolName,
  toolRegistry,
} from "./policy.ts";
import {
  widgetDefinitions,
  validPreferences,
  businessDay,
  periodStart,
} from "./contracts.ts";
class WorkspaceError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}
const reply = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const uuid = (value: unknown) =>
  typeof value === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
const requestWith = (
  req: PayloadRequest,
  query: Record<string, any> = {},
  body?: any,
) =>
  ({
    ...req,
    headers: req.headers,
    user: req.user,
    payload: req.payload,
    context: req.context,
    url:
      "http://internal/api/orbita-reservations?" +
      new URLSearchParams(
        Object.entries(query)
          .filter(([, v]) => v !== undefined)
          .map(([k, v]) => [k, String(v)]),
      ),
    json: async () => body,
  }) as PayloadRequest;
async function decoded(response: Response) {
  const value = await response.json();
  if (!response.ok)
    throw new WorkspaceError(
      value.error || "No pudimos consultar la información.",
      response.status,
    );
  return value;
}
async function modules(req: PayloadRequest) {
  const ids = await Promise.all(
    ["reservations", "billing-cl", "clinical-records"].map(async (id) =>
      (await moduleGranted(req, id)) ? id : null,
    ),
  );
  return ids.filter(Boolean) as string[];
}
async function reservation(req: PayloadRequest, q: Record<string, any> = {}) {
  return decoded(await reservationsGET(requestWith(req, q)));
}
async function documents(req: PayloadRequest, id?: number) {
  const value = await decoded(
    await billingEndpoint(req, {
      action: "history",
      ...(id ? { documentId: id } : {}),
    }),
  );
  if (!Array.isArray(value))
    throw new WorkspaceError("Facturación no está configurada.", 409);
  return value;
}
async function summary(
  req: PayloadRequest,
  enabled: string[],
  source?: string,
) {
  const available = widgetDefinitions
    .filter(
      (w) =>
        canView(req.user, w.permission) &&
        (w.id!=='fichas'||isAdmin(req.user)) &&
        (!w.module || enabled.includes(w.module)),
    )
    .map((w) => w.id);
  const result: any = {
    available,
    role: req.user!.role,
    timezone: "America/Santiago",
    currency: "CLP",
    sources: {},
    updatedAt: new Date().toISOString(),
  };
  const settled = await Promise.allSettled([
    source !== "billing" &&
    enabled.includes("reservations") &&
    canView(req.user, "calendar")
      ? reservation(req, { action: "dashboard" })
      : Promise.resolve(null),
    source !== "reservations" &&
    enabled.includes("billing-cl") &&
    isAdmin(req.user)
      ? documents(req)
      : Promise.resolve(null),
  ]);
  const [schedule, billing] = settled;
  if (schedule.status === "fulfilled" && schedule.value) {
    result.schedule = schedule.value;
    result.timezone = result.schedule.timezone;
    result.currency = result.schedule.currency;
    result.sources.reservations = "ready";
  } else
    result.sources.reservations =
      schedule.status === "rejected" ? "error" : "unavailable";
  if (billing.status === "fulfilled" && billing.value) {
    result.documents = billing.value.map(safeDocument);
    result.sources.billing = "ready";
    const today = businessDay(new Date(), result.timezone);
    try {
      result.billingToday = await decoded(
        await billingEndpoint(req, {
          action: "workspace-summary",
          period:"today",
          from: today,
          to: today,
          timezone: result.timezone,
        }),
      );
    } catch {
      result.sources.billing = "error";
    }
  } else
    result.sources.billing =
      billing.status === "rejected" ? "error" : "unavailable";
  result.today = businessDay(new Date(), result.timezone);
  return result;
}
async function ownedConversation(req: PayloadRequest, id: unknown) {
  if (!uuid(id)) throw new WorkspaceError("Conversación no válida.");
  const found = await db.query(
    "SELECT * FROM native_conversations WHERE id=$1 AND workspace_id=$2 AND user_id=$3 AND expires_at>now()",
    [id, tenantOf(req.user), req.user!.id],
  );
  if (!found.rows[0])
    throw new WorkspaceError("Conversación no disponible.", 404);
  return found.rows[0];
}
export async function executeTool(
  req: PayloadRequest,
  name: ToolName,
  input: any,
  enabled: string[],
  conversation?: string,
) {
  if (
    !Object.hasOwn(toolRegistry, name) ||
    !permittedTools(req.user!, enabled).includes(name)
  )
    throw new WorkspaceError("No tienes permiso para esta consulta.", 403);
  if (!validToolInput(name, input))
    throw new WorkspaceError("Revisa los datos de la solicitud.");
  if (name === "getBusinessContext") {
    const r =
      enabled.includes("reservations") && canView(req.user, "calendar")
        ? await reservation(req, { day: businessDay(new Date()) })
        : null;
    const timezone = r?.settings?.timezone || "America/Santiago";
    return {
      type: "Summary",
      source: "Configuración del negocio",
      data: {
        timezone,
        locale: "es-CL",
        currency: r?.settings?.currency || "CLP",
        modules: enabled,
        role: req.user!.role,
        today: businessDay(new Date(), timezone),
      },
    };
  }
  if (
    ["getTodaySummary", "getPendingActions", "getBusinessInsights"].includes(
      name,
    )
  ) {
    const s = await summary(req, enabled);
    return {
      type: "Summary",
      source: "Reservas y registro tributario",
      period: s.today,
      data: s,
    };
  }
  if (["getServices", "getProfessionals"].includes(name)) {
    const r = await reservation(req, { day: businessDay(new Date()) });
    return {
      type: "DataTable",
      source: "Catálogo de reservas · hasta 100 resultados",
      data: r.catalog
        .filter(
          (c: any) =>
            c.active &&
            c.kind === (name === "getServices" ? "service" : "professional"),
        )
        .slice(0, 100)
        .map((c: any) => ({ id: c.id, name: c.name })),
    };
  }
  if (name === "getAvailability") {
    const r = await reservation(req, {
      action: "availability",
      day: input.day,
      service: input.serviceId,
      professional: input.professionalId,
      location: input.locationId,
      booking: input.id,
      quantity: input.quantity,
    });
    return {
      type: "AvailabilityPicker",
      source: "Motor de disponibilidad",
      period: input.day,
      data: {
        ...r,
        bookingId: input.id,
        serviceId: input.serviceId,
        professionalId: input.professionalId ?? r.professionalId,
        locationId: input.locationId,
      },
    };
  }
  if (name === "getAppointmentDetails") {
    const r = await reservation(req, {
      action: "booking-details",
      id: input.id,
    });
    return {
      type: "AppointmentCard",
      source: "Reservas",
      data: safeBooking(r.booking),
    };
  }
  if (["getAppointments", "getPendingAppointments"].includes(name)) {
    const config = await reservation(req, { action: "dashboard" });
    const day = input.day || businessDay(new Date(), config.timezone);
    const r = await reservation(req, {
      day,
      period: input.period === "week" ? "week" : "today",
      ...(input.professionalId ? { professional: input.professionalId } : {}),
    });
    return {
      type: "AppointmentList",
      source: "Reservas",
      period: day,
      data: {
        rows: r.bookings
          .filter(
            (b: any) =>
              name !== "getPendingAppointments" || b.status === "pending",
          )
          .map(safeBooking),
        total: r.total,
        limit: 100,
        timezone: r.settings.timezone,
      },
    };
  }
  if (name.startsWith("getTax") || name === "getBillingSummary") {
    if (name === "getBillingSummary") {
      const timezone = (
        await executeTool(req, "getBusinessContext", {}, enabled)
      ).data.timezone;
      const day = businessDay(new Date(), timezone),
        from = periodStart(day, input.period || "week");
      const data = await decoded(
        await billingEndpoint(req, {
          action: "workspace-summary",
          period:input.period||"week",
          from,
          to: day,
          timezone,
        }),
      );
      return {
        type: "RevenueChart",
        source:
          "Libro tributario · boletas y facturas con folio; excluye notas de ajuste y rechazados. No representa pagos.",
        period: from + " — " + day,
        data,
      };
    }
    const rows = await documents(req, input.id);
    if (input.id) {
      const row = rows.find((r: any) => r.id === input.id);
      if (!row)
        throw new WorkspaceError(
          "Documento no disponible en el historial consultado.",
          404,
        );
      return {
        type: "TaxDocumentStatus",
        source: "Registro tributario",
        data: safeDocument(row),
      };
    }
    return {
      type: "TaxDocumentList",
      source: "Registro tributario · hasta 100 documentos",
      data: rows
        .filter((r: any) => !input.state || r.state === input.state)
        .map(safeDocument),
    };
  }
  // Writes are prepared only. No tool supplied to the model can bypass confirmation.
  let parameters: any, preview: any;
  if (name === "prepareAppointment") {
    const catalog = await reservation(req, { day: businessDay(new Date()) });
    const timezone = catalog.settings.timezone,
      day = businessDay(new Date(input.startAt), timezone);
    const available = await reservation(req, {
      action: "availability",
      day,
      service: input.serviceId,
      professional: input.professionalId,
      location: input.locationId,
      quantity: input.quantity || 1,
    });
    if (
      !available.slots.some(
        (slot: any) => Date.parse(slot.start) === Date.parse(input.startAt),
      )
    )
      throw new WorkspaceError(
        "Ese horario ya no está disponible. Consulta otros horarios.",
        409,
      );
    parameters = {
      action: "create-booking",
      serviceId: input.serviceId,
      professionalId: input.professionalId || null,
      locationId: input.locationId || null,
      startAt: input.startAt,
      customerName: input.customerName.trim(),
      customerEmail: input.customerEmail.toLowerCase(),
      quantity: input.quantity || 1,
      requestKey: randomUUID(),
      expectedAmount: available.amountMinor,
    };
    preview = {
      service: catalog.catalog.find((c: any) => c.id === input.serviceId)?.name,
      professional: catalog.catalog.find(
        (c: any) => c.id === input.professionalId,
      )?.name,
      customer: input.customerName,
      startAt: input.startAt,
      timezone,
      amount: available.amountMinor,
      currency: available.currency,
    };
  } else {
    const details = await reservation(req, {
      action: "booking-details",
      id: input.id,
    });
    const b = details.booking;
    parameters =
      name === "prepareCancellation"
        ? {
            action: "booking-status",
            id: b.id,
            version: b.version,
            status: "canceled",
            reason: input.reason || "",
          }
        : {
            action: "reschedule-booking",
            id: b.id,
            version: b.version,
            startAt: input.startAt,
            reason: input.reason || "",
          };
    preview = {
      service: b.details?.serviceName,
      professional: b.details?.professionalName,
      customer: b.customer_name,
      startAt: name === "prepareReschedule" ? input.startAt : b.start_at,
      previousStartAt: name === "prepareReschedule" ? b.start_at : undefined,
      timezone: b.details?.timezone || "America/Santiago",
    };
  }
  if (!conversation)
    throw new WorkspaceError(
      "Abre una conversación antes de preparar cambios.",
    );
  await ownedConversation(req, conversation);
  const id = randomUUID();
  await db.query(
    "INSERT INTO native_executions(id,workspace_id,user_id,conversation_id,tool,parameters) VALUES($1,$2,$3,$4,$5,$6)",
    [
      id,
      tenantOf(req.user),
      req.user!.id,
      conversation,
      name,
      JSON.stringify(parameters),
    ],
  );
  const card = {
    type: "ConfirmationCard",
    source: "Acción preparada · válida durante 10 minutos",
    data: { id, tool: name, parameters, preview },
  };
  await db.query(
    "INSERT INTO native_messages(id,conversation_id,role,content,components) VALUES($1,$2,$3,$4,$5)",
    [
      randomUUID(),
      conversation,
      "assistant",
      "Revisa los datos antes de confirmar.",
      JSON.stringify([card]),
    ],
  );
  return card;
}
export const safeBooking = (b: any) => ({
  id: b.id,
  customerName: b.customer_name,
  serviceId: b.service_id,
  professionalId: b.professional_id,
  locationId: b.location_id,
  quantity: b.quantity,
  timezone: b.details?.timezone,
  serviceName: b.details?.serviceName,
  professionalName: b.details?.professionalName,
  startAt: b.start_at,
  endAt: b.end_at,
  status: b.status,
  version: b.version,
});
export const safeDocument = (d: any) => ({
  id: d.id,
  type: d.type,
  folio: d.folio,
  state: d.state,
  amount: Number(d.amount),
  created_at: d.created_at,
  environment: d.environment,
  last_code: d.last_code,
});
export async function workspaceGET(req: PayloadRequest) {
  return handle(req, false);
}
export async function workspacePOST(req: PayloadRequest) {
  return handle(req, true);
}
async function handle(req: PayloadRequest, write: boolean) {
  try {
    if (
      !req.user ||
      req.user.disabled ||
      !tenantOf(req.user) ||
      !req.headers.get("authorization")?.startsWith("JWT ")
    )
      throw new WorkspaceError("Inicia sesión.", 401);
    const tenant = tenantOf(req.user),
      user = req.user.id;
    const enabled = await modules(req);
    if (!write) {
      const url = new URL(req.url!),
        action = url.searchParams.get("action") || "summary";
      if (action === "summary")
        return reply(
          await summary(
            req,
            enabled,
            url.searchParams.get("source") || undefined,
          ),
        );
      if (action === "tools")
        return reply({ tools: permittedTools(req.user, enabled) });
      if (action === "preferences") {
        const r = await db.query(
          "SELECT value,revision FROM native_preferences WHERE workspace_id=$1 AND user_id=$2",
          [tenant, user],
        );
        return reply(r.rows[0] || { value: null, revision: 0 });
      }
      if (action === "conversations") {
        const search = (url.searchParams.get("search") || "").slice(0, 120);
        return reply({
          conversations: (
            await db.query(
              "SELECT id,title,draft,updated_at,expires_at FROM native_conversations WHERE workspace_id=$1 AND user_id=$2 AND expires_at>now() AND title ILIKE $3 ORDER BY updated_at DESC LIMIT 100",
              [tenant, user, "%" + search.replace(/[\\%_]/g, "\\$&") + "%"],
            )
          ).rows,
        });
      }
      if (action === "messages") {
        const id = url.searchParams.get("id");
        await ownedConversation(req, id);
        const rows = (
          await db.query(
            "SELECT id,role,content,components,status,created_at FROM (SELECT * FROM native_messages WHERE conversation_id=$1 ORDER BY created_at DESC LIMIT 100) m ORDER BY created_at",
            [id],
          )
        ).rows;
        const executions = (
          await db.query(
            "SELECT id,CASE WHEN state='prepared' AND expires_at<now() THEN 'expired' ELSE state END AS state FROM native_executions WHERE conversation_id=$1 AND workspace_id=$2 AND user_id=$3",
            [id, tenant, user],
          )
        ).rows;
        for (const row of rows)
          row.components = row.components.map((c: any) =>
            c.type === "ConfirmationCard"
              ? {
                  ...c,
                  data: {
                    ...c.data,
                    state:
                      executions.find((e: any) => e.id === c.data.id)?.state ||
                      "expired",
                  },
                }
              : c,
          );
        return reply({ messages: rows });
      }
      throw new WorkspaceError("Consulta no disponible.", 404);
    }
    const raw = await req.text!();
    if (raw.length > 80000)
      throw new WorkspaceError("Solicitud demasiado grande.", 413);
    const b = JSON.parse(raw);
    if (!b || typeof b !== "object" || Array.isArray(b))
      throw new WorkspaceError("Solicitud no válida.");
    if (b.action === "preferences") {
      if (
        !validPreferences(b.value) ||
        !Number.isInteger(b.revision) ||
        b.revision < 0
      )
        throw new WorkspaceError("Configuración no válida.");
      const r =
        b.revision === 0
          ? await db.query(
              "INSERT INTO native_preferences(workspace_id,user_id,value) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING revision",
              [tenant, user, JSON.stringify(b.value)],
            )
          : await db.query(
              "UPDATE native_preferences SET value=$1,revision=revision+1,updated_at=now() WHERE workspace_id=$2 AND user_id=$3 AND revision=$4 RETURNING revision",
              [JSON.stringify(b.value), tenant, user, b.revision],
            );
      if (!r.rows[0])
        throw new WorkspaceError(
          "Tu configuración cambió en otro dispositivo. Actualiza antes de guardar.",
          409,
        );
      return reply({ revision: r.rows[0].revision });
    }
    if (b.action === "new-conversation") {
      const id = randomUUID();
      await db.query(
        "INSERT INTO native_conversations(id,workspace_id,user_id,title) VALUES($1,$2,$3,$4)",
        [id, tenant, user, "Nueva conversación"],
      );
      return reply({ id, title: "Nueva conversación", draft: "" });
    }
    if (["rename", "delete", "draft", "message"].includes(b.action)) {
      const c = await ownedConversation(req, b.id);
      if (b.action === "delete") {
        await db.query(
          "DELETE FROM native_conversations WHERE id=$1 AND workspace_id=$2 AND user_id=$3",
          [c.id, tenant, user],
        );
        return reply({ deleted: true });
      }
      if (b.action === "rename") {
        if (
          typeof b.title !== "string" ||
          !b.title.trim() ||
          b.title.length > 120
        )
          throw new WorkspaceError("Revisa el título.");
        await db.query(
          "UPDATE native_conversations SET title=$1,updated_at=now() WHERE id=$2",
          [b.title.trim(), c.id],
        );
      }
      if (b.action === "draft") {
        if (typeof b.text !== "string" || b.text.length > 8000)
          throw new WorkspaceError("El borrador es demasiado largo.");
        await db.query("UPDATE native_conversations SET draft=$1 WHERE id=$2", [
          b.text,
          c.id,
        ]);
      }
      // Browser may persist user text only. Assistant messages are written by the trusted AI server route.
      if (b.action === "message")
        throw new WorkspaceError(
          "Los mensajes se guardan desde el servidor del asistente.",
          403,
        );
      return reply({ ok: true });
    }
    if (b.action === "tool") {
      const started = Date.now();
      try {
        const result = await executeTool(
          req,
          b.name,
          b.input || {},
          enabled,
          b.conversation,
        );
        await db.query(
          "INSERT INTO native_audit(workspace_id,user_id,action,result,duration_ms) VALUES($1,$2,$3,'complete',$4)",
          [tenant, user, String(b.name).slice(0, 80), Date.now() - started],
        );
        return reply(result);
      } catch (error) {
        await db.query(
          "INSERT INTO native_audit(workspace_id,user_id,action,result,duration_ms) VALUES($1,$2,$3,'error',$4)",
          [tenant, user, "tool-denied-or-failed", Date.now() - started],
        );
        throw error;
      }
    }
    if (b.action === "turn") {
      // Internal JWT-authenticated BFF persistence; role is always user.
      const c = await ownedConversation(req, b.id);
      if (typeof b.text !== "string" || !b.text.trim() || b.text.length > 8000)
        throw new WorkspaceError(
          "Escribe una consulta de hasta 8000 caracteres.",
        );
      const count = await db.query(
        "INSERT INTO native_limits(workspace_id,user_id,bucket) VALUES($1,$2,floor(extract(epoch FROM now())/60)) ON CONFLICT(workspace_id,user_id,bucket) DO UPDATE SET count=native_limits.count+1 RETURNING count",
        [tenant, user],
      );
      if (count.rows[0].count > 12)
        throw new WorkspaceError("Espera un minuto antes de continuar.", 429);
      const daily = await db.query(
        "SELECT coalesce(sum(count),0)::integer AS count FROM native_limits WHERE workspace_id=$1 AND user_id=$2 AND bucket>=floor(extract(epoch FROM now())/60)-1440",
        [tenant, user],
      );
      if (daily.rows[0].count > 200)
        throw new WorkspaceError(
          "Alcanzaste el límite diario del asistente.",
          429,
        );
      await db.query(
        "INSERT INTO native_messages(id,conversation_id,role,content) VALUES($1,$2,$3,$4)",
        [randomUUID(), c.id, "user", b.text],
      );
      await db.query(
        "UPDATE native_conversations SET draft='',title=CASE WHEN title='Nueva conversación' THEN $1 ELSE title END,updated_at=now() WHERE id=$2",
        [b.text.slice(0, 80), c.id],
      );
      return reply({
        messages: (
          await db.query(
            "SELECT role,content FROM (SELECT role,content,created_at FROM native_messages WHERE conversation_id=$1 ORDER BY created_at DESC LIMIT 12) m ORDER BY created_at",
            [c.id],
          )
        ).rows,
      });
    }
    if (b.action === "assistant-message") {
      const secret = process.env.WORKSPACE_INTERNAL_SECRET;
      const signature = req.headers.get("x-workspace-signature") || "";
      const expected = secret
        ? createHmac("sha256", secret).update(raw).digest("hex")
        : "";
      if (
        !secret ||
        secret.length < 32 ||
        signature.length !== expected.length ||
        !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
      )
        throw new WorkspaceError("Operación de servidor no autorizada.", 403);
      await ownedConversation(req, b.id);
      if (
        typeof b.text !== "string" ||
        b.text.length > 24000 ||
        !Array.isArray(b.components) ||
        JSON.stringify(b.components).length > 60000
      )
        throw new WorkspaceError("Respuesta no válida.");
      await db.query(
        "INSERT INTO native_messages(id,conversation_id,role,content,components,status) VALUES($1,$2,$3,$4,$5,$6)",
        [
          randomUUID(),
          b.id,
          "assistant",
          b.text,
          JSON.stringify(b.components),
          ["complete", "stopped", "error"].includes(b.status)
            ? b.status
            : "error",
        ],
      );
      await db.query(
        "UPDATE native_conversations SET updated_at=now() WHERE id=$1",
        [b.id],
      );
      return reply({ ok: true });
    }
    if (b.action === "dismiss") {
      if (!uuid(b.id)) throw new WorkspaceError("Acción no válida.");
      await db.query(
        "UPDATE native_executions SET state='discarded' WHERE id=$1 AND workspace_id=$2 AND user_id=$3 AND state='prepared'",
        [b.id, tenant, user],
      );
      return reply({ ok: true });
    }
    if (b.action === "confirm") {
      if (!uuid(b.id)) throw new WorkspaceError("Confirmación no válida.");
      const existing = (
        await db.query(
          "SELECT * FROM native_executions WHERE id=$1 AND workspace_id=$2 AND user_id=$3",
          [b.id, tenant, user],
        )
      ).rows[0];
      if (!existing) throw new WorkspaceError("Acción no disponible.", 404);
      if (!permittedTools(req.user, enabled).includes(existing.tool))
        throw new WorkspaceError("Ya no tienes permiso para esta acción.", 403);
      if (existing.state === "complete")
        return reply({
          type: "ActionResult",
          source: "Reservas",
          data: existing.result,
        });
      const claim = await db.query(
        "UPDATE native_executions SET state='running',confirmed_at=now() WHERE id=$1 AND workspace_id=$2 AND user_id=$3 AND state='prepared' AND expires_at>now() RETURNING *",
        [b.id, tenant, user],
      );
      if (!claim.rows[0])
        throw new WorkspaceError(
          "Esta confirmación expiró o ya se está procesando. Consulta la agenda antes de reintentar.",
          409,
        );
      const start = Date.now();
      let response: any;
      try {
        if (existing.tool === "prepareAppointment") {
          const p = existing.parameters,
            config = await reservation(req, { day: businessDay(new Date()) });
          const quote = await reservation(req, {
            action: "availability",
            day: businessDay(new Date(p.startAt), config.settings.timezone),
            service: p.serviceId,
            professional: p.professionalId || undefined,
            location: p.locationId || undefined,
            quantity: p.quantity,
          });
          if (quote.amountMinor !== p.expectedAmount)
            throw new WorkspaceError(
              "El precio del servicio cambió. Prepara una nueva confirmación.",
              409,
            );
        }
        const r = await reservationsPOST(
          requestWith(req, {}, existing.parameters),
        );
        const result = await r.json();
        if (!r.ok)
          throw new WorkspaceError(
            result.error || "No pudimos completar la reserva.",
            r.status,
          );
        response = {
          ok: true,
          booking: safeBooking(result.booking),
          message: "La operación fue confirmada por el sistema de reservas.",
        };
        await db.query(
          "UPDATE native_executions SET state='complete',result=$1,completed_at=now() WHERE id=$2",
          [JSON.stringify(response), b.id],
        );
        await db.query(
          "INSERT INTO native_audit(workspace_id,user_id,action,execution_id,result,duration_ms) VALUES($1,$2,$3,$4,'complete',$5)",
          [tenant, user, existing.tool, b.id, Date.now() - start],
        );
        const component = {
          type: "ActionResult",
          source: "Reservas",
          data: response,
        };
        await db.query(
          "INSERT INTO native_messages(id,conversation_id,role,content,components) VALUES($1,$2,$3,$4,$5)",
          [
            randomUUID(),
            existing.conversation_id,
            "assistant",
            response.message,
            JSON.stringify([component]),
          ],
        );
        return reply(component);
      } catch (error) {
        await db.query(
          "UPDATE native_executions SET state='review' WHERE id=$1",
          [b.id],
        );
        throw error;
      }
    }
    throw new WorkspaceError("Operación no disponible.", 404);
  } catch (error) {
    return reply(
      {
        error:
          error instanceof WorkspaceError
            ? error.message
            : "No pudimos consultar el espacio de trabajo. Verifica la conexión y las migraciones.",
      },
      error instanceof WorkspaceError ? error.status : 503,
    );
  }
}
export const nativeWorkspaceEndpoints: Endpoint[] = [
  { path: "/native-workspace", method: "get", handler: workspaceGET },
  { path: "/native-workspace", method: "post", handler: workspacePOST },
];
