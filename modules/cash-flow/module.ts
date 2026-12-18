/** Cash flow for the practice: manual income/expense entries plus paid bookings as read-only income. */
export const cashFlowModule={
  id:'cash-flow',
  name:'Flujo de caja',
  description:'Ingresos y egresos de la consulta, con saldo mensual y gráficos.',
  version:'0.1.0',
  requires:[] as readonly string[],
  route:'/app/flujo-de-caja',
} as const;
export function cashFlowEnabled(modules:readonly string[]){
  return modules.includes(cashFlowModule.id);
}
