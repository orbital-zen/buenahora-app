/** Portable contracts: no DOM, provider credentials or database dependencies. */
export const widgetDefinitions = [
  {
    id: "appointments",
    name: "Reservas de hoy",
    description: "El estado real de tu jornada.",
    category: "Operación",
    component: "TodayAppointments",
    sizes: ["compact", "medium", "expanded"],
    defaultSize: "medium",
    priority: 100,
    permission: "calendar",
    module: "reservations",
    source: "reservations.dashboard",
    refresh: 60,
    mobile: true,
    version: 1,
  },
  {
    id: "billing",
    name: "Facturación",
    description: "Consulta boletas y facturas, sus estados e historial en el módulo de facturación.",
    category: "Administración",
    component: "BillingSummary",
    sizes: ["compact", "medium", "expanded"],
    defaultSize: "medium",
    priority: 80,
    permission: "invoices",
    module: "billing-cl",
    source: "billing.ledger",
    refresh: 120,
    mobile: true,
    version: 1,
  },
  {
    id: "upcoming",
    name: "Próximas reservas",
    description: "Tu agenda, en orden.",
    category: "Operación",
    component: "UpcomingAppointments",
    sizes: ["medium", "expanded"],
    defaultSize: "expanded",
    priority: 90,
    permission: "calendar",
    module: "reservations",
    source: "reservations.dashboard",
    refresh: 60,
    mobile: true,
    version: 1,
  },
  {
    id: "attention",
    name: "Pendientes de confirmación",
    description: "Reservas y documentos que necesitan revisión.",
    category: "Operación",
    component: "PendingActions",
    sizes: ["compact", "medium", "expanded"],
    defaultSize: "medium",
    priority: 85,
    permission: "overview",
    module: null,
    source: "workspace.summary",
    refresh: 60,
    mobile: true,
    version: 1,
  },
  {
    id: "documents",
    name: "Facturación electrónica",
    description: "Estados registrados de los documentos tributarios.",
    category: "Administración",
    component: "TaxDocuments",
    sizes: ["compact", "medium", "expanded"],
    defaultSize: "medium",
    priority: 70,
    permission: "invoices",
    module: "billing-cl",
    source: "billing.ledger",
    refresh: 120,
    mobile: true,
    version: 1,
  },
  {
    id: "availability",
    name: "Horarios disponibles",
    description: "Consulta espacios reales por servicio y profesional.",
    category: "Operación",
    component: "Availability",
    sizes: ["compact", "medium", "expanded"],
    defaultSize: "expanded",
    priority: 65,
    permission: "calendar",
    module: "reservations",
    source: "reservations.availability",
    refresh: 60,
    mobile: true,
    version: 1,
  },
  {
    id: "fichas",
    name: "Fichas",
    description: "Módulo aún no habilitado.",
    category: "Operación",
    component: "ComingSoonRecords",
    sizes: ["compact", "medium"],
    defaultSize: "medium",
    priority: 20,
    permission: "calendar",
    module: "reservations",
    source: "workspace.registry",
    refresh: 120,
    mobile: true,
    version: 1,
    availability: "coming-soon",
  },
  {
    id: "insight",
    name: "Sugerencias",
    description: "Sugerencias fundamentadas en información disponible.",
    category: "Contexto",
    component: "SmartInsights",
    sizes: ["medium", "expanded"],
    defaultSize: "expanded",
    priority: 50,
    permission: "overview",
    module: null,
    source: "workspace.summary",
    refresh: 120,
    mobile: true,
    version: 1,
  },
] as const;
export type WidgetID = (typeof widgetDefinitions)[number]["id"];
export type WidgetSize = "compact" | "medium" | "expanded";
export type LayoutItem = { id: WidgetID; size: WidgetSize };
export const attentionIllustrations = ["woman", "man", "none"] as const;
export type AttentionIllustration = (typeof attentionIllustrations)[number];
export type Preferences = {
  version: 1;
  attentionIllustration?: AttentionIllustration;
  orderUpdated?: true;
  tab: "today" | "assistant";
  layouts: Record<"desktop" | "tablet" | "mobile", LayoutItem[]>;
};
export const futureWidgetModules = [
  "conversations",
  "crm",
  "marketing",
  "meta-ads",
  "accounting",
  "tax",
  "clinical-records",
  "automations",
  "customers",
  "payments",
  "subscriptions",
] as const;
export function defaultLayout(
  ids: readonly string[],
  role = "owner",
): LayoutItem[] {
  // Operational frequency, not inferred analytics. Saved personal layouts are untouched.
  const order = role === "member" || role === "viewer"
    ? ["appointments", "upcoming", "availability", "attention", "billing", "fichas", "insight"]
    : ["appointments", "upcoming", "attention", "availability", "billing", "fichas", "insight"];
  return order
    .filter((id) => ids.includes(id))
    .map((id) => ({
      id: id as WidgetID,
      size: id === "appointments" ? "compact" as const : widgetDefinitions.find((w) => w.id === id)!.defaultSize,
    }));
}
export function validPreferences(value: any): value is Preferences {
  return (
    !!value &&
    value.version === 1 &&
    (value.orderUpdated === undefined || value.orderUpdated === true) &&
    (value.attentionIllustration === undefined || attentionIllustrations.includes(value.attentionIllustration)) &&
    ["today", "assistant"].includes(value.tab) &&
    !!value.layouts &&
    Object.keys(value.layouts).length === 3 &&
    ["desktop", "tablet", "mobile"].every(
      (key) =>
        Array.isArray(value.layouts[key]) &&
        value.layouts[key].length <= widgetDefinitions.length &&
        new Set(value.layouts[key].map((w: any) => w?.id)).size ===
          value.layouts[key].length &&
        value.layouts[key].every((w: any) => {
          const d = widgetDefinitions.find((d) => d.id === w?.id);
          return (
            d &&
            (d.sizes as readonly string[]).includes(w.size) &&
            Object.keys(w).every((k) => ["id", "size"].includes(k))
          );
        }),
    )
  );
}
export const businessDay = (date: Date, timezone = "America/Santiago") =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
export function shiftDay(day: string, amount: number) {
  const date = new Date(day + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}
export const currency = (amount: number, c = "CLP") =>
  new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: c,
    maximumFractionDigits: 0,
  }).format(amount);
