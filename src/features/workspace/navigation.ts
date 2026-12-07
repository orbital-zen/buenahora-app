import { canView } from "@/lib/saas/permissions";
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
        name: "Fichas",
        disabled: true,
        permission: "calendar",
        module: "reservations",
        icon: "page",
      },
      {
        name: "Servicios",
        href: "/app/agendamiento/servicios",
        permission: "calendar",
        module: "reservations",
        icon: "grid",
      },
      {
        name: "Profesionales",
        href: "/app/agendamiento/profesionales",
        permission: "calendar",
        module: "reservations",
        icon: "users",
      },
    ],
  },
  {
    category: "Administración",
    items: [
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
        name: "Mi empresa",
        href: "/app/configuracion/empresa",
        permission: "settings",
        icon: "home",
      },
      {
        name: "Equipo",
        href: "/app/empresa/equipo",
        permission: "team",
        icon: "users",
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
          ? !("href" in item) || item.href === "/app/agendamiento"
          : canView(user, item.permission) &&
            (!("module" in item) || modules.includes(item.module)),
      ),
    }))
    .filter((g) => g.items.length);
}
