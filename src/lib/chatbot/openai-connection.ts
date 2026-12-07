export function validOpenAIConnection(value:unknown):value is {apiKey:string;model:string}{
 if(!value||typeof value!=='object')return false;
 const c=value as Record<string,unknown>;
 return typeof c.apiKey==='string'&&/^sk-[^\s]{16,512}$/.test(c.apiKey)&&typeof c.model==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,119}$/.test(c.model);
}
export async function verifyOpenAIConnection(credentials:{apiKey:string;model:string},fetcher:typeof fetch=fetch){
 if(!validOpenAIConnection(credentials))throw Error('Completa la API key de OpenAI y el ID del modelo.');
 const response=await fetcher('https://api.openai.com/v1/models/'+encodeURIComponent(credentials.model),{headers:{Authorization:'Bearer '+credentials.apiKey},redirect:'error',signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('OpenAI no pudo validar la clave y el modelo. Revisa el acceso al modelo y el permiso de lectura de modelos de la clave.');
}
