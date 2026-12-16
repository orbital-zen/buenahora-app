export const patientsModule={id:'patients',name:'Pacientes',description:'Directorio de pacientes y datos de contacto. Requiere Agendamiento.',version:'0.1.0',requires:['reservations'] as readonly string[],route:'/app/pacientes'} as const;
export function patientsEnabled(modules:readonly string[]){return modules.includes(patientsModule.id)&&patientsModule.requires.every(id=>modules.includes(id));}
