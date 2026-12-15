import {escape} from '@/components/ui/html';
import {icon} from '@/components/ui/icon-markup';
import {currency,businessDay,statusLabels} from '@/lib/api/contracts';
import {appointmentRows} from '@/features/appointments/components/rows';
import {documentTable} from '@/features/billing/components/table';
export function renderTodayWidget(id:string,size:string,summary:any,loading:boolean,authenticated:boolean){
function stateCard(source: string, id: string) {
  const error = summary.sources[source] === "error";
  const subject = id === "availability"
    ? ["Consulta los horarios libres", "Busca horarios disponibles por servicio y profesional."]
    : id === "upcoming"
      ? ["Consulta las próximas reservas", "Revisa las horas, clientes y servicios agendados."]
      : id === "billing" || id === "documents"
        ? ["Consulta los montos facturados", "Revisa los documentos emitidos y sus montos. No son pagos recibidos."]
        : ["Consulta las reservas de hoy", "Revisa la cantidad de reservas y su estado."];
  const description = error
    ? "No pudimos cargar los datos. Intenta nuevamente."
    : authenticated
      ? "El módulo no está habilitado o tu cuenta no tiene acceso."
      : subject[1] + " Inicia sesión para ver los datos.";
  return `<div class="widget-empty"><span class="empty-mark">${icon(id === "billing" || id === "documents" ? "billing" : id === "availability" ? "availability" : "calendar")}</span><strong>${error ? "No se pudo cargar la información" : subject[0]}</strong><p>${description}</p></div>`;
}
function pendingItems() {
  const s = summary.schedule?.daily?.find(
    (d: any) => String(d.day).slice(0, 10) === summary.today,
  );
  const docs = summary.documents || [];
  const list = [];
  if (s?.pending)
    list.push({
      count: s.pending,
      label: "Reservas pendientes hoy",
      tool: "getPendingAppointments",
    });
  const rejected = docs.filter((d: any) => d.state === "rejected");
  if (rejected.length)
    list.push({
      count: rejected.length,
      label: "Documentos rechazados",
      tool: "getTaxDocuments",
    });
  const review = docs.filter((d: any) =>
    ["review", "failed"].includes(d.state),
  );
  if (review.length)
    list.push({
      count: review.length,
      label: "Documentos por revisar",
      tool: "getTaxDocuments",
    });
  return list;
}
function renderWidget(id: string, size: string) {
  const s = summary.schedule,
    d = summary.documents;
  const source =
    id === "billing" || id === "documents"
      ? "billing"
      : id === "attention" || id === "insight"
        ? null
        : "reservations";
  if (
    loading &&
    (!source ||
      !["ready", "error", "unavailable"].includes(summary.sources[source]))
  )
    return '<div class="skeleton-line"></div><div class="skeleton-block"></div><p class="widget-source">Consultando datos…</p>';
  if (id === "appointments") {
    if (!s) return stateCard("reservations", id);
    const day = s.daily.find(
      (r: any) => String(r.day).slice(0, 10) === summary.today,
    );
    const today = s.today || [],
      completed = today.filter((r: any) => r.status === "completed").length,
      total = Number(day?.count || 0),
      confirmed = today.filter((r: any) => r.status === "confirmed").length;
    return `<div class="widget-number">${total}<span class="widget-unit"> ${total === 1 ? "reserva" : "reservas"}</span></div><p class="widget-description">${total ? "Reservas registradas para hoy." : "No tienes reservas para hoy."}</p><div class="status-breakdown medium-only"><div><strong>${confirmed}</strong><span>Confirmadas${today.length >= 40 ? "*" : ""}</span></div><div><strong>${day?.pending || 0}</strong><span>Pendientes</span></div><div><strong>${day?.canceled || 0}</strong><span>Canceladas</span></div><div><strong>${completed}</strong><span>Completadas${today.length >= 40 ? "*" : ""}</span></div></div><div class="progress-track medium-only"><span style="width:${total ? Math.round((completed / total) * 100) : 0}%"></span></div><p class="widget-source">${completed} de ${total} completadas${today.length >= 40 ? " · *Detalle limitado a 40 reservas" : ""}</p>${today.length ? `<div class="timeline today-people">${appointmentRows(today.slice(0,size === "expanded" ? 8 : 3))}</div>${Number(s.todayTotal) > 3 && size !== "expanded" ? `<p class="widget-source">Mostrando 3 de ${Number(s.todayTotal)} atenciones</p>` : ""}` : ""}<div class="widget-actions"><a class="text-button" href="/app/agendamiento">Abrir agenda</a></div>`;
  }
  if (id === "upcoming") {
    if (!s) return stateCard("reservations", id);
    const rows = s.upcoming || [];
    return `<div class="reservation-count"><strong>${Number(s.upcomingTotal ?? rows.length)}</strong><span> ${Number(s.upcomingTotal ?? rows.length) === 1 ? "reserva por atender" : "reservas por atender"}</span></div>${rows.length ? `<div class="timeline">${appointmentRows(rows.slice(0, size === "expanded" ? 6 : 3), summary.timezone, true)}</div>` : '<div class="widget-empty"><span class="empty-mark">' + icon("calendar") + "</span><strong>Sin próximas reservas</strong><p>No hay próximas reservas registradas.</p></div>"}<div class="widget-actions"><button class="button primary" data-action="booking-form">Nueva reserva</button><a class="text-button" href="/app/agendamiento">Ver agenda</a></div>`;
  }
  if (id === "billing") {
    if (!d) return stateCard("billing", id);
    const rows = d.filter(
      (r: any) =>
        businessDay(new Date(r.created_at), summary.timezone) ===
          summary.today &&
        ![61, 56].includes(Number(r.type)) &&
        r.folio != null &&
        !["rejected", "failed", "draft", "queued"].includes(r.state),
    );
    const amount = summary.billingToday?.total;
    if (amount === undefined) return stateCard("billing", id);
    return `<div class="widget-number">${escape(currency(amount, summary.currency))}</div><p class="widget-description">${summary.billingToday.count} boletas y facturas con folio hoy</p><p class="widget-source">Montos facturados, no pagos recibidos.<br>Excluye notas de ajuste y rechazados.</p><div class="widget-actions medium-only"><button class="text-button" data-tool="getBillingSummary">Ver esta semana</button></div>`;
  }
  if (id === "attention") {
    const ready =
      summary.sources.reservations === "ready" ||
      summary.sources.billing === "ready";
    if (!ready)
      return (
        '<div class="widget-empty"><span class="empty-mark">' +
        icon("attention") +
        `</span><strong>Pendientes no disponibles</strong><p>${authenticated ? "No se pudieron consultar las reservas y los documentos. Revisa el acceso a estos módulos." : "Inicia sesión para revisar reservas por confirmar y documentos pendientes."}</p></div>`
      );
    const items = pendingItems();
    return items.length
      ? items
          .map(
            (i) =>
              `<button class="list-button" data-tool="${i.tool}"><div class="attention-item"><span class="attention-count">${i.count}</span><span>${i.label}</span></div></button>`,
          )
          .join("")
      : `<div class="widget-empty"><span class="empty-mark positive-copy">${icon("check")}</span><strong>Sin asuntos pendientes</strong><p>No hay asuntos pendientes en las fuentes consultadas.</p></div>${Object.values(summary.sources).includes("error") ? '<p class="widget-source">Hay una fuente que no pudimos consultar.</p>' : ""}`;
  }
  if (id === "documents") {
    if (!d) return stateCard("billing", id);
    return `<div class="widget-number">${d.length}<span class="widget-unit"> documentos</span></div><p class="widget-description">Historial más reciente · máximo 100</p><div class="medium-only">${["accepted", "pending", "rejected", "review"].map((status) => `<div class="attention-item"><span>${statusLabels[status]}</span><strong style="margin-left:auto">${d.filter((r: any) => r.state === status).length}</strong></div>`).join("")}</div><div class="expanded-only">${documentTable(d.slice(0, 5))}</div><div class="widget-actions"><button class="text-button" data-tool="getTaxDocuments">Revisar documentos</button></div>`;
  }
  if (id === "availability") {
    const a = summary.lastAvailability?.data || s?.availabilityPreview;
    const period = summary.lastAvailability?.period || s?.availabilityPreview?.day;
    if (a) {
      const selection = [a.serviceName, a.professionalName, a.locationName].filter(Boolean).join(" · ");
      return `<p class="widget-description">${escape(selection || "Selección consultada")} · ${escape(period)}</p><div class="slots availability-preview">${a.slots.slice(0,2).map((slot: any) => `<button class="slot" data-slot="${escape(slot.start)}" data-service="${Number(a.serviceId)}" data-professional="${Number(a.professionalId)||""}" data-location="${Number(a.locationId)||""}">${escape(slot.time)}</button>`).join("") || '<p>No quedan horarios libres para esta selección.</p>'}</div><p class="widget-source">${a.slots.length} horarios disponibles para este servicio y profesional. Se verifican nuevamente al reservar.</p><div class="widget-actions"><button class="button" data-action="availability-form">Buscar otros horarios</button></div>`;
    }
    if (!s) return stateCard("reservations", id);
    return `<div class="widget-empty"><span class="empty-mark">${icon("availability")}</span><strong>Busca horarios libres</strong><p>Selecciona un servicio, un profesional y una fecha para consultar horarios disponibles.</p></div><div class="widget-actions"><button class="button" data-action="availability-form">Consultar horarios</button><button class="text-button medium-only" data-context="availability">Ver con el asistente</button></div>`;
  }
  if (id === "insight") {
    const p = pendingItems();
    const ready =
      summary.sources.reservations === "ready" ||
      summary.sources.billing === "ready";
    const title = p.length
      ? "Pendientes para revisar"
      : ready
        ? "Sin sugerencias por ahora"
        : "Sugerencias no disponibles";
    return `<div class="insight-content"><h2 class="widget-title">${title}</h2><button class="button secondary" data-context="insight">Revisar con el asistente</button></div>`;
  }
  return "";
}

return renderWidget(id,size);
}
