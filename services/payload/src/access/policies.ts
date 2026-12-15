import type {Access,Where} from 'payload';
import {isAdmin,canView,canWrite} from './permissions.ts';
export const workspaceId = (user: any) =>
  typeof user?.workspace === "object" ? user.workspace.id : user?.workspace;
export const scoped: Access = ({ req }) =>
  req.user && !req.user.disabled && workspaceId(req.user)
    ? { workspace: { equals: workspaceId(req.user) } }
    : false;
export const manageOther = ({ req, doc }: any) =>
  isAdmin(req.user) &&
  String(doc?.id) !== String(req.user.id) &&
  doc?.role !== "owner";
export function documentScope(req: any,write: boolean): boolean | Where {
  if(!req.user || req.user.disabled) return false;
  const allowed: Where[]=[];
  if((write?canWrite:canView)(req.user,'profile'))allowed.push({key:{equals:'focus:'+req.user.id},privateOwner:{equals:String(req.user.id)}});
  if((write?canWrite:canView)(req.user,'calendar'))allowed.push({key:{like:'events:%'}});
  if(isAdmin(req.user))allowed.push({key:{equals:'settings'}});
  return allowed.length?{and:[{workspace:{equals:workspaceId(req.user)}},{or:[{privateOwner:{exists:false}},{privateOwner:{equals:String(req.user.id)}}]},{or:allowed}]}:false;
}