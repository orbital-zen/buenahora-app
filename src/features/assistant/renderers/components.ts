import {offeredSlots} from '@/lib/api/availability';
import {escape} from '@/components/ui/html';
import {validComponent,currency,statusLabels,type UIComponent} from '@/lib/api/contracts';
import {appointmentRows} from '@/features/appointments/components/rows';
import {documentTable} from '@/features/billing/components/table';
export function renderComponent(c: UIComponent,summary:any): string {
  if (!validComponent(c))
    return '<p class="error-message">No pudimos mostrar este resultado.</p>';
  const d = c.data;
  let content = "";
  if (c.type === "AppointmentList")
    content = `<h3>Reservas ${escape(c.period || "")}</h3>${d.rows?.length ? `<div class="timeline assistant-booking-list">${appointmentRows(d.rows, d.timezone, !!d.showDate, true)}</div>` : "<p>No hay reservas en este día.</p>"}${d.total > d.rows?.length ? '<p class="muted">Mostrando las primeras 100 reservas. Abre la agenda para consultar todas.</p>' : ""}`;
  else if (c.type === "BookingForm" && Array.isArray(d.services))
    content = `<h3>Servicio para el ${escape(c.period)}</h3><div class="widget-actions">${d.services.map((s:any)=>`<button class="button" data-service-choice="${Number(s.id)}" data-day="${escape(c.period)}">${escape(s.name)}</button>`).join("")}</div><button class="text-button" data-action="availability-form">Elegir otra fecha</button>`;
  else if (c.type === "AppointmentCard")
    content = `<h3>${escape(d.customerName)}</h3><dl class="detail-grid">${Object.entries(
      {
        Servicio: d.serviceName,
        Profesional: d.professionalName,
        Inicio: new Date(d.startAt).toLocaleString("es-CL", {
          timeZone: summary.timezone,
          hour12: false,
        }),
        Estado: statusLabels[d.status] || d.status,
      },
    )
      .map(
        ([k, v]) =>
          `<div><dt>${k}</dt><dd>${escape(v || "Sin información")}</dd></div>`,
      )
      .join(
        "",
      )}</dl>${["pending", "confirmed"].includes(d.status) ? `<div class="widget-actions"><button class="button" data-reschedule="${Number(d.id)}">Reagendar</button><button class="text-button" data-cancel="${Number(d.id)}">Cancelar reserva</button></div>` : ""}`;
  else if (c.type === "TaxDocumentList")
    content = "<h3>Documentos tributarios</h3>" + documentTable(d);
  else if (c.type === "TaxDocumentStatus")
    content = `<h3>Documento ${escape(d.folio || "sin folio")}</h3><dl class="detail-grid">${Object.entries(
      {
        Tipo: d.type,
        Estado: statusLabels[d.state] || d.state,
        Monto: currency(d.amount),
        Entorno: d.environment,
        Código: d.last_code || "No registrado",
      },
    )
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${escape(v)}</dd></div>`)
      .join(
        "",
      )}</dl><a class="text-button" href="/app/tienda/facturas-y-boletas">Abrir facturación</a>`;
  else if (c.type === "AvailabilityPicker")
    content = `<h3>Horarios del ${escape(c.period)}</h3><p class="widget-description">${Number(d.durationMinutes)} minutos · ${escape(d.timezone)}</p>${d.occupancy ? `<p class="widget-description">${d.occupancy.free} horarios libres de ${d.occupancy.candidates} ofrecibles${d.occupancy.percent !== null ? " · " + d.occupancy.percent + "% ocupados" : ""}</p>` : ""}<div class="slots">${offeredSlots(d.slots,Number(d.durationMinutes)).map((s: any) => `<button class="slot" data-slot="${escape(s.start)}" data-reschedule-booking="${d.bookingId ? Number(d.bookingId) : ""}" data-service="${Number(d.serviceId)}" data-professional="${Number(d.professionalId) || ""}" data-location="${Number(d.locationId) || ""}">${escape(s.time)}</button>`).join("") || "<p>No hay horarios disponibles para esta selección.</p>"}</div>`;
  else if (c.type === "RevenueChart" || c.type === "MetricCard") {
    const rows = d.rows || [],
      amounts = rows.map((r: any) => Number(r.amount)),
      max = Math.max(1, ...amounts);
    content = `<h3>Montos facturados</h3><div class="widget-number">${escape(currency(d.total, d.currency))}</div><p class="widget-description">${Number(d.count)} documentos · período anterior: ${escape(currency(d.previous, d.currency))}</p>${rows.length ? `<div class="spark-bars" role="img" aria-label="Montos por documento del período">${rows.map((r: any) => `<span style="height:${Math.max(2, (Number(r.amount) / max) * 100)}%" title="${escape(currency(r.amount))}"></span>`).join("")}</div>` : ""}${d.limited ? '<p class="error-message">Historial limitado a 100 documentos: los totales pueden ser parciales.</p>' : ""}`;
  } else if (c.type === "ConfirmationCard" && d.state && d.state !== "prepared")
    content = `<h3>${d.state === "complete" ? "Acción confirmada" : d.state === "expired" ? "Confirmación vencida" : d.state === "discarded" ? "Confirmación descartada" : "Acción en revisión"}</h3><p class="widget-description">${d.state === "complete" ? "El resultado confirmado aparece en esta conversación." : "Consulta la agenda antes de preparar otra acción."}</p>`;
  else if (c.type === "ConfirmationCard")
    content = `<h3>Revisa antes de confirmar</h3><p class="widget-description">${{ prepareAppointment: "Crear una reserva", prepareCancellation: "Cancelar una reserva", prepareReschedule: "Cambiar el horario de una reserva" }[d.tool as string] || "Modificar reserva"}</p><dl class="detail-grid">${Object.entries(
      d.preview
        ? {
            service: d.preview.service,
            professional: d.preview.professional,
            customerName: d.preview.customer,
            startAt: new Date(d.preview.startAt).toLocaleString("es-CL", {
              timeZone: d.preview.timezone,
              hour12: false,
            }),
            timezone: d.preview.timezone,
            ...(d.preview.previousStartAt
              ? {
                  previousStartAt: new Date(
                    d.preview.previousStartAt,
                  ).toLocaleString("es-CL", {
                    timeZone: d.preview.timezone,
                    hour12: false,
                  }),
                }
              : {}),
            ...(d.preview.amount !== undefined
              ? { amount: currency(d.preview.amount, d.preview.currency) }
              : {}),
          }
        : d.parameters,
    )
      .filter(
        ([k]) =>
          !["requestKey", "action", "version", "expectedAmount"].includes(k),
      )
      .map(
        ([k, v]) =>
          `<div><dt>${escape(({ service: "Servicio", professional: "Profesional", amount: "Monto de la reserva", timezone: "Zona horaria", previousStartAt: "Horario anterior", serviceId: "Servicio", professionalId: "Profesional", locationId: "Sucursal", startAt: "Fecha y hora", customerName: "Cliente", customerEmail: "Correo", quantity: "Asistentes", id: "Reserva", status: "Nuevo estado", reason: "Motivo" } as any)[k] || k)}</dt><dd>${escape(v ?? "Sin asignar")}</dd></div>`,
      )
      .join(
        "",
      )}</dl><div class="widget-actions"><button class="button primary" data-confirm="${escape(d.id)}">Confirmar</button><button class="button" data-dismiss-confirm>Descartar</button></div>`;
  else if (c.type === "ActionResult")
    content = `<h3 class="positive-copy">${d.ok ? "Cambio confirmado" : "Resultado"}</h3><p>${escape(d.message)}</p>${d.booking?.id ? `<button class="text-button" data-booking="${Number(d.booking.id)}">Ver reserva</button>` : ""}`;
  else if (c.type === "DataTable")
    content = `<h3>Resultados</h3>${d.length ? `<table><thead><tr><th>ID</th><th>Nombre</th></tr></thead><tbody>${d.map((r: any) => `<tr><td>${Number(r.id)}</td><td>${escape(r.name)}</td></tr>`).join("")}</tbody></table>` : "<p>No hay resultados.</p>"}`;
  else if (c.type === "Summary" || c.type === "PendingActions")
    content = `<h3>Resumen del negocio</h3><p>${d.schedule ? `${Number(d.schedule.todayTotal)} reservas hoy.` : "No hay información de reservas disponible."}</p><p class="widget-description">${Array.isArray(d.documents) ? d.documents.length + " documentos en el historial consultado." : "No hay información tributaria disponible."}</p>`;
  else if (c.type === "ErrorCard")
    content = `<p class="error-message">${escape(d.message)}</p>`;
  else content = "<p>Consulta este resultado en el módulo correspondiente.</p>";
  return `<div class="generative-card" data-component="${escape(c.type)}">${content}<p class="widget-source">${escape(c.source)}${c.period ? " · " + escape(c.period) : ""}</p></div>`;
}
