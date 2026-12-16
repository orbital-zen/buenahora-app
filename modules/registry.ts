import {billingModule} from './billing-cl/module.ts';
import {reservationsModule} from './reservations/module.ts';
import {patientsModule} from './patients/module.ts';
export const availableModules=[billingModule,reservationsModule,patientsModule] as const;
