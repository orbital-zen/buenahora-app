import type { APIContext } from "astro";
import { createHmac } from "node:crypto";
import { getProvider } from "@/features/assistant/server/providers";
import { connection } from "@/lib/integrations/connections";
import { validOpenAIConnection } from "@/features/assistant/server/providers/openai-connection";
import { setting, COOKIE } from "@/lib/api/server";
export async function workspaceProvider(ctx: APIContext) {
  if (setting(ctx, "WORKSPACE_INTERNAL_SECRET").length < 32) return null;
  const stored = await connection(ctx, "openai");
  return stored && validOpenAIConnection(stored.credentials)
    ? getProvider(stored.credentials)
    : getProvider();
}
export async function backend(
  ctx: APIContext,
  body?: any,
  query = "",
  signal?: AbortSignal,
) {
  const raw = body ? JSON.stringify(body) : undefined;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: "JWT " + ctx.cookies.get(COOKIE)?.value,
  };
  if (body?.action === "assistant-message")
    headers["x-workspace-signature"] = createHmac(
      "sha256",
      setting(ctx, "WORKSPACE_INTERNAL_SECRET"),
    )
      .update(raw!)
      .digest("hex");
  const r = await fetch(
    setting(ctx, "PAYLOAD_URL").replace(/\/$/, "") +
      "/api/native-workspace" +
      query,
    {
      method: body ? "POST" : "GET",
      headers,
      body: raw,
      redirect: "error",
      signal: signal || AbortSignal.timeout(25000),
    },
  );
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || "No pudimos consultar el negocio.");
  return data;
}
export const toolDescriptions: Record<string, string> = {
  getBusinessContext: "Consultar configuración y módulos autorizados.",
  getTodaySummary: "Consultar el resumen autorizado del negocio hoy.",
  getAppointments: "Listar reservas de un día YYYY-MM-DD.",
  getAppointmentDetails: "Consultar una reserva por su id real.",
  getAvailability:
    "Consultar horarios reales: requiere day, serviceId y professionalId si corresponde.",
  getServices: "Consultar identificadores reales de servicios.",
  getProfessionals: "Consultar identificadores reales de profesionales.",
  getPendingAppointments: "Listar reservas pendientes del día.",
  prepareAppointment:
    "Preparar reserva: requiere serviceId, startAt ISO con zona, customerName, customerEmail y profesional cuando corresponda. NO ejecuta: muestra confirmación.",
  prepareReschedule:
    "Preparar cambio de horario: id real y startAt ISO. NO ejecuta.",
  prepareCancellation:
    "Preparar cancelación: id real y motivo opcional. NO ejecuta.",
  getTaxDocuments:
    "Consultar documentos tributarios registrados. Filtro state opcional.",
  getTaxDocumentDetails: "Consultar documento por id.",
  getTaxDocumentStatus: "Consultar estado registrado por id.",
  getBillingSummary:
    "Montos facturados, no ingresos; period today, week (semana en curso), month (mes en curso). Totales calculados sobre todo el período.",
  getPendingActions: "Consultar asuntos pendientes reales.",
  getBusinessInsights: "Consultar contexto para oportunidades fundamentadas.",
};
export function toolDefinition(name: string) {
  return {
    name,
    description: toolDescriptions[name],
    input_schema: {
      type: "object",
      properties: {
        day: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
        id: { type: "integer", minimum: 1 },
        serviceId: { type: "integer", minimum: 1 },
        professionalId: { type: "integer", minimum: 1 },
        locationId: { type: "integer", minimum: 1 },
        startAt: { type: "string" },
        customerName: { type: "string", maxLength: 120 },
        customerEmail: { type: "string", maxLength: 254 },
        quantity: { type: "integer", minimum: 1, maximum: 1000 },
        reason: { type: "string", maxLength: 500 },
        state: { type: "string" },
        period: { type: "string", enum: ["today", "week", "month"] },
      },
      additionalProperties: false,
    },
  };
}
