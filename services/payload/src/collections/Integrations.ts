import {APIError,type CollectionConfig,type Where} from 'payload';
import {workspaceId} from '../access/policies.ts';
import {isAdmin} from '../access/permissions.ts';
import {isStoreProvider} from '../features/billing/legacy/store-policy.ts';
export const Integrations: CollectionConfig = {
  slug: "integrations",
  access: {
    create: ({ req }) => isAdmin(req.user),
    read: ({ req }) =>
      req.user && !req.user.disabled
        ? { workspace: { equals: workspaceId(req.user) } }
        : false,
    update: ({ req }) =>
      isAdmin(req.user)
        ? { workspace: { equals: workspaceId(req.user) } }
        : false,
    delete: ({req}): boolean | Where => isAdmin(req.user) ? {and:[{workspace:{equals:workspaceId(req.user)}},{provider:{in:["google","email","openai"]}}]} : false,
  },
  fields: [
    {
      name: "workspace",
      type: "relationship",
      relationTo: "workspaces",
      required: true,
      index: true,
      access: { update: () => false },
    },
    {
      name: "provider",
      type: "select",
      required: true,
      options: ["woo", "shopify", "payload", "google", "email", "whatsapp", "openai"],
    },
    {
      name: "workspaceProvider",
      type: "text",
      unique: true,
      required: true,
      admin: { hidden: true },
    },
    {
      name: "credentials",
      type: "textarea",
      required: true,
      admin: {
        description:
          "AES-GCM encrypted by the Astro server. Never store plaintext.",
      },
    },
  ],
  hooks: {
    beforeValidate: [
      async ({ data, req, originalDoc }) => {
        if (!req.user) throw new APIError("Authentication required", 401);
        const workspace = workspaceId(req.user), provider = data?.provider || originalDoc?.provider;
        if (originalDoc?.provider && provider !== originalDoc.provider)
          throw new APIError("Desconecta la integración antes de cambiar de plataforma.", 409);
        if (isStoreProvider(provider)) {
          throw new APIError("El adaptador de tienda es histórico y sólo admite lectura.",410);
        }
        data!.workspace = workspace;
        // A single unique key gives all store providers the same slot, including concurrent requests.
        data!.workspaceProvider = workspace + ":" + (isStoreProvider(provider) ? "store" : provider);
        return data;
      },
    ],
  },
};