export const time = (date: string, timezone = "America/Santiago") =>
  new Intl.DateTimeFormat("es-CL", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(date));
export const statusLabels: Record<string, string> = {
  pending: "Pendiente",
  confirmed: "Confirmada",
  completed: "Completada",
  canceled: "Cancelada",
  no_show: "No asistió",
  accepted: "Aceptado",
  rejected: "Rechazado",
  queued: "En cola",
  review: "Requiere revisión",
  sent: "Enviado",
  signed: "Firmado",
  processing: "Procesando",
  failed: "Con error",
  draft: "Borrador",
};
export const componentRegistry = {
  AppointmentList: "appointments",
  AppointmentCard: "appointment",
  AvailabilityPicker: "availability",
  BookingForm: "booking",
  MetricCard: "metric",
  RevenueChart: "chart",
  TaxDocumentList: "documents",
  TaxDocumentStatus: "document",
  PendingActions: "pending",
  DataTable: "table",
  ConfirmationCard: "confirmation",
  ActionResult: "result",
  ErrorCard: "error",
  Calendar: "calendar",
  Summary: "summary",
} as const;
export type UIComponent = {
  type: keyof typeof componentRegistry;
  data: any;
  source: string;
  period?: string;
};
export function validComponent(c: any): c is UIComponent {
  if (
    !c ||
    !Object.hasOwn(componentRegistry, c.type) ||
    c.data === undefined ||
    typeof c.source !== "string" ||
    c.source.length > 160 ||
    JSON.stringify(c).length > 60000
  )
    return false;
  const d = c.data,
    object = !!d && typeof d === "object" && !Array.isArray(d),
    rows = (value: any) => Array.isArray(value) && value.length <= 100;
  switch (c.type) {
    case "AppointmentList":
      return (
        object &&
        rows(d.rows) &&
        typeof d.timezone === "string" &&
        d.rows.every(
          (r: any) =>
            Number.isSafeInteger(r.id) &&
            typeof r.customerName === "string" &&
            Number.isFinite(Date.parse(r.startAt)),
        )
      );
    case "AppointmentCard":
      return (
        object &&
        Number.isSafeInteger(d.id) &&
        Number.isFinite(Date.parse(d.startAt))
      );
    case "AvailabilityPicker":
      return (
        object &&
        Array.isArray(d.slots) &&
        d.slots.length <= 1440 &&
        typeof d.timezone === "string" &&
        Number.isSafeInteger(d.serviceId) &&
        d.slots.every(
          (s: any) =>
            Number.isFinite(Date.parse(s.start)) &&
            /^\d{2}:\d{2}$/.test(s.time),
        )
      );
    case "TaxDocumentList":
      return (
        rows(d) &&
        d.every(
          (r: any) =>
            Number.isSafeInteger(r.id) &&
            Number.isFinite(r.amount) &&
            typeof r.state === "string",
        )
      );
    case "TaxDocumentStatus":
      return object && Number.isSafeInteger(d.id) && Number.isFinite(d.amount);
    case "ConfirmationCard":
      return (
        object &&
        typeof d.id === "string" &&
        [
          "prepareAppointment",
          "prepareReschedule",
          "prepareCancellation",
        ].includes(d.tool) &&
        !!d.parameters &&
        typeof d.parameters === "object"
      );
    case "ActionResult":
      return (
        object && typeof d.ok === "boolean" && typeof d.message === "string"
      );
    case "RevenueChart":
    case "MetricCard":
      return (
        object &&
        Number.isFinite(d.total) &&
        Number.isFinite(d.previous) &&
        rows(d.rows || [])
      );
    case "DataTable":
      return (
        rows(d) &&
        d.every(
          (r: any) => Number.isSafeInteger(r.id) && typeof r.name === "string",
        )
      );
    case "ErrorCard":
      return object && typeof d.message === "string";
    default:
      return object;
  }
}

export function packedColumns(
  items: LayoutItem[],
  breakpoint: string,
): number[] {
  if (breakpoint === "mobile") return items.map(() => 12);
  const desired: number[] = items.map((w) =>
    w.id === "insight"
      ? 12
      : breakpoint === "tablet"
        ? w.size === "expanded"
          ? 12
          : 6
        : w.size === "compact"
          ? 4
          : w.size === "expanded"
            ? 8
            : w.id === "attention" || w.id === "documents"
              ? 4
              : 6,
  );
  let used = 0;
  for (let i = 0; i < desired.length; i++) {
    if (used + desired[i] > 12) {
      if (12 - used >= 4) desired[i] = 12 - used;
      else {
        desired[i - 1] += 12 - used;
        used = 0;
      }
    }
    used += desired[i];
    if (used === 12) used = 0;
  }
  if (used && desired.length) desired[desired.length - 1] += 12 - used;
  return desired;
}

export function periodStart(day: string, period: string) {
  if (period === "today") return day;
  if (period === "month") return day.slice(0, 8) + "01";
  const weekday = new Date(day + "T12:00:00Z").getUTCDay();
  return shiftDay(day, -((weekday + 6) % 7));
}
