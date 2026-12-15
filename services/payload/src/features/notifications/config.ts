import {type Access,type Where,type CollectionConfig,type Endpoint} from 'payload';
import {canView,canWrite} from '../../access/permissions.ts';
const workspace=(user:any)=>typeof user?.workspace==='object'?user.workspace.id:user?.workspace;
const tenant={name:'workspace',type:'relationship',relationTo:'workspaces',required:true,index:true,access:{update:()=>false}} as const;
const ownNotifications: Access = ({ req }): boolean | Where =>
  canView(req.user, "profile")
    ? {
        and: [
          { workspace: { equals: workspace(req.user) } },
          { recipient: { equals: req.user!.id } },
          { kind: { equals: "message" } }, { taskId: { exists: false } }, { pollId: { exists: false } },
        ],
      }
    : false;
export const Notifications: CollectionConfig = {
  slug: "notifications",
  access: {
    create: () => false,
    read: ownNotifications,
    update: ownNotifications,
    delete: ownNotifications,
  },
  fields: [
    {
      name: "kind",
      type: "select",
      options: ["mention", "message", "poll"],
      defaultValue: "mention",
      access: { update: () => false },
    },
    { name: "pollId", type: "text", access: { update: () => false } },
    { name: "authorId", type: "text", access: { update: () => false } },
    { name: "authorName", type: "text", access: { update: () => false } },
    { ...tenant },
    {
      name: "recipient",
      type: "relationship",
      relationTo: "users",
      required: true,
      index: true,
      access: { update: () => false },
    },
    {
      name: "key",
      type: "text",
      unique: true,
      required: true,
      access: { update: () => false },
    },
    {
      name: "taskId",
      type: "text",
      access: { update: () => false },
    },
    {
      name: "commentId",
      type: "text",
      access: { update: () => false },
    },
    {
      name: "text",
      type: "text",
      required: true,
      access: { update: () => false },
    },
    { name: "readAt", type: "date" },
  ],
};
export const meetingDirectoryEndpoint: Endpoint = {
  path: "/meeting-directory",
  method: "get",
  handler: async (req) => {
    if (!canWrite(req.user, "calendar"))
      return Response.json(
        { error: "No puedes organizar reuniones." },
        { status: 403 },
      );
    const result = await req.payload.find({
      collection: "users",
      where: {
        and: [
          { workspace: { equals: workspace(req.user) } },
          { disabled: { not_equals: true } },
        ],
      },
      limit: 1000,
      depth: 0,
      overrideAccess: true,
      req,
    });
    return Response.json({
      docs: result.docs.map((m) => ({
        id: String(m.id),
        name: m.name,
        email: m.email,
      })),
    });
  },
};

export const notificationDirectoryEndpoint: Endpoint = {
  path: "/notification-directory",
  method: "get",
  handler: async (req) => {
    if (!canView(req.user, "profile"))
      return Response.json({ error: "Inicia sesión." }, { status: 403 });
    const result = await req.payload.find({
      collection: "users",
      where: {
        and: [
          { workspace: { equals: workspace(req.user) } },
          { disabled: { not_equals: true } },
          { deletedAt: { exists: false } },
        ],
      },
      limit: 1000,
      depth: 0,
      overrideAccess: true,
      req,
    });
    return Response.json({
      docs: result.docs.map((m) => ({ id: String(m.id), name: m.name, avatarData:m.avatarData })),
    });
  },
};
