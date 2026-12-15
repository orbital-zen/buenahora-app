import test from 'node:test';
import assert from 'node:assert/strict';
import { schedulingSections, schedulingSection, schedulingPath } from '../src/features/appointments/catalog/navigation.ts';
test('scheduling sections have stable direct routes, support old links and reject unrelated paths', () => {
  for (const section of schedulingSections) assert.equal(schedulingSection(schedulingPath(section.id)), section.id);
  assert.equal(schedulingSection('/app/reservas'), 'dashboard');
  assert.equal(schedulingSection('/app/agendamiento/sucursales'), 'location');
  assert.equal(schedulingSection('/app/agendamiento/desconocido'), undefined);
  assert.equal(schedulingSection('/app/agendamiento/servicios/otra-ruta'), undefined);
  assert.equal(schedulingSection('/app/tienda/clientes'), undefined);
  assert.equal(new Set(schedulingSections.map((section) => section.path)).size, schedulingSections.length);
});
