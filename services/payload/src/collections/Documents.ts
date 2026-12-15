import {APIError,type CollectionConfig} from 'payload';
import {documentScope,workspaceId} from '../access/policies.ts';
import {sectionForKey,canWrite} from '../access/permissions.ts';
import {normalizeDeletion} from '../lib/retention.ts';
import {validReminders,validReminderPeople} from '../features/reminders/model.ts';
import {validBusinessPalette} from '../features/company/palette.ts';
import {validLogo,validRut,validPhone} from '../lib/formats.ts';
import {validSocialLinks} from '../features/profile/policy.ts';
export const Documents: CollectionConfig = {
  slug: "documents",
  access: {
    create: ({req,data}) => !!sectionForKey(data?.key) && canWrite(req.user,sectionForKey(data?.key)!),
    read: ({req}) => documentScope(req,false), update: ({req}) => documentScope(req,true),
    delete: ({req}) => { const scope=documentScope(req,true);return typeof scope==='object'?{and:[scope,{deletedAt:{exists:true}}]}:false; },
  },
  fields: [
    { name: "deletedAt", type: "date", index: true },
    { name: "trashGroup", type: "text", index: true },
    {
      name: "workspace",
      type: "relationship",
      relationTo: "workspaces",
      required: true,
      index: true,
      access: { update: () => false },
    },
    {
      name: "privateOwner",
      type: "text",
      index: true,
      access: { update: () => false },
    },
    { name: "key", type: "text", required: true, index: true },
    {
      name: "workspaceKey",
      type: "text",
      unique: true,
      required: true,
      admin: { hidden: true },
    },
    { name: "value", type: "json", required: true },
  ],
  hooks: { beforeValidate: [async ({data,req,originalDoc}) => {
    if(!data) throw new APIError("Datos no válidos.",400);
    normalizeDeletion(data,originalDoc);
    const key=data.key||originalDoc?.key;
    const section=sectionForKey(key);
    if(!section || !canWrite(req.user,section) || !/^(settings|(?:events|focus):[a-zA-Z0-9 _-]{1,100})$/.test(key))
      throw new APIError("Esta función no está disponible.",403);
    if(originalDoc?.key && key!==originalDoc.key)throw new APIError("Conserva el identificador del registro.",400);
    data.value=data.value??originalDoc?.value;
    if(key.startsWith('focus:')) {
      if(key!=='focus:'+req.user!.id || !validReminders(data.value?.reminders) ||
        !await validReminderPeople(req.payload,workspaceId(req.user),data.value?.reminders||[],originalDoc?.value?.reminders||[],req))
        throw new APIError("Revisa los recordatorios y sus destinatarios.",400);
      data.privateOwner=String(req.user!.id);data.value.privateOwner=String(req.user!.id);data.value.id=String(req.user!.id);
    }
    if(key==='settings') {
      if(!validBusinessPalette(data.value?.palette) || !validLogo(data.value?.logoData) ||
        (data.value?.rut && !validRut(data.value.rut)) || (data.value?.phone && !validPhone(data.value.phone)) ||
        (data.value?.socialLinks && !validSocialLinks(data.value.socialLinks)))throw new APIError("Revisa los datos de la empresa.",400);
    }
    data.workspace=workspaceId(req.user);data.workspaceKey=data.workspace+':'+key;return data;
  }] },
};
