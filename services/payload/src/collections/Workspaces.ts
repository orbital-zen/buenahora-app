import type {CollectionConfig} from 'payload';
import {scoped,workspaceId} from '../access/policies.ts';
import {isAdmin} from '../access/permissions.ts';
import {isPlatformAdmin} from '../features/platform-admin/api.ts';
export const Workspaces: CollectionConfig = {
  slug: "workspaces",
  admin: { useAsTitle: "name" },
  access: {
    create: () => false,
    read: ({ req }) =>
      req.user ? { id: { equals: workspaceId(req.user) } } : false,
    update: ({ req }) =>
      isAdmin(req.user) ? { id: { equals: workspaceId(req.user) } } : false,
    delete: () => false,
  },
  fields: [
    { name: "name", type: "text", required: true },
    {
      name: "nextPaymentAt", type: "date",
      access: { create: () => false, update: () => false, read: ({ req }) => isPlatformAdmin(req.user) },
    },
    {
      name: "billingStatus", type: "text", defaultValue: "trial",
      validate: (value: any) => !value || ["trial", "active", "past_due", "canceled"].includes(value) || "Estado no válido.",
      access: { create: () => false, update: () => false, read: ({ req }) => isPlatformAdmin(req.user) },
    },
    {
      name: "plan",
      type: "select",
      defaultValue: "starter",
      options: ["starter", "pro"],
      access: { update: () => false },
    },
  ],
};
