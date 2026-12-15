import { canView, canWrite, isAdmin, type Actor } from "../../access/permissions.ts";
export const tenantOf = (user: any) =>
  Number(
    typeof user?.workspace === "object" ? user.workspace?.id : user?.workspace,
  );
export function authorizedOwner(user: any, workspace: number, owner: number) {
  return (
    !!user &&
    !user.disabled &&
    tenantOf(user) === workspace &&
    Number(user.id) === owner
  );
}
export const toolRegistry = {
  getBusinessContext: { permission: "profile", module: null, risk: 1 },
  getTodaySummary: { permission: "overview", module: null, risk: 1 },
  getAppointments: { permission: "calendar", module: "reservations", risk: 1 },
  getAppointmentDetails: {
    permission: "calendar",
    module: "reservations",
    risk: 1,
  },
  getAvailability: { permission: "calendar", module: "reservations", risk: 1 },
  getServices: { permission: "calendar", module: "reservations", risk: 1 },
  getProfessionals: { permission: "calendar", module: "reservations", risk: 1 },
  getPendingAppointments: {
    permission: "calendar",
    module: "reservations",
    risk: 1,
  },
  prepareAppointment: {
    permission: "calendar",
    module: "reservations",
    risk: 2,
  },
  prepareReschedule: {
    permission: "calendar",
    module: "reservations",
    risk: 2,
  },
  prepareCancellation: {
    permission: "calendar",
    module: "reservations",
    risk: 2,
  },
  getTaxDocuments: { permission: "invoices", module: "billing-cl", risk: 1 },
  getTaxDocumentDetails: {
    permission: "invoices",
    module: "billing-cl",
    risk: 1,
  },
  getTaxDocumentStatus: {
    permission: "invoices",
    module: "billing-cl",
    risk: 1,
  },
  getBillingSummary: { permission: "invoices", module: "billing-cl", risk: 1 },
  getPendingActions: { permission: "overview", module: null, risk: 1 },
  getBusinessInsights: { permission: "overview", module: null, risk: 1 },
} as const;
export type ToolName = keyof typeof toolRegistry;
export function permittedTools(user: Actor, modules: readonly string[]) {
  return Object.entries(toolRegistry)
    .filter(
      ([, t]) =>
        (t.risk === 2 ? canWrite : canView)(user, t.permission) &&
        (!t.module || modules.includes(t.module)),
    )
    .map(([name]) => name as ToolName);
}
export function validToolInput(name: ToolName, value: any) {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value) ||
    JSON.stringify(value).length > 4000
  )
    return false;
  const allowed = [
    "day",
    "serviceId",
    "professionalId",
    "locationId",
    "id",
    "startAt",
    "customerName",
    "customerEmail",
    "quantity",
    "version",
    "reason",
    "state",
    "period",
  ];
  if (Object.keys(value).some((k) => !allowed.includes(k))) return false;
  for (const key of [
    "id",
    "serviceId",
    "professionalId",
    "locationId",
    "quantity",
    "version",
  ])
    if (
      value[key] !== undefined &&
      (!Number.isSafeInteger(value[key]) ||
        value[key] < 1 ||
        value[key] > 2147483647)
    )
      return false;
  if (
    value.day !== undefined &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(value.day) ||
      !Number.isFinite(Date.parse(value.day)) ||
      new Date(value.day + "T12:00:00Z").toISOString().slice(0, 10) !==
        value.day)
  )
    return false;
  if (
    value.period !== undefined &&
    !["today", "week", "month"].includes(value.period)
  )
    return false;
  if (value.state !== undefined && !/^[a-z_]{1,30}$/.test(value.state))
    return false;
  if (
    value.reason !== undefined &&
    (typeof value.reason !== "string" || value.reason.length > 500)
  )
    return false;
  if (
    [
      "getAppointmentDetails",
      "getTaxDocumentDetails",
      "getTaxDocumentStatus",
      "prepareCancellation",
      "prepareReschedule",
    ].includes(name) &&
    !value.id
  )
    return false;
  if (
    ["getAvailability", "prepareAppointment"].includes(name) &&
    !value.serviceId
  )
    return false;
  if (name === "getAvailability" && !value.day) return false;
  if (
    ["prepareAppointment", "prepareReschedule"].includes(name) &&
    (!value.startAt ||
      !/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(value.startAt) ||
      !Number.isFinite(Date.parse(value.startAt)))
  )
    return false;
  if (
    name === "prepareAppointment" &&
    (typeof value.customerName !== "string" ||
      !value.customerName.trim() ||
      value.customerName.length > 120 ||
      typeof value.customerEmail !== "string" ||
      !/^\S+@\S+\.\S+$/.test(value.customerEmail) ||
      value.customerEmail.length > 254)
  )
    return false;
  return true;
}
export function toolPolicy(name: ToolName, user: Actor, modules: string[]) {
  const t = toolRegistry[name];
  return t && permittedTools(user, modules).includes(name)
    ? {
        ...t,
        name,
        tenant: "authenticated-user",
        confirmation: t.risk === 2 ? "exact-server-snapshot" : "none",
        audit: "metadata-only",
        timeout: 20000,
      }
    : null;
}
export const canBill = (user: Actor) => isAdmin(user);
