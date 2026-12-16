import {installReservations} from '../../src/features/appointments/catalog/client';
/** Adapter to the existing contact catalogue; no duplicate patient storage or clinical data. */
export function installPatients(options:Parameters<typeof installReservations>[0]){
  const directory=installReservations({...options,patients:true});
  directory.setSection('customer');directory.render();
  return directory;
}
