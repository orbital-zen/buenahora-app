import {APIError,type CollectionConfig,type Where} from 'payload';
import {isAdmin,sections,defaultPermissions} from '../access/permissions.ts';
import {manageOther,workspaceId} from '../access/policies.ts';
import {isPlatformAccount,isPlatformAdmin} from '../features/platform-admin/api.ts';
import {normalizeDeletion} from '../lib/retention.ts';
import {validPhone,validAvatar} from '../lib/formats.ts';
import {jobTitles} from '../features/profile/policy.ts';
export const Users: CollectionConfig = {
  slug: "users",
  auth: { tokenExpiration: 7200, maxLoginAttempts: 5, lockTime: 600000 },
  admin: { useAsTitle: "name" },
  access: {
    create: ({ req }) => isAdmin(req.user),
    read: ({ req }): boolean | Where =>
      !req.user || req.user.disabled
        ? false
        : isAdmin(req.user)
          ? { workspace: { equals: workspaceId(req.user) } }
          : { id: { equals: req.user.id } },
    update: ({ req }): boolean | Where =>
      !req.user || req.user.disabled
        ? false
        : isAdmin(req.user)
          ? {
              and: [
                { workspace: { equals: workspaceId(req.user) } },
                {
                  or: [
                    { id: { equals: req.user.id } },
                    { role: { not_equals: "owner" } },
                  ],
                },
              ],
            }
          : { id: { equals: req.user.id } },
    delete: ({ req }) => isAdmin(req.user)
      ? {
          workspace: { equals: workspaceId(req.user) },
          id: { not_equals: req.user!.id },
          role: { not_equals: "owner" },
          disabled: { equals: true },
          deletedAt: { exists: true },
        }
      : false,
    admin: ({ req }) => isAdmin(req.user),
  },
  fields: [
    { name: "name", type: "text", required: true },
    { name: "firstName", type: "text", maxLength: 80 },
    { name: "lastName", type: "text", maxLength: 80 },
    {
      name: "phone",
      type: "text",
      validate: (value: any) =>
        validPhone(value || "") || "Revisa el teléfono.",
    },
    {
      name: "avatarData",
      type: "textarea",
      validate: (v: any) => !v || validAvatar(v) || "Avatar no válido.",
    },
    {
      name: "deletedAt",
      type: "date",
      index: true,
      access: { create: () => false, update: manageOther },
    },
    { name: "jobTitle", type: "select", options: [...jobTitles] },
    {
      name: "role",
      type: "select",
      defaultValue: "member",
      options: [
        { label: "Propietario", value: "owner" },
        { label: "Administrador", value: "admin" },
        { label: "Editor", value: "editor" },
        { label: "Colaborador", value: "member" },
        { label: "Lector", value: "viewer" },
      ],
      access: { create: ({ req }) => isAdmin(req.user), update: manageOther },
    },
    {
      name: "permissions",
      type: "select",
      hasMany: true,
      options: [...sections],
      defaultValue: defaultPermissions,
      access: { create: ({ req }) => isAdmin(req.user), update: manageOther },
    },
    {
      name: "disabled",
      type: "checkbox",
      defaultValue: false,
      access: { create: () => false, update: manageOther },
    },
    {
      name: "workspace",
      type: "relationship",
      relationTo: "workspaces",
      required: true,
      saveToJWT: true,
      access: { update: () => false },
    },
  ],
  hooks: {
    beforeDelete: [
      ({ id }) => {
        if (isPlatformAccount({ id }))
          throw new APIError("Retira el permiso global desde el servidor antes de eliminar esta cuenta.", 403);
      },
    ],
    beforeLogin: [
      ({ user }) => {
        if (user.disabled)
          throw new APIError(
            "Tu acceso está desactivado. Habla con quien administra el equipo.",
            403,
          );
        return user;
      },
    ],
    beforeValidate: [
      ({ data, req, operation, originalDoc }) => {
        normalizeDeletion(data, originalDoc);
        if (req.context?.platformManagement && isPlatformAdmin(req.user)) return data;
        if (operation === "update" && isPlatformAccount(originalDoc) &&
            String(originalDoc?.id) !== String(req.user?.id))
          throw new APIError("Esta cuenta se gestiona desde la administración del SaaS.", 403);
        if (operation === "create" && req.user) {
          data!.workspace = workspaceId(req.user);
          data!.role = ["admin", "editor", "member", "viewer"].includes(
            data!.role,
          )
            ? data!.role
            : "member";
        }
        if (operation === "update" && req.user) {
          if (data?.role === "owner" && originalDoc?.role !== "owner")
            throw new APIError("No puedes asignar el rol de propietario.", 403);
          if (
            originalDoc?.role === "owner" &&
            String(originalDoc.id) !== String(req.user.id)
          )
            throw new APIError("No puedes modificar al propietario.", 403);
        }
        return data;
      },
    ],
  },
};
