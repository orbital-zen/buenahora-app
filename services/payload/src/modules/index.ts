import type {CollectionConfig,Endpoint,PayloadRequest} from 'payload';
import {isAdmin} from '../access/permissions.ts';
import {billingEndpoint,billingCatalog} from '../features/billing/api.ts';
import {ModuleError} from './security.ts';
export const ModuleInstallations: CollectionConfig = {
  slug: 'module-installations', admin: { hidden: true }, lockDocuments: false,
  access: { create: () => false, read: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'workspace', type: 'relationship', relationTo: 'workspaces', required: true, index: true },
    { name: 'moduleId', type: 'text', required: true },
    { name: 'workspaceKey', type: 'text', required: true, unique: true },
    { name: 'version', type: 'text', required: true },
    { name: 'enabled', type: 'checkbox', defaultValue: false },
    { name: 'credentials', type: 'textarea', required: true, access: { read: () => false } },
  ],
};
export async function handleModules(req:PayloadRequest){
 if(!req.user||req.user.disabled||!req.headers.get('authorization')?.startsWith('JWT '))return Response.json({error:'Inicia sesión.'},{status:401});
 if(!isAdmin(req.user)||!(typeof req.user.workspace==='object'?req.user.workspace?.id:req.user.workspace))return Response.json({error:'No tienes permiso.'},{status:403});
 try{if(req.method==='GET')return Response.json({modules:[await billingCatalog(req)]},{headers:{'Cache-Control':'private,no-store'}});
 const body=await req.json?.();if(body?.moduleId!=='billing-cl')return Response.json({error:'Este módulo se retiró del producto.'},{status:410});
 return billingEndpoint(req,body);
 }catch(error){return Response.json({error:error instanceof ModuleError?error.message:'No pudimos consultar la facturación.'},{status:error instanceof ModuleError?error.status:503});}
}
export const modulesEndpoints:Endpoint[]=['/orbita-modules','/orbital-modules'].flatMap(path=>[{path,method:'get' as const,handler:handleModules},{path,method:'post' as const,handler:handleModules}]);
