import {
  agendaWeek,
  groupAgendaWeek,
  filterAgenda,
  nextAppointment,
  appointmentDuration,
  type AgendaBooking,
} from "./agenda-model";
import {
  shiftDay,
  businessDay,
  time,
  statusLabels,
} from "../../lib/api/contracts";
const escape = (v: unknown) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
const calendar =
  '<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4m8-4v4M3 11h18"/></svg>';
const clock =
  '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
export function createAgendaController(options: {
  authenticated: boolean;
  canRead: boolean;
  timezone: () => string;
  query: (input: { day: string; period?: "today" | "week"; professionalId?: number }) => Promise<any>;
  professionals: () => Promise<any>;
}) {
  const el = <T extends HTMLElement = HTMLElement>(id: string) =>
    document.getElementById(id)! as T;
  let day =
    new URL(location.href).searchParams.get("fecha") ||
    businessDay(new Date(), options.timezone());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(Date.parse(day)))
    day = businessDay(new Date(), options.timezone());
  let view: "day" | "week" = new URL(location.href).searchParams.get("vista") === "semana" ? "week" : "day";
  let professionalId = "", catalogLoaded = false;
  let rows: AgendaBooking[] = [],
    status = "all",
    search = "",
    loaded = false,
    loading = false,
    error = "",
    requestVersion = 0,
    total = 0;
  const date = (d: string, format: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("es-CL", { timeZone: "UTC", ...format }).format(
      new Date(d + "T12:00:00Z"),
    );
  function render() {
    el<HTMLInputElement>("agenda-date-picker").value = day;
    el("agenda-overview-title").textContent = view === "week" ? "Resumen de la semana" : "Resumen del día";
    el("agenda-list-title").textContent = view === "week" ? "Reservas de la semana" : "Reservas del día";
    document.querySelectorAll<HTMLElement>("[data-agenda-view]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.agendaView === view)));
    el("agenda-previous-day").setAttribute("aria-label", view === "week" ? "Semana anterior" : "Día anterior");
    el("agenda-next-day").setAttribute("aria-label", view === "week" ? "Semana siguiente" : "Día siguiente");
    el("pane-agenda").dataset.view = view;
    const dateTitle = el<HTMLTimeElement>("agenda-date-title");
    dateTitle.dateTime = day;
    dateTitle.textContent = view === "week"
      ? `${date(agendaWeek(day)[0], { day: "numeric", month: "short" })} – ${date(agendaWeek(day)[6], { day: "numeric", month: "short" })}`.replaceAll(".", "")
      : date(day, { day: "numeric", month: "short", year: "2-digit" }).replaceAll(".", "").replaceAll("-", " ");
    el("agenda-week").innerHTML = agendaWeek(day)
      .map(
        (d) =>
          `<button type="button" data-agenda-day="${d}" aria-label="${escape(date(d, { weekday: "long", day: "numeric", month: "long" }))}" aria-pressed="${d === day}"><span>${escape(date(d, { weekday: "short" }).replace(".", ""))}</span><strong>${Number(d.slice(-2))}</strong></button>`,
      )
      .join("");
    el("agenda-status").textContent = error;
    el("agenda-result-limit").hidden = true;
    el("agenda-list").setAttribute("aria-busy", String(loading));
    document
      .querySelectorAll<HTMLElement>("[data-agenda-filter]")
      .forEach((b) =>
        b.setAttribute(
          "aria-pressed",
          String(b.dataset.agendaFilter === status),
        ),
      );
    const visible = filterAgenda(rows, status, search),
      next = nextAppointment(rows);
    const canShow =
      options.authenticated && options.canRead && loaded && !loading && !error;
    const filtered = status !== "all" || !!search.trim();
    el("agenda-clear").hidden = !filtered && !professionalId;
    el<HTMLButtonElement>("agenda-refresh").disabled = loading;
    el("agenda-list-summary").textContent = canShow
      ? `${filtered ? visible.length + " de " : ""}${total} ${total === 1 ? "reserva registrada" : "reservas registradas"} · ${view === "week" ? "Semana seleccionada" : date(day, { weekday: "long", day: "numeric" })}`
      : view === "week" ? "Reservas de la semana seleccionada." : "Reservas de la fecha seleccionada.";
    if (loading) {
      el("agenda-next").innerHTML =
        '<p class="next-eyebrow">CARGANDO RESERVAS</p><div class="skeleton-line"></div><div class="skeleton-block"></div>';
      el("agenda-list").innerHTML =
        '<div class="skeleton-block"></div><div class="skeleton-line"></div>';
    } else {
      el("agenda-next").innerHTML =
        next && canShow
          ? `<div class="next-eyebrow"><span class="round-glyph">${clock}</span>${Date.parse(next.startAt) <= Date.now() ? "Horario actual" : "Próxima atención"}</div><div class="next-row"><div><h2 id="agenda-next-title">${escape(next.customerName)}</h2><p class="next-detail">${escape(next.serviceName || "Servicio")} · ${appointmentDuration(next)} min${document.body.dataset.practiceMode !== "solo" && next.professionalName ? " · " + escape(next.professionalName) : ""}</p></div><div class="next-time">${time(next.startAt, options.timezone())}<small>${escape(statusLabels[next.status] || next.status)}</small></div></div><div class="widget-actions"><button class="button next-action" data-booking="${next.id}">Ver reserva</button></div>`
          : `<div class="next-eyebrow"><span class="round-glyph">${clock}</span>Próxima atención</div><h2 id="agenda-next-title">${canShow ? "Sin próximas atenciones" : "Próxima atención"}</h2><p class="empty-next-copy">${canShow ? "No hay próximas atenciones activas en esta fecha. Puedes revisar otros días o consultar disponibilidad." : "Inicia sesión para ver el cliente, servicio y horario de la próxima reserva."}</p>`;
      const message = !options.authenticated
        ? [
            "Reservas no disponibles",
            "Inicia sesión para consultar las reservas de la fecha seleccionada.",
          ]
        : !options.canRead
          ? [
              "Sin acceso a la agenda",
              "Tu cuenta no tiene acceso al módulo de reservas.",
            ]
          : error
            ? [
                "No pudimos actualizar la agenda.",
                "Intenta nuevamente. Una consulta fallida no significa que no tengas reservas.",
              ]
            : visible.length
              ? null
              : [
                  rows.length
                    ? "No hay coincidencias."
                    : "Sin reservas en esta fecha",
                  rows.length
                    ? "Prueba con otro nombre, servicio o estado."
                    : "No hay reservas registradas para esta fecha. Puedes consultar disponibilidad o elegir otro día.",
                ];
      el("agenda-list").innerHTML = message
        ? `<div class="agenda-empty"><span class="round-glyph">${calendar}</span><h3>${message[0]}</h3><p>${message[1]}</p></div>`
        : visible
            .map(
              (r) =>
                `<article class="agenda-person"><div class="agenda-person-time">${time(r.startAt, options.timezone())}<small>${appointmentDuration(r)} min</small></div><button type="button" class="agenda-person-content" data-booking="${r.id}" aria-label="Ver reserva de ${escape(r.customerName)} a las ${time(r.startAt, options.timezone())}"><span class="person-avatar" aria-hidden="true">${escape(
                  r.customerName.split(/\s+/).slice(0, 2).map((w) => w[0]).join(""),
                )}</span><span class="agenda-person-copy"><span class="agenda-person-name">${escape(r.customerName)}</span><span class="agenda-person-meta">${escape(r.serviceName || "Servicio")}${document.body.dataset.practiceMode !== "solo" && r.professionalName ? " · " + escape(r.professionalName) : ""}</span></span><span class="status-label" data-status="${escape(r.status)}">${escape(statusLabels[r.status] || r.status)}</span></button></article>`,
            )
            .join("");

      if (view === "week" && canShow) {
        el("agenda-list").innerHTML = `<div class="agenda-week-board">${groupAgendaWeek(visible, day, options.timezone()).map(group => `<section class="agenda-week-day" aria-label="${escape(date(group.day, {weekday:"long",day:"numeric",month:"long"}))}"><h3>${escape(date(group.day, {weekday:"short",day:"numeric"}))}</h3><p class="widget-source">${group.rows.length} ${group.rows.length === 1 ? "reserva" : "reservas"}</p>${group.rows.length ? group.rows.map(row => `<button type="button" class="agenda-week-booking" data-booking="${row.id}"><time>${time(row.startAt,options.timezone())}–${time(row.endAt,options.timezone())}</time><strong>${escape(row.customerName)}</strong><span>${escape(row.serviceName || "Servicio")}</span>${row.professionalName ? `<span>${escape(row.professionalName)}</span>` : ""}<small>${escape(statusLabels[row.status] || row.status)}</small></button>`).join("") : `<p class="muted">${status !== "all" || search ? "Sin coincidencias" : "Sin reservas"}</p>`}</section>`).join("")}</div>`;
      }
      el("agenda-result-limit").hidden = !(total > rows.length && canShow);
      el("agenda-result-limit").textContent = `Mostrando ${rows.length} de ${total} reservas. Consulta el resto en la gestión avanzada.`;

    }
    el("agenda-metrics").innerHTML = [
      [view === "week" ? "Reservas de la semana" : "Reservas del día", canShow ? total : "—"],
      [
        "Por confirmar",
        canShow ? rows.filter((r) => r.status === "pending").length : "—",
      ],
      [
        "Completadas",
        canShow ? rows.filter((r) => r.status === "completed").length : "—",
      ],
    ]
      .map(
        ([label, value]) =>
          `<div class="overview-metric"><span>${label}</span><strong>${value}</strong></div>`,
      )
      .join("");
    const pending = rows.filter((r) => r.status === "pending").length;
    el("agenda-attention").innerHTML =
      `<span class="round-glyph">${calendar}</span><h2>${canShow && pending ? `${pending} ${pending === 1 ? "reserva por confirmar." : "reservas por confirmar."}` : canShow ? "Sin confirmaciones pendientes" : "Reservas por confirmar"}</h2><p>${canShow && pending ? "Revisa las reservas pendientes antes de tu próxima atención." : canShow ? "No hay confirmaciones pendientes entre las reservas consultadas." : "Inicia sesión para revisar las reservas pendientes de confirmación."}</p>${canShow && pending ? '<button class="button" data-agenda-pending>Revisar pendientes</button>' : ""}`;
  }
  async function refresh() {
    const version = ++requestVersion;
    if (!options.authenticated || !options.canRead) {
      loaded = false;
      loading = false;
      render();
      return;
    }
    loading = true;
    error = "";
    render();
    try {
      if (!catalogLoaded) {
        try {
          const catalog = await options.professionals();
          el<HTMLSelectElement>("agenda-professional").innerHTML = '<option value="">Todos los profesionales</option>' + catalog.data.map((row: any) => `<option value="${Number(row.id)}">${escape(row.name)}</option>`).join("");
          el<HTMLSelectElement>("agenda-professional").disabled = false;
          catalogLoaded = true;
        } catch { /* Reservations remain usable if the catalogue cannot be read. */ }
      }
      const result = await options.query({ day, period: view === "week" ? "week" : "today", ...(professionalId ? { professionalId: Number(professionalId) } : {}) });
      if (version !== requestVersion) return;
      rows = result.data.rows;
      total = result.data.total;
      loaded = true;
    } catch (e) {
      if (version !== requestVersion) return;
      rows = [];
      total = 0;
      loaded = false;
      error = (e as Error).message;
    } finally {
      if (version === requestVersion) {
        loading = false;
        render();
      }
    }
  }
  function selectDate(next: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(next) || !Number.isFinite(Date.parse(next)))
      return;
    day = next;
    const url = new URL(location.href);
    url.searchParams.set("fecha", day);
    if (view === "week") url.searchParams.set("vista", "semana"); else url.searchParams.delete("vista");
    history.replaceState({ ...history.state, area: "agenda" }, "", url);
    void refresh();
  }
  el("agenda-previous-day").addEventListener("click", () =>
    selectDate(shiftDay(day, view === "week" ? -7 : -1)),
  );
  el("agenda-next-day").addEventListener("click", () =>
    selectDate(shiftDay(day, view === "week" ? 7 : 1)),
  );
  el("agenda-today").addEventListener("click", () =>
    selectDate(businessDay(new Date(), options.timezone())),
  );
  el("agenda-date-picker").addEventListener("change", (e) =>
    selectDate((e.target as HTMLInputElement).value),
  );
  el("agenda-week").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>(
      "[data-agenda-day]",
    );
    if (b) { view = "day"; selectDate(b.dataset.agendaDay!); }
  });
  el("pane-agenda").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>(
      "[data-agenda-filter],[data-agenda-pending]",
    );
    if (b) {
      status = b.hasAttribute("data-agenda-pending")
        ? "pending"
        : b.dataset.agendaFilter!;
      render();
    }
  });
  el("agenda-clear").addEventListener("click", () => {
    const reload = !!professionalId;
    status = "all";
    search = "";
    professionalId = "";
    el<HTMLSelectElement>("agenda-professional").value = "";
    const field = el<HTMLInputElement>("agenda-search");
    field.value = "";
    if (reload) void refresh();
    else render();
    field.focus();
  });
  el("agenda-search").addEventListener("input", (e) => {
    search = (e.target as HTMLInputElement).value;
    render();
  });
  document.querySelectorAll<HTMLElement>("[data-agenda-view]").forEach(button => button.addEventListener("click", () => {
    view = button.dataset.agendaView === "week" ? "week" : "day";
    selectDate(day);
  }));
  el("agenda-professional").addEventListener("change", event => {
    professionalId = (event.target as HTMLSelectElement).value;
    void refresh();
  });
  el("agenda-refresh").addEventListener("click", () => void refresh());
  render();
  return {
    refresh,
    get day() {
      return day;
    },
  };
}
