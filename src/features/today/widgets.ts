import {renderDayAgenda,dayAgendaRows} from './day-agenda';
import {escape} from '@/components/ui/html';
import {icon} from '@/components/ui/icon-markup';
import {currency,statusLabels,time} from '@/lib/api/contracts';
import {appointmentRows} from '@/features/appointments/components/rows';
import {documentTable} from '@/features/billing/components/table';
import {selectedAvailability,availabilityDayNavigation} from './availability';
export const WIDGET_PAGE_SIZE = 2;

function billingModuleCard(amount:number,count:number,currencyCode:string,example=false) {
  return `<div class="billing-overview widget-module-body">
    ${example?'<p class="billing-period">Datos de ejemplo</p>':""}
    <div class="billing-metrics"><div class="widget-number">${escape(currency(amount,currencyCode))}</div>
      <p class="billing-document-pill">${count} ${count===1?"doc.":"docs."} hoy</p>
    </div>
    <div class="widget-module-footer"><p class="billing-value">Boletas, facturas y sus estados en un solo lugar.</p><a class="button primary" href="/app/facturacion">Ver facturación</a></div>
  </div>`;

}


function widgetPager(id: string, total: number, peopleCount: number, previous: string, next: string) {
  if (total <= WIDGET_PAGE_SIZE) return "";
  return `<div class="widget-pager" data-page="0" data-total="${total}" data-people-count="${peopleCount}">
    <span class="pending-page-count" aria-live="polite">${WIDGET_PAGE_SIZE} de ${peopleCount} personas</span>
    <div class="pending-page-arrows">
      <button type="button" data-pager-step="-1" aria-label="${previous}" aria-controls="${id}" aria-disabled="true">‹</button>
      <button type="button" data-pager-step="1" aria-label="${next}" aria-controls="${id}" aria-disabled="false">›</button>
    </div>
  </div>`;
}

export function todayWidgetSubtitle(id: string, summary: any) {
  const schedule = summary.schedule;
  if (id === "attention") {
    const count = Number(schedule?.daily?.find((entry: any) => String(entry.day).slice(0, 10) === summary.today)?.pending);
    const people = schedule?.pendingToday ?? schedule?.today?.filter((row: any) => row.status === "pending");
    if (!count || !people?.length) return "";
    return count === 1 ? "1 reserva pendiente hoy" : `${count} reservas pendientes hoy`;
  }
  if (id !== "availability") return "";
  const preview = selectedAvailability(summary);
  if (!preview) return "";
  return [preview.serviceName, document.body.dataset.practiceMode !== "solo" && preview.professionalName,
    preview.locationName].filter(Boolean).join(" · ");
}

