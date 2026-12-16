/** Empty module scaffold. No clinical data model or clinical API is enabled. */
export const clinicalRecordsModule={
  id:'clinical-records',
  name:'Fichas',
  description:'Espacio para fichas de pacientes. Módulo preparado, todavía sin contenido.',
  version:'0.1.0',
  requires:[] as readonly string[],
  route:'/app/fichas',
} as const;
export function clinicalRecordsEnabled(modules:readonly string[]){
  return modules.includes(clinicalRecordsModule.id);
}
