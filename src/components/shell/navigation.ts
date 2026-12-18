import { canView, isAdmin } from "@/lib/permissions";
export const workspaceNavigation = [
  {
    category: "Operación",
    items: [
      {
        name: "Agenda",
        href: "/app/agendamiento",
        permission: "calendar",
        module: "reservations",
        icon: "calendar",
      },
      {
        name: "Reservas públicas",
        href: "/app/agendamiento/reservas-publicas",
        permission: "calendar",
        module: "reservations",
        icon: "link",
        admin: true,
      },
      {
        name: "Fichas",
        href: "/app/fichas",
        permission: "calendar",
        module: "clinical-records",
        admin: true,
        icon: "page",
      },
      {name:'Pacientes',href:'/app/pacientes',permission:'calendar',module:'patients',requires:'reservations',icon:'user',admin:true},
      {
        name: "Servicios",
        href: "/app/agendamiento/servicios",
        permission: "calendar",
        module: "reservations",
        icon: "grid",
      },
    ],
  },
  {
    category: "Administración",
    items: [
      {
        name: "Flujo de caja",
        href: "/app/flujo-de-caja",
        permission: "calendar",
        module: "cash-flow",
        admin: true,
        icon: "dollar",
      },
      {
        name: "Facturación",
        href: "/app/tienda/facturas-y-boletas",
        permission: "invoices",
        module: "billing-cl",
        icon: "page",
      },
    ],
  },
  {
    category: "Cuenta",
    items: [
      {
        name: "Mi perfil",
        href: "/app/perfil",
        permission: "profile",
        icon: "user",
      },
      {
        name: "Integraciones",
        href: "/app/configuracion/integraciones",
        permission: "integrations",
        icon: "link",
      },
      {
        name: "Configuración",
        href: "/app/configuracion",
        permission: "settings",
        icon: "settings",
      },
    ],
  },
] as const;
export function availableNavigation(
  user: any,
  modules: readonly string[],
  preview = false,
) {
  return workspaceNavigation
    .map((g) => ({
      ...g,
      items: g.items.filter((item) =>
        preview
          ? item.href === "/app/agendamiento"
          : canView(user, item.permission) && (!("admin" in item) || isAdmin(user)) &&
            (!("module" in item) || modules.includes(item.module))&&(!('requires' in item)||modules.includes(item.requires)),
      ),
    }))
    .filter((g) => g.items.length);
}
