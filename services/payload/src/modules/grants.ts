import type { CollectionConfig, PayloadRequest } from "payload";

export {availableModules} from '../../../../modules/registry.ts';

export const ModuleGrants: CollectionConfig = {
  slug: "module-grants",
  admin: { hidden: true },
  lockDocuments: false,
  access: { create: () => false, read: () => false, update: () => false, delete: () => false },
  fields: [
    { name: "workspace", type: "relationship", relationTo: "workspaces", required: true, index: true },
    { name: "moduleId", type: "text", required: true },
    { name: "workspaceKey", type: "text", required: true, unique: true },
    { name: "enabled", type: "checkbox", defaultValue: false },
    { name: "changedBy", type: "text", required: true },
  ],
};

export async function moduleGranted(req: PayloadRequest, moduleId: string, workspace?: number | string) {
  const tenant = workspace ?? (typeof req.user?.workspace === "object" ? req.user.workspace.id : req.user?.workspace);
  if (!tenant) return false;
  const grants = await req.payload.find({
    collection: "module-grants", where: { and: [
      { workspace: { equals: tenant } }, { moduleId: { equals: moduleId } },
      { enabled: { equals: true } },
    ] },
    depth: 0, limit: 1, overrideAccess: true, req,
  });
  return !!grants.docs[0];
}
