/** Explicit product boundary; data is archived, never deleted by routing. */
export function retiredRoute(path:string):boolean {
 if(/^\/api\/saas\/(?:carts|comments|commerce|customers|orders|polls|realtime|vault|seo)(?:\/|$)/.test(path))return true;
 if(path==='/api/workspace/chat')return true;
 if(!path.startsWith('/app/'))return false;
 if(['/app/proyecto/archivos','/app/tienda/facturas-y-boletas'].includes(path.replace(/\/$/,'')))return false;
 return /^\/app\/(?:proyecto|espacios|tareas|notas|mi-area-privada|tienda|accesos|votaciones)(?:\/|$)/.test(path)||/^\/app\/empresa\/(?:accesos|votaciones)(?:\/|$)/.test(path);
}
