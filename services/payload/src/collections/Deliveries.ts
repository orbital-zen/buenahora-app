import type {CollectionConfig} from 'payload';
import {scoped} from '../access/policies.ts';
export const Deliveries: CollectionConfig = {
  slug: "deliveries",
  access: {
    create: () => false,
    read: scoped,
    update: () => false,
    delete: () => false,
  },
  fields: [
    {
      name: "workspace",
      type: "relationship",
      relationTo: "workspaces",
      required: true,
      index: true,
    },
    { name: "key", type: "text", required: true, unique: true },
    {
      name: "provider",
      type: "select",
      options: ["email", "whatsapp"],
      required: true,
    },
    {
      name: "status",
      type: "select",
      options: ["pending", "sent", "error"],
      required: true,
    },
  ],
};