export function renderTodayWidget(id:string,summary:any,loading:boolean,authenticated:boolean,sampleBilling = false){
function stateCard(source: string, id: string) {
  const error = summary.sources[source] === "error";
  const subject = id === "availability"
    ? ["Consulta los horarios libres", "Busca horas libres por servicio y fecha."]
    : id === "upcoming"
      ? ["Consulta las próximas reservas", "Revisa las horas, pacientes y servicios agendados."]
      : id === "billing" || id === "documents"
        ? ["Consulta tu facturación", "Revisa boletas, facturas y su historial desde el módulo de facturación."]
        : ["Consulta las reservas de hoy", "Revisa la cantidad de reservas y su estado."];
  const description = error
    ? "No pudimos cargar los datos. Intenta nuevamente."
    : authenticated
      ? "El módulo no está habilitado o tu cuenta no tiene acceso."
      : subject[1] + " Inicia sesión para ver los datos.";
  const billing=id==='billing'||id==='documents';
  if(billing)return `<div class="widget-module-body"><strong>${error?'No se pudo cargar la información':subject[0]}</strong><div class="widget-module-footer"><p>${description}</p><a class="button primary" href="/app/facturacion">Ver facturación</a></div></div>`;
  return `<div class="widget-empty"><span class="empty-mark">${icon(id === "availability" ? "availability" : "calendar")}</span><strong>${error ? "No se pudo cargar la información" : subject[0]}</strong><p>${description}</p></div>`;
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
function renderWidget(id: string) {
  const s = summary.schedule,
    d = summary.documents;
  const source =
    id === "billing" || id === "documents"
      ? "billing"
      : id === "attention" || id === "insight"
        ? null
        : "reservations";
  if (id === "billing" && sampleBilling) {
    return billingModuleCard(65000,2,"CLP",true);
  }
  if (
    loading &&
    (source
      ? !["ready", "error", "unavailable"].includes(summary.sources[source])
      : !s && !d)
  )
    return '<div class="skeleton-line"></div><div class="skeleton-block"></div><p class="widget-source">Consultando datos…</p>';
  if (id === "appointments") {
    if (!s) return stateCard("reservations", id);
    const day = s.daily.find(
      (r: any) => String(r.day).slice(0, 10) === summary.today,
    );
    const today = [...(s.today || [])].sort((a:any,b:any)=>Date.parse(a.startAt)-Date.parse(b.startAt));
    const total = Number(s.todayTotal ?? day?.count ?? today.length);
    const completed = Number(day?.completed ?? today.filter((row: any) => row.status === "completed").length);
    if (day && !total) {
      const next = s.upcoming?.[0];
      const date = next && new Date(next.startAt).toLocaleDateString("es-CL", {
        weekday:"long",day:"numeric",month:"long",timeZone:summary.timezone,
      });
      return `<h3 class="free-day">Sin reservas hoy</h3>
        ${next ? `<p class="widget-description">Tu próxima atención es el ${escape(date)} a las ${escape(time(next.startAt,summary.timezone))}.</p>` : ""}
        <div class="widget-actions"><a class="button widget-button-white" href="/app/agendamiento">Abrir agenda</a></div>`;
    }
    const todayList = today.length ? `<div class="timeline booking-preview-list today-people day-appointments"
      data-booking-list="today" role="region" tabindex="0" aria-label="Lista de reservas de hoy">
      ${dayAgendaRows(today, summary.timezone)}
      ${authenticated && (s.hasMoreToday ?? today.length < Number(s.todayTotal)) ? '<button type="button" class="text-button" data-more-bookings>Ver más reservas</button>' : ""}
    </div>` : "";
    const progress = total ? Math.min(100, Math.max(0, completed / total * 100)) : 0;
    return `<figure class="today-progress">
      <div class="today-progress-heading">
        <div class="today-progress-total"><strong>${total}</strong><span>${total === 1 ? "reserva" : "reservas"}</span></div>
        <figcaption>${completed === total ? '<span class="today-progress-check" aria-hidden="true">✓</span>' : ""}${completed} de ${total} completadas</figcaption>
      </div>
      <div class="today-progress-track" role="progressbar" aria-label="Reservas completadas hoy" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${completed}" aria-valuetext="${completed} de ${total} completadas">
        <span style="width:${progress}%"></span>
      </div>
    </figure>${todayList}<div class="widget-actions"><a class="button widget-button-white" href="/app/agendamiento">Abrir agenda</a></div>`;
  }
  if (id === "upcoming") {
    if (!s) return stateCard("reservations", id);
    return `${renderDayAgenda(summary)}
      <div class="widget-actions"><button class="button primary" data-action="booking-form">Nueva reserva</button><a class="button widget-button-white" href="/app/agendamiento">Ver agenda</a></div>`;
  }
  if (id === "billing") {
    if (!d) return stateCard("billing", id);
    const amount = summary.billingToday?.total;
    if (amount === undefined) return stateCard("billing", id);
    return billingModuleCard(Number(amount),Number(summary.billingToday.count),summary.currency);
  }
  if (id === "attention") {
    const ready =
      !!s || summary.sources.reservations === "ready" ||
      summary.sources.billing === "ready";
    if (!ready)
      return (
        '<div class="widget-empty"><span class="empty-mark">' +
        icon("attention") +
        `</span><strong>Pendientes no disponibles</strong><p>${authenticated ? "No se pudieron consultar las reservas y los documentos. Revisa el acceso a estos módulos." : "Inicia sesión para revisar reservas por confirmar y documentos pendientes."}</p></div>`
      );
    const items = pendingItems();
    const people = s?.pendingToday ?? s?.today?.filter((row: any) => row.status === "pending") ?? [];
    return items.length
      ? items.map((item) => {
          if (item.tool === "getPendingAppointments" && people.length) {
            return `<div class="attention-bookings">
              <div class="pending-browser" data-paged-widget="pending" data-page-key="${Number(people[0].id)}">
                <div id="pending-people" role="region" aria-label="Reservas pendientes de hoy">
                  ${Array.from({ length: Math.ceil(people.length / WIDGET_PAGE_SIZE) }, (_, page) =>
                    `<div class="attention-people" data-page-index="${page}" ${page ? "hidden" : ""}>
                      ${appointmentRows(people.slice(page * WIDGET_PAGE_SIZE, (page + 1) * WIDGET_PAGE_SIZE), summary.timezone, false, true)}
                    </div>`).join("")}
                </div>
                ${widgetPager("pending-people", people.length, Math.max(people.length, item.count), "Pendientes anteriores", "Pendientes siguientes")}
              </div>
              ${item.count > people.length ? '<button class="text-button" data-tool="getPendingAppointments">Ver todos los pendientes</button>' : ""}
            </div>`;
          }
          return `<button class="list-button" data-tool="${item.tool}"><div class="attention-item"><span class="attention-count">${item.count}</span><span>${item.label}</span></div></button>`;
        }).join("")
      : `<div class="attention-clear">${icon("check")} Sin asuntos pendientes</div>${Object.values(summary.sources).includes("error") ? '<p class="widget-source">Hay una fuente que no pudimos consultar.</p>' : ""}`;
  }
  if (id === "documents") {
    if (!d) return stateCard("billing", id);
    return `<div class="widget-number">${d.length}<span class="widget-unit"> documentos</span></div><p class="widget-description">Historial más reciente · máximo 100</p><div class="medium-only">${["accepted", "pending", "rejected", "review"].map((status) => `<div class="attention-item"><span>${statusLabels[status]}</span><strong style="margin-left:auto">${d.filter((r: any) => r.state === status).length}</strong></div>`).join("")}</div><div class="expanded-only">${documentTable(d.slice(0, 5))}</div><div class="widget-actions"><button class="text-button" data-tool="getTaxDocuments">Revisar documentos</button></div>`;
  }
  if (id === "availability") {
    const a = selectedAvailability(summary);
    if (a) {
      const slots = a.slots as {start: string; time: string}[];
      const buttons = slots.map((slot) => {
        const date = new Date(slot.start).toLocaleDateString("es-CL",{
          day:"2-digit",month:"short",timeZone:summary.timezone,
        }).replaceAll(".","").replaceAll("-"," ");
        return `<button class="slot" type="button" aria-label="${escape(date)} a las ${escape(slot.time)}"
          data-slot="${escape(slot.start)}" data-service="${Number(a.serviceId)}"
          data-professional="${Number(a.professionalId) || ""}"
          data-location="${Number(a.locationId) || ""}"><span class="slot-date">${escape(date)}</span><span class="slot-hour">${escape(slot.time)}</span></button>`;
      }).join("");
      const state=summary.availabilityView;
      const date=new Date(a.day+'T12:00:00Z').toLocaleDateString('es-CL',{day:'numeric',month:'long',timeZone:'UTC'});
      return `<div class="availability-browser">
          <div class="slots availability-preview" id="availability-times" aria-live="polite" aria-busy="${!!state?.loading}">
            ${state?.loading?'<p>Consultando horarios…</p>':state?.error?`<div class="availability-error"><p>No pudimos consultar este día.</p><button type="button" class="text-button" data-availability-day="${escape(a.day)}">Reintentar</button></div>`:buttons || `<p>No hay horarios disponibles para el ${escape(date)}.</p>`}
          </div>
          <div class="widget-actions"><button class="button primary" data-action="availability-form">Cambiar fecha</button>
            ${availabilityDayNavigation(summary)}
          </div>
        </div>`;
    }
    if (!s) return stateCard("reservations", id);
    return `<div class="widget-empty"><span class="empty-mark">${icon("availability")}</span><strong>Busca horarios libres</strong><p>Selecciona un servicio y una fecha para consultar horarios disponibles.</p></div><div class="widget-actions"><button class="button" data-action="availability-form">Consultar horarios</button><button class="text-button medium-only" data-context="availability">Ver con el asistente</button></div>`;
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

return renderWidget(id);
}
