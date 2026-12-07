import { createAgendaController } from "@/features/appointments/agenda";
import {
  widgetDefinitions,
  defaultLayout,
  packedColumns,
  businessDay,
  currency,
  time,
  statusLabels,
  validComponent,
  type Preferences,
  type LayoutItem,
  type UIComponent,
} from "@/features/workspace/contracts";
const $ = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!;
const $$ = (s: string) => Array.from(document.querySelectorAll<HTMLElement>(s));
const escape = (v: unknown) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
const authenticated = document.body.dataset.authenticated === "true";
const conversationKey =
  "native-conversation:" + document.body.dataset.sessionKey;
const icons = {
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>',
  billing: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  attention: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3h.01"/>',
  availability:
    '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4m8-4v4M3 10h18m-10 5 2 2 4-4"/>',
  insight:
    '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
};
const icon = (name: string) =>
  `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name as keyof typeof icons] || icons.calendar}</svg>`;
let summary: any = {
  available: JSON.parse(document.body.dataset.available || "[]"),
  sources: {},
  timezone: "America/Santiago",
  currency: "CLP",
  today: businessDay(new Date()),
};
let prefs: Preferences = {
    version: 1,
    tab: (document.body.dataset.tab as any) || "today",
    layouts: { desktop: [], tablet: [], mobile: [] },
  },
  revision = 0;
let editing = false,
  draft: Preferences | null = null,
  breakpoint = screenBreakpoint(),
  loading = authenticated;
let pendingConversation: Promise<void> | null = null,
  preferenceWrite: Promise<void> = Promise.resolve();
let conversation: any = null,
  messages: any[] = [],
  configured = false,
  busy = false,
  abort: AbortController | null = null,
  deleteID = "";
let initialized = !authenticated;
let userNavigated = false;
let activeArea = document.body.dataset.area || "workspace";
const agenda = createAgendaController({
  authenticated,
  canRead: document.body.dataset.agendaEnabled === "true",
  timezone: () => summary.timezone,
  query: (input) => queryTool("getAppointments", input),
  professionals: () => queryTool("getProfessionals"),
});
let activeTab = prefs.tab,
  scrollPositions = { today: 0, assistant: 0 },
  context: any = null,
  draftTimer: ReturnType<typeof setTimeout>,
  dragID = "";
const live = (text: string) => {
  $("#announcement").textContent = text;
};
function screenBreakpoint() {
  return window.innerWidth <= 640
    ? "mobile"
    : window.innerWidth <= 1100
      ? "tablet"
      : "desktop";
}
async function api(action: string, body?: any) {
  const r = await fetch(
    "/api/workspace/native" + (body ? "" : "?action=" + action),
    {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify({ action, ...body }) : undefined,
    },
  );
  const data = await r.json();
  if (!r.ok)
    throw new Error(data.error || "No pudimos completar la solicitud.");
  return data;
}
function defaults() {
  return defaultLayout(summary.available, document.body.dataset.role);
}
function layout() {
  const all = editing ? draft! : prefs;
  return all.layouts[breakpoint as keyof typeof all.layouts].filter((w) =>
    summary.available.includes(w.id),
  );
}
async function savePreferences() {
  if (!authenticated)
    throw new Error(
      "Inicia sesión para guardar tu distribución en todos tus dispositivos.",
    );
  const value = structuredClone(prefs);
  const pending = preferenceWrite
    .catch(() => {})
    .then(async () => {
      const data = await api("preferences", { value, revision });
      revision = data.revision;
    });
  preferenceWrite = pending;
  await pending;
}
function setTab(tab: "today" | "assistant", navigate = true) {
  if (navigate) userNavigated = true;
  if (activeArea !== "agenda") scrollPositions[activeTab] = window.scrollY;
  activeArea = "workspace";
  document.body.dataset.area = "workspace";
  $("#pane-agenda").hidden = true;
  activeTab = tab;
  document.body.dataset.tab = tab;
  for (const t of ["today", "assistant"]) {
    const button = $("#tab-" + t);
    button.setAttribute("aria-selected", String(t === tab));
    button.tabIndex = t === tab ? 0 : -1;
    $("#pane-" + t).hidden = t !== tab;
  }
  document.title = (tab === "today" ? "Hoy" : "Asistente") + " · Orbital";
  if (navigate) {
    const url = new URL(location.href);
    url.pathname = tab === "today" ? "/app" : "/app/asistente";
    url.searchParams.delete("fecha");
    url.searchParams.delete("vista");
    history.pushState({ tab }, "", url);
  }
  requestAnimationFrame(() =>
    window.scrollTo({ top: scrollPositions[tab], behavior: "instant" }),
  );
  prefs.tab = tab;
  if (authenticated && initialized)
    void savePreferences().catch((error) => {
      $("#sync-status").textContent = error.message;
    });
}
$$("[data-tab-target]").forEach((button) =>
  button.addEventListener("click", () =>
    setTab(button.dataset.tabTarget as any),
  ),
);
$(".workspace-tabs").addEventListener("keydown", (e) => {
  const event = e as KeyboardEvent;
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
  event.preventDefault();
  const tab =
    event.key === "Home"
      ? "today"
      : event.key === "End"
        ? "assistant"
        : activeTab === "today"
          ? "assistant"
          : "today";
  setTab(tab);
  $("#tab-" + tab).focus();
});
function openAgenda(navigate = true) {
  if (activeArea !== "agenda") scrollPositions[activeTab] = window.scrollY;
  activeArea = "agenda";
  document.body.dataset.area = "agenda";
  $("#pane-today").hidden = true;
  $("#pane-assistant").hidden = true;
  $("#pane-agenda").hidden = false;
  document.body.dataset.tab = "today";
  document.title = "Agenda · Orbital";
  for (const t of ["today", "assistant"]) {
    $("#tab-" + t).setAttribute("aria-selected", String(t === "today"));
    $("#tab-" + t).tabIndex = t === "today" ? 0 : -1;
  }
  if (navigate) {
    const url = new URL(location.href);
    url.pathname = "/app/agendamiento";
    url.searchParams.delete("fecha");
    url.searchParams.delete("vista");
    history.pushState({ area: "agenda" }, "", url);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  void agenda.refresh();
}
window.addEventListener("popstate", () =>
  /^\/app\/agendamiento(?:\/agenda)?\/?$/.test(location.pathname)
    ? openAgenda(false)
    : setTab(
        location.pathname === "/app/asistente" ? "assistant" : "today",
        false,
      ),
);
document.addEventListener("click", (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a[href]");
  if (
    !a ||
    e.defaultPrevented ||
    (e as MouseEvent).metaKey ||
    (e as MouseEvent).ctrlKey
  )
    return;
  const url = new URL(a.href, location.href);
  if (
    url.origin === location.origin &&
    /^\/app\/agendamiento(?:\/agenda)?\/?$/.test(url.pathname)
  ) {
    e.preventDefault();
    ($("#main-menu") as HTMLDialogElement).close();
    openAgenda();
  }
});
const showDialog = (id: string) =>
  $(id) instanceof HTMLDialogElement &&
  ($(id) as HTMLDialogElement).showModal();
$("#main-menu-trigger").addEventListener("click", () =>
  showDialog("#main-menu"),
);
$("#open-history").addEventListener("click", () => {
  showDialog("#history-dialog");
  void loadHistory();
});
$$("dialog").forEach((dialog) => {
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      const m = e as MouseEvent;
      if (
        m.clientX < r.left ||
        m.clientX > r.right ||
        m.clientY < r.top ||
        m.clientY > r.bottom
      )
        (dialog as HTMLDialogElement).close();
    }
  });
  dialog.querySelectorAll("[data-close-dialog]").forEach((b) =>
    b.addEventListener("click", () => {
      (dialog as HTMLDialogElement).close();
    }),
  );
  dialog.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      (dialog as HTMLDialogElement).close();
    }),
  );
});
const widgetLabels: Record<string, string> = {
  upcoming: "Próximas reservas",
  availability: "Horarios disponibles",
  insight: "Sugerencias",
};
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
function appointmentRows(rows: any[], timezone = summary.timezone) {
  return rows
    .map(
      (b) =>
        `<button class="list-button" data-booking="${Number(b.id)}"><div class="appointment-row"><span class="appointment-time">${escape(time(b.startAt, timezone))}</span><div><p class="appointment-name">${escape(b.customerName)}</p><p class="appointment-meta">${escape(b.serviceName || "Servicio")} ${b.professionalName ? "· " + escape(b.professionalName) : ""}</p></div><span class="status-label ${b.status === "confirmed" ? "positive" : ""}">${escape(statusLabels[b.status] || b.status)}</span></div></button>`,
    )
    .join("");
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
    return `<div class="widget-number">${total}<span class="widget-unit"> reservas</span></div><p class="widget-description">${total ? "Reservas registradas para hoy." : "No tienes reservas para hoy."}</p><div class="status-breakdown medium-only"><div><strong>${confirmed}</strong><span>Confirmadas${today.length >= 40 ? "*" : ""}</span></div><div><strong>${day?.pending || 0}</strong><span>Pendientes</span></div><div><strong>${day?.canceled || 0}</strong><span>Canceladas</span></div><div><strong>${completed}</strong><span>Completadas${today.length >= 40 ? "*" : ""}</span></div></div><div class="progress-track medium-only"><span style="width:${total ? Math.round((completed / total) * 100) : 0}%"></span></div><p class="widget-source">${completed} de ${total} completadas${today.length >= 40 ? " · *Detalle limitado a 40 reservas" : ""}</p><div class="widget-actions"><a class="text-button" href="/app/agendamiento">Abrir agenda</a></div>`;
  }
  if (id === "upcoming") {
    if (!s) return stateCard("reservations", id);
    const rows = s.upcoming || [];
    return `${rows.length ? `<div class="timeline">${appointmentRows(rows.slice(0, size === "expanded" ? 6 : 3))}</div>` : '<div class="widget-empty"><span class="empty-mark">' + icon("calendar") + "</span><strong>Sin próximas reservas</strong><p>No hay próximas reservas registradas.</p></div>"}<div class="widget-actions"><button class="button primary" data-action="booking-form">Nueva reserva</button><a class="text-button" href="/app/agendamiento">Ver agenda</a></div>`;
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
    if (summary.lastAvailability) {
      const a = summary.lastAvailability;
      return `<div class="widget-number">${a.data.occupancy?.percent === null ? "—" : Number(a.data.occupancy?.percent) + "%"}<span class="widget-unit"> de horarios ocupados</span></div><p class="widget-description">${Number(a.data.occupancy?.free)} horarios disponibles · ${escape(a.period)}</p><div class="progress-track"><span style="width:${Number(a.data.occupancy?.percent) || 0}%;background:#171717"></span></div><p class="widget-source">${escape(a.data.occupancy?.basis || "Disponibilidad consultada en el motor de reservas.")}</p><div class="widget-actions"><button class="button" data-action="availability-form">Cambiar selección</button></div>`;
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
    const description = p.length
      ? `${p[0].count} ${p[0].label.toLowerCase()}. Esta sugerencia aparece a partir del registro consultado.`
      : ready
        ? "La información consultada no señala una recomendación específica. Puedes revisar la agenda y los horarios disponibles."
        : authenticated
          ? "No hay datos disponibles para generar sugerencias."
          : "Inicia sesión para consultar sugerencias basadas en tus reservas y documentos.";
    return `<div class="insight-content"><div class="insight-text"><h3>${title}</h3><p>${escape(description)}</p></div><button class="button secondary" data-context="insight">Revisar con el asistente</button></div>`;
  }
  return "";
}
function renderGrid() {
  $("#bento-grid").setAttribute("aria-busy", String(loading));
  $("#bento-grid").classList.toggle("editing", editing);
  const columns = packedColumns(layout(), breakpoint);
  $("#bento-grid").innerHTML = layout()
    .map((w, i) => {
      if (w.id === "documents" || w.id === "fichas")
        return $("#fichas-preview").innerHTML.replace(
          'class="widget fichas-preview"',
          `class="widget fichas-preview" style="grid-column:span ${columns[i]}"`,
        );
      const definition = widgetDefinitions.find((d) => d.id === w.id)!;
      const d = { ...definition, name: widgetLabels[w.id] || definition.name };
      return `<article class="widget ${w.id === "appointments" ? "hero-widget" : ""}" data-widget="${w.id}" data-size="${w.size}" style="grid-column:span ${columns[i]}" ${editing ? 'draggable="true"' : ""} aria-label="${d.name}">${editing ? `<div class="widget-edit-controls"><button data-move="up" data-id="${w.id}" aria-label="Mover ${d.name} antes" ${i === 0 ? "disabled" : ""}>↑</button><button data-move="down" data-id="${w.id}" aria-label="Mover ${d.name} después" ${i === layout().length - 1 ? "disabled" : ""}>↓</button><label class="sr-only" for="size-${w.id}">Tamaño de ${d.name}</label><select id="size-${w.id}" data-size-control="${w.id}">${d.sizes.map((s) => `<option value="${s}" ${s === w.size ? "selected" : ""}>${{ compact: "Compacto", medium: "Mediano", expanded: "Expandido" }[s]}</option>`).join("")}</select><button data-hide="${w.id}" aria-label="Ocultar ${d.name}">×</button></div>` : ""}<div class="widget-top"><h2 class="widget-title">${d.name}</h2>${icon(w.id === "upcoming" ? "clock" : w.id === "appointments" ? "calendar" : w.id)}</div>${renderWidget(w.id, w.size)}</article>`;
    })
    .join("");
  $("#widget-catalog").innerHTML =
    "<h3>Añadir a tu inicio</h3>" +
    widgetDefinitions
      .filter(
        (d) =>
          d.id !== "documents" &&
          !(d.id === "fichas" && layout().some(w => w.id === "documents")) &&
          summary.available.includes(d.id) &&
          !layout().some((w) => w.id === d.id),
      )
      .map(
        (d) => `<button class="button" data-add="${d.id}">${widgetLabels[d.id] || d.name}</button>`,
      )
      .join("") +
    (layout().length === summary.available.length
      ? '<p class="muted">Todos los widgets disponibles están en tu inicio.</p>'
      : "");
}
function updateLayout(items: LayoutItem[]) {
  draft!.layouts[breakpoint as keyof Preferences["layouts"]] = items;
  renderGrid();
}
$("#customize").addEventListener("click", () => {
  editing = true;
  draft = structuredClone(prefs);
  breakpoint = screenBreakpoint();
  $<HTMLSelectElement>("#layout-breakpoint").value = breakpoint;
  $("#editor-toolbar").hidden = false;
  $("#widget-catalog").hidden = false;
  $("#customize").hidden = true;
  renderGrid();
});
$("#cancel-layout").addEventListener("click", () => {
  editing = false;
  draft = null;
  breakpoint = screenBreakpoint();
  $("#editor-toolbar").hidden = true;
  $("#widget-catalog").hidden = true;
  $("#customize").hidden = false;
  renderGrid();
});
$("#restore-layout").addEventListener("click", () => updateLayout(defaults()));
$("#layout-breakpoint").addEventListener("change", (e) => {
  breakpoint = (e.target as HTMLSelectElement).value;
  renderGrid();
});
$("#save-layout").addEventListener("click", async () => {
  const button = $<HTMLButtonElement>("#save-layout");
  button.disabled = true;
  const previous = prefs;
  prefs = structuredClone(draft!);
  try {
    await savePreferences();
    $("#cancel-layout").click();
    live("Distribución guardada.");
    $("#sync-status").textContent = "Distribución guardada.";
  } catch (error) {
    prefs = previous;
    $("#sync-status").textContent = (error as Error).message;
  } finally {
    button.disabled = false;
  }
});
$("#widget-catalog").addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("[data-add]");
  if (b)
    updateLayout([
      ...layout(),
      {
        id: b.dataset.add as any,
        size: widgetDefinitions.find((w) => w.id === b.dataset.add)!
          .defaultSize,
      },
    ]);
});
$("#bento-grid").addEventListener("change", (e) => {
  const s = e.target as HTMLSelectElement;
  if (s.dataset.sizeControl)
    updateLayout(
      layout().map((w) =>
        w.id === s.dataset.sizeControl ? { ...w, size: s.value as any } : w,
      ),
    );
});
$("#bento-grid").addEventListener("dragstart", (e) => {
  const event = e as DragEvent;
  const card = (event.target as HTMLElement).closest<HTMLElement>(
    "[data-widget]",
  );
  if (
    !editing ||
    !card ||
    ["BUTTON", "SELECT"].includes((event.target as HTMLElement).tagName)
  ) {
    event.preventDefault();
    return;
  }
  dragID = card.dataset.widget!;
  event.dataTransfer!.effectAllowed = "move";
  event.dataTransfer!.setData("text/plain", dragID);
  card.classList.add("dragging");
});
$("#bento-grid").addEventListener("dragover", (e) => {
  if (!editing) return;
  e.preventDefault();
  $$(".drop-target").forEach((c) => c.classList.remove("drop-target"));
  const c = (e.target as HTMLElement).closest("[data-widget]");
  if (c?.getAttribute("data-widget") !== dragID)
    c?.classList.add("drop-target");
});
$("#bento-grid").addEventListener("drop", (e) => {
  e.preventDefault();
  const c = (e.target as HTMLElement).closest<HTMLElement>("[data-widget]");
  if (!editing || !c || !dragID) return;
  const items = layout(),
    from = items.findIndex((w) => w.id === dragID),
    to = items.findIndex((w) => w.id === c.dataset.widget);
  if (from >= 0 && to >= 0) {
    items.splice(to, 0, items.splice(from, 1)[0]);
    updateLayout(items);
    live("Widget movido.");
  }
  dragID = "";
});
$("#bento-grid").addEventListener("dragend", () => {
  $$(".dragging,.drop-target").forEach((c) =>
    c.classList.remove("dragging", "drop-target"),
  );
  dragID = "";
});
window.addEventListener("resize", () => {
  if (editing) return;
  const next = screenBreakpoint();
  if (next !== breakpoint) {
    breakpoint = next;
    renderGrid();
  }
});
async function refresh(sources: string[] = ["reservations", "billing"]) {
  for (const key of ["desktop", "tablet", "mobile"] as const)
    if (!revision && !prefs.layouts[key].length)
      prefs.layouts[key] = defaults();
  if (!authenticated) {
    loading = false;
    renderGrid();
    suggestions();
    return;
  }
  loading = true;
  summary.sources = {
    ...summary.sources,
    ...Object.fromEntries(sources.map((s) => [s, "loading"])),
  };
  renderGrid();
  await Promise.all(
    sources.map(async (source) => {
      try {
        const next = await api("summary&source=" + source);
        summary = {
          ...summary,
          available: next.available,
          role: next.role,
          updatedAt: next.updatedAt,
          ...(source === "reservations"
            ? {
                schedule: next.schedule,
                timezone: next.timezone,
                currency: next.currency,
                today: next.today,
              }
            : { documents: next.documents, billingToday: next.billingToday }),
          sources: { ...summary.sources, [source]: next.sources[source] },
        };
      } catch {
        summary.sources[source] = "error";
      }
      renderGrid();
    }),
  );
  loading = false;
  $("#today-summary").textContent = summary.schedule
    ? `${summary.schedule.todayTotal} reservas activas para hoy.`
    : "Reservas, facturación y asuntos pendientes.";
  $("#data-freshness").textContent = summary.updatedAt
    ? "Última consulta a las " + time(summary.updatedAt, summary.timezone)
    : "No hay una consulta confirmada.";
  $("#sync-status").textContent = Object.values(summary.sources).includes(
    "error",
  )
    ? "No pudimos actualizar una de las fuentes. La información previa puede estar desactualizada."
    : "";
  $("#business-date").textContent = new Intl.DateTimeFormat("es-CL", {
    timeZone: summary.timezone,
    hour12: false,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  renderGrid();
  suggestions();
}
$("#refresh-data").addEventListener("click", () => void refresh());
function documentTable(rows: any[]) {
  return rows.length
    ? `<table><thead><tr><th>Documento</th><th>Folio</th><th>Estado</th><th>Monto</th></tr></thead><tbody>${rows.map((d) => `<tr><td><button class="text-button" data-document="${Number(d.id)}">Tipo ${Number(d.type)}</button></td><td>${escape(d.folio || "Sin folio")}</td><td>${escape(statusLabels[d.state] || d.state)}${d.environment === "certification" ? " · Certificación" : ""}</td><td>${escape(currency(Number(d.amount)))}</td></tr>`).join("")}</tbody></table>`
    : '<p class="widget-description">No hay documentos en el período consultado.</p>';
}
function renderComponent(c: UIComponent): string {
  if (!validComponent(c))
    return '<p class="error-message">No pudimos mostrar este resultado.</p>';
  const d = c.data;
  let content = "";
  if (c.type === "AppointmentList")
    content = `<h3>Reservas ${escape(c.period || "")}</h3>${d.rows?.length ? appointmentRows(d.rows, d.timezone) : "<p>No hay reservas en este día.</p>"}${d.total > d.rows?.length ? '<p class="muted">Mostrando las primeras 100 reservas. Abre la agenda para consultar todas.</p>' : ""}`;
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
    content = `<h3>Horarios del ${escape(c.period)}</h3><p class="widget-description">${Number(d.durationMinutes)} minutos · ${escape(d.timezone)}</p>${d.occupancy ? `<p class="widget-description">${d.occupancy.free} horarios libres de ${d.occupancy.candidates} ofrecibles${d.occupancy.percent !== null ? " · " + d.occupancy.percent + "% ocupados" : ""}</p>` : ""}<div class="slots">${d.slots.map((s: any) => `<button class="slot" data-slot="${escape(s.start)}" data-reschedule-booking="${d.bookingId ? Number(d.bookingId) : ""}" data-service="${Number(d.serviceId)}" data-professional="${Number(d.professionalId) || ""}" data-location="${Number(d.locationId) || ""}">${escape(s.time)}</button>`).join("") || "<p>No hay horarios disponibles para esta selección.</p>"}</div>`;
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
    content = `<h3>Resumen del negocio</h3><p>${d.schedule ? `${Number(d.schedule.todayTotal)} reservas activas hoy.` : "No hay información de reservas disponible."}</p><p class="widget-description">${Array.isArray(d.documents) ? d.documents.length + " documentos en el historial consultado." : "No hay información tributaria disponible."}</p>`;
  else if (c.type === "ErrorCard")
    content = `<p class="error-message">${escape(d.message)}</p>`;
  else content = "<p>Consulta este resultado en el módulo correspondiente.</p>";
  return `<div class="generative-card" data-component="${escape(c.type)}">${content}<p class="widget-source">${escape(c.source)}${c.period ? " · " + escape(c.period) : ""}</p></div>`;
}
function showDetail(component: UIComponent, title = "Detalle") {
  $("#detail-title").textContent = title;
  $("#detail-content").innerHTML = renderComponent(component);
  if (!($("#detail-dialog") as HTMLDialogElement).open)
    showDialog("#detail-dialog");
}
async function queryTool(name: string, input: any = {}) {
  return api("tool", { name, input, conversation: conversation?.id });
}
async function ensureConversation() {
  if (conversation) return;
  if (pendingConversation) return pendingConversation;
  pendingConversation = (async () => {
    conversation = await api("new-conversation", {});
    messages = [];
    sessionStorage.setItem(conversationKey, conversation.id);
  })();
  try {
    await pendingConversation;
  } finally {
    pendingConversation = null;
  }
}
async function availabilityForm(booking = false) {
  if (!authenticated) {
    showDetail({
      type: "ErrorCard",
      source: "Conexión",
      data: { message: "Inicia sesión para consultar la disponibilidad real." },
    });
    return;
  }
  showDetail(
    { type: "Summary", source: "Catálogo", data: {} },
    booking ? "Nueva reserva" : "Consultar disponibilidad",
  );
  $("#detail-content").innerHTML =
    '<p role="status">Cargando servicios y profesionales…</p>';
  try {
    const [services, professionals] = await Promise.all([
      queryTool("getServices"),
      queryTool("getProfessionals"),
    ]);
    $("#detail-content").innerHTML =
      `<form id="availability-form" class="booking-form"><label>Servicio<select name="serviceId" required><option value="">Selecciona un servicio</option>${services.data.map((s: any) => `<option value="${Number(s.id)}">${escape(s.name)}</option>`).join("")}</select></label><label>Profesional<select name="professionalId"><option value="">Sin profesional asignado</option>${professionals.data.map((s: any) => `<option value="${Number(s.id)}">${escape(s.name)}</option>`).join("")}</select></label><label>Fecha<input type="date" name="day" value="${summary.today}" required/></label><button class="button primary" type="submit">Buscar horarios</button><div id="availability-result"></div><p class="muted">Para servicios con sucursal, extras o paquetes, utiliza la gestión avanzada.</p><a class="text-button" href="/app/agendamiento/gestion">Gestión avanzada</a></form>`;
    $("#availability-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const form = e.target as HTMLFormElement;
      const data = new FormData(form);
      const b = form.querySelector<HTMLButtonElement>("[type=submit]")!;
      b.disabled = true;
      try {
        const result = await queryTool("getAvailability", {
          serviceId: Number(data.get("serviceId")),
          day: data.get("day"),
          ...(data.get("professionalId")
            ? { professionalId: Number(data.get("professionalId")) }
            : {}),
        });
        summary.lastAvailability = result;
        renderGrid();
        $("#availability-result").innerHTML = renderComponent(result);
      } catch (error) {
        $("#availability-result").textContent = (error as Error).message;
      } finally {
        b.disabled = false;
      }
    });
  } catch (error) {
    $("#detail-content").textContent = (error as Error).message;
  }
}
function renderMessages() {
  $("#assistant-empty").hidden = messages.length > 0;
  $("#messages").innerHTML = messages
    .map(
      (m) =>
        `<article class="message ${m.role}" data-message="${escape(m.id)}">${m.role === "assistant" ? '<p class="message-label">Asistente</p>' : ""}<div class="message-text">${escape(m.content)}</div><div class="message-components">${(m.components || []).filter(validComponent).map(renderComponent).join("")}</div>${["stopped", "error"].includes(m.status) ? '<p class="muted">Respuesta incompleta. Puedes volver a intentarlo.</p>' : ""}</article>`,
    )
    .join("");
}
function suggestions() {
  const entries = [];
  if (summary.available.includes("appointments"))
    entries.push(
      "¿Qué reservas tengo hoy?",
      "Muéstrame los horarios disponibles de mañana",
    );
  if (summary.available.includes("documents"))
    entries.push(
      "Revisar documentos rechazados por el SII",
      "¿Cuánto he facturado esta semana?",
    );
  if (!entries.length)
    entries.push("¿Qué información puedes consultar de mi negocio?");
  $("#suggestions").innerHTML = entries
    .map((q) => `<button data-suggestion="${escape(q)}">${escape(q)}</button>`)
    .join("");
}
function contextToAssistant(source: string) {
  context = {
    source:
      source === "availability" ? "availability-widget" : "insights-widget",
    intent:
      source === "availability"
        ? "review-available-slots"
        : "review-pending-actions",
    period: "today",
  };
  $("#context-chip").hidden = false;
  $("#context-chip").textContent =
    source === "availability"
      ? "Contexto: disponibilidad de hoy"
      : "Contexto: asuntos del negocio";
  setTab("assistant");
  const input = $<HTMLTextAreaElement>("#composer-input");
  input.value =
    source === "availability"
      ? "Ayúdame a revisar los horarios disponibles de hoy."
      : "Revisa los asuntos pendientes y explica cuáles conviene atender primero.";
  input.dispatchEvent(new Event("input"));
  input.focus();
}
async function prepareOperation(name: string, input: any) {
  await ensureConversation();
  const c = await queryTool(name, input);
  ($("#detail-dialog") as HTMLDialogElement).close();
  setTab("assistant");
  messages.push({
    id: crypto.randomUUID(),
    role: "assistant",
    content:
      "Revisa los datos. La operación se realizará solo cuando confirmes.",
    components: [c],
  });
  renderMessages();
  live("Acción preparada. Revisa los datos antes de confirmar.");
}
// Delegated interactions preserve the same behavior in widgets, details and generated components.
document.addEventListener("click", async (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("button");
  if (!b) return;
  try {
    if (b.dataset.move) {
      const items = layout(),
        i = items.findIndex((w) => w.id === b.dataset.id),
        to = i + (b.dataset.move === "up" ? -1 : 1);
      if (i >= 0 && to >= 0 && to < items.length) {
        [items[i], items[to]] = [items[to], items[i]];
        updateLayout(items);
        $(
          `[data-id="${b.dataset.id}"][data-move="${b.dataset.move}"]`,
        )?.focus();
        live("Posición actualizada.");
      }
    }
    if (b.dataset.hide)
      updateLayout(layout().filter((w) => w.id !== b.dataset.hide));
    if (b.dataset.context) contextToAssistant(b.dataset.context);
    if (b.dataset.suggestion) {
      $<HTMLTextAreaElement>("#composer-input").value = b.dataset.suggestion;
      $<HTMLTextAreaElement>("#composer-input").dispatchEvent(
        new Event("input"),
      );
      $("#composer-input").focus();
    }
    if (
      b.dataset.action === "booking-form" ||
      b.dataset.action === "availability-form"
    )
      await availabilityForm(b.dataset.action === "booking-form");
    if (b.dataset.tool) {
      const c = await queryTool(
        b.dataset.tool,
        b.dataset.tool === "getTaxDocuments"
          ? { state: "rejected" }
          : b.dataset.tool === "getBillingSummary"
            ? { period: "week" }
            : {},
      );
      showDetail(c);
    }
    if (b.dataset.booking)
      showDetail(
        await queryTool("getAppointmentDetails", {
          id: Number(b.dataset.booking),
        }),
        "Reserva",
      );
    if (b.dataset.document)
      showDetail(
        await queryTool("getTaxDocumentDetails", {
          id: Number(b.dataset.document),
        }),
        "Documento tributario",
      );
    if (b.dataset.cancel)
      await prepareOperation("prepareCancellation", {
        id: Number(b.dataset.cancel),
      });
    if (b.dataset.reschedule) {
      const id = Number(b.dataset.reschedule),
        detail = await queryTool("getAppointmentDetails", { id }),
        booking = detail.data;
      $("#detail-content").innerHTML =
        `<p>${escape(booking.customerName)} · ${escape(booking.serviceName)}</p><form id="reschedule-form" class="booking-form"><label>Fecha<input type="date" name="day" value="${summary.today}" required/></label><button class="button primary">Buscar horarios</button><div id="reschedule-result"></div></form>`;
      $("#reschedule-form").addEventListener("submit", async (ev) => {
        ev.preventDefault();
        try {
          const result = await queryTool("getAvailability", {
            id,
            serviceId: booking.serviceId,
            ...(booking.professionalId
              ? { professionalId: booking.professionalId }
              : {}),
            ...(booking.locationId ? { locationId: booking.locationId } : {}),
            quantity: booking.quantity,
            day: new FormData(ev.target as HTMLFormElement).get("day"),
          });
          $("#reschedule-result").innerHTML = renderComponent(result);
        } catch (error) {
          $("#reschedule-result").textContent = (error as Error).message;
        }
      });
    }
    if (b.dataset.slot && b.dataset.rescheduleBooking) {
      await prepareOperation("prepareReschedule", {
        id: Number(b.dataset.rescheduleBooking),
        startAt: b.dataset.slot,
      });
      return;
    }
    if (b.dataset.slot) {
      const params = {
        serviceId: Number(b.dataset.service),
        ...(b.dataset.professional
          ? { professionalId: Number(b.dataset.professional) }
          : {}),
        ...(b.dataset.location
          ? { locationId: Number(b.dataset.location) }
          : {}),
        startAt: b.dataset.slot,
        quantity: 1,
      };
      $("#detail-title").textContent = "Preparar reserva";
      $("#detail-content").innerHTML =
        `<p>${escape(new Date(params.startAt!).toLocaleString("es-CL", { timeZone: summary.timezone, hour12: false }))} · ${escape(summary.timezone)}</p><form class="booking-form" id="booking-form"><label>Nombre del cliente<input name="customerName" autocomplete="name" maxlength="120" required/></label><label>Correo del cliente<input name="customerEmail" type="email" autocomplete="email" required/></label><button class="button primary">Revisar reserva</button><p class="muted">Todavía no se creará ninguna reserva.</p></form>`;
      if (!($("#detail-dialog") as HTMLDialogElement).open)
        showDialog("#detail-dialog");
      $("#booking-form").addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const form = ev.target as HTMLFormElement;
        try {
          await prepareOperation("prepareAppointment", {
            ...params,
            ...Object.fromEntries(new FormData(form)),
          });
        } catch (error) {
          const p = document.createElement("p");
          p.className = "error-message";
          p.textContent = (error as Error).message;
          form.append(p);
        }
      });
    }
    if (b.hasAttribute("data-dismiss-confirm")) {
      const id = b
        .closest(".generative-card")
        ?.querySelector<HTMLElement>("[data-confirm]")?.dataset.confirm;
      if (id) await api("dismiss", { id });
      b.closest(".generative-card")!.innerHTML =
        '<p class="muted">Confirmación descartada. No se realizó ningún cambio.</p>';
    }
    if (b.dataset.confirm) {
      (b as HTMLButtonElement).disabled = true;
      b.textContent = "Confirmando…";
      try {
        const result = await api("confirm", { id: b.dataset.confirm });
        b.closest(".generative-card")!.outerHTML = renderComponent(result);
        await refresh(["reservations"]);
        await agenda.refresh();
        live("La reserva se actualizó.");
      } catch (error) {
        (b as HTMLButtonElement).disabled = false;
        b.textContent = "Confirmar";
        $("#assistant-error").textContent = (error as Error).message;
      }
    }
  } catch (error) {
    $("#assistant-error").textContent = (error as Error).message;
    $("#sync-status").textContent = (error as Error).message;
  }
});
async function loadHistory() {
  if (!authenticated) {
    $("#history-list").innerHTML =
      '<p class="widget-description">Inicia sesión para recuperar tus conversaciones.</p>';
    return;
  }
  try {
    const search = $<HTMLInputElement>("#history-search").value;
    const r = await fetch(
      "/api/workspace/native?action=conversations&search=" +
        encodeURIComponent(search),
    );
    const data = await r.json();
    if (!r.ok) throw new Error(data.error);
    $("#history-list").innerHTML = data.conversations.length
      ? data.conversations
          .map(
            (c: any) =>
              `<div class="history-item"><button data-open-conversation="${escape(c.id)}">${escape(c.title)}</button><p class="muted">${escape(new Date(c.updated_at).toLocaleDateString("es-CL"))}</p><div class="inline-actions"><button class="text-button" data-rename-conversation="${escape(c.id)}">Renombrar</button><button class="text-button" data-delete-conversation="${escape(c.id)}">Eliminar</button></div></div>`,
          )
          .join("")
      : '<p class="widget-description">Todavía no tienes conversaciones.</p>';
  } catch (error) {
    $("#history-list").textContent = (error as Error).message;
  }
}
$("#history-search").addEventListener("input", () => void loadHistory());
async function openConversation(id: string, activate = true) {
  if (busy) return;
  const history = await api("conversations");
  const c = history.conversations.find((c: any) => c.id === id);
  if (!c) throw new Error("Conversación no disponible.");
  const r = await fetch(
    "/api/workspace/native?action=messages&id=" + encodeURIComponent(id),
  );
  const data = await r.json();
  if (!r.ok) throw new Error(data.error);
  conversation = c;
  messages = data.messages;
  sessionStorage.setItem(conversationKey, id);
  $<HTMLTextAreaElement>("#composer-input").value = c.draft || "";
  renderMessages();
  ($("#history-dialog") as HTMLDialogElement).close();
  if (activate) setTab("assistant");
}
$("#history-list").addEventListener("click", async (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>("button");
  if (!b) return;
  try {
    if (b.dataset.openConversation)
      await openConversation(b.dataset.openConversation);
    if (b.dataset.renameConversation) {
      const id = b.dataset.renameConversation;
      const container = b.closest(".history-item")!;
      container.innerHTML = `<form class="booking-form" data-rename-form><label>Título de la conversación<input name="title" maxlength="120" required/></label><button class="button primary">Guardar título</button></form>`;
      container
        .querySelector("form")!
        .addEventListener("submit", async (ev) => {
          ev.preventDefault();
          try {
            await api("rename", {
              id,
              title: new FormData(ev.target as HTMLFormElement).get("title"),
            });
            await loadHistory();
          } catch (error) {
            $("#assistant-error").textContent = (error as Error).message;
          }
        });
      container.querySelector("input")?.focus();
    }
    if (b.dataset.deleteConversation) {
      deleteID = b.dataset.deleteConversation;
      ($("#history-dialog") as HTMLDialogElement).close();
      showDialog("#confirm-delete");
    }
  } catch (error) {
    $("#assistant-error").textContent = (error as Error).message;
  }
});
$("#delete-conversation").addEventListener("click", async () => {
  try {
    await api("delete", { id: deleteID });
    if (conversation?.id === deleteID) {
      conversation = null;
      messages = [];
      renderMessages();
      sessionStorage.removeItem(conversationKey);
    }
    ($("#confirm-delete") as HTMLDialogElement).close();
    live("Conversación eliminada.");
  } catch (error) {
    $("#assistant-error").textContent = (error as Error).message;
  }
});
$("#new-conversation").addEventListener("click", async () => {
  if (busy) return;
  clearTimeout(draftTimer);
  conversation = null;
  messages = [];
  sessionStorage.removeItem(conversationKey);
  $<HTMLTextAreaElement>("#composer-input").value = "";
  renderMessages();
  $("#composer-input").focus();
});
const input = $<HTMLTextAreaElement>("#composer-input");
input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 180) + "px";
  clearTimeout(draftTimer);
  if (authenticated && initialized)
    draftTimer = setTimeout(async () => {
      try {
        if (!conversation && input.value.trim()) await ensureConversation();
        if (conversation)
          await api("draft", { id: conversation.id, text: input.value });
      } catch (error) {
        $("#assistant-error").textContent =
          "No pudimos guardar el borrador. " + (error as Error).message;
      }
    }, 700);
});
input.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    $("#composer-form").dispatchEvent(
      new Event("submit", { cancelable: true }),
    );
  }
});
$("#stop-message").addEventListener("click", () => {
  abort?.abort();
});
$("#composer-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!initialized || busy || !input.value.trim()) return;
  if (!configured) {
    $("#assistant-error").textContent =
      "El asistente requiere una sesión activa y un proveedor configurado.";
    return;
  }
  const text = input.value;
  clearTimeout(draftTimer);
  busy = true;
  $("#assistant-error").textContent = "";
  $("#send-message").hidden = true;
  $("#stop-message").hidden = false;
  $("#composer-state").textContent = "Consultando datos…";
  try {
    await ensureConversation();
    messages.push({
      id: crypto.randomUUID(),
      role: "user",
      content: text,
      components: [],
    });
    const assistant = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
      components: [] as any[],
      status: "complete",
    };
    messages.push(assistant);
    renderMessages();
    input.value = "";
    input.style.height = "auto";
    abort = new AbortController();
    const r = await fetch("/api/workspace/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: conversation.id, text, context }),
      signal: abort.signal,
    });
    if (!r.ok) {
      const error = await r.json();
      throw new Error(error.error);
    }
    const reader = r.body!.getReader(),
      decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let nl;
      while ((nl = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, nl);
        buffer = buffer.slice(nl + 1);
        if (!line.trim()) continue;
        const event = JSON.parse(line);
        if (event.type === "text") {
          assistant.content += event.delta;
          const node = $(`[data-message="${assistant.id}"] .message-text`);
          node.textContent = assistant.content;
        }
        if (event.type === "component" && validComponent(event.component)) {
          assistant.components.push(event.component);
          $(
            `[data-message="${assistant.id}"] .message-components`,
          ).insertAdjacentHTML("beforeend", renderComponent(event.component));
        }
        if (event.type === "error") {
          $("#assistant-error").textContent = event.error;
          assistant.status = "error";
        }
        if (event.type === "done") assistant.status = event.status;
      }
    }
    if (!$("#assistant-error").textContent) live("La respuesta está lista.");
    context = null;
    $("#context-chip").hidden = true;
  } catch (error) {
    input.value = text;
    input.dispatchEvent(new Event("input"));
    $("#assistant-error").textContent =
      (error as Error).name === "AbortError"
        ? "La respuesta se detuvo. El mensaje está disponible para reintentar."
        : (error as Error).message;
    messages.at(-1) && (messages.at(-1).status = "error");
  } finally {
    busy = false;
    abort = null;
    $("#send-message").hidden = false;
    $("#stop-message").hidden = true;
    $("#composer-state").textContent = "Reservas y facturación";
  }
});
window.addEventListener("offline", () => {
  $("#sync-status").textContent =
    "Estás sin conexión. La información puede estar desactualizada.";
  $("#composer-state").textContent = "Sin conexión";
});
window.addEventListener("online", () => void refresh());
async function init() {
  $("#business-date").textContent = new Intl.DateTimeFormat("es-CL", {
    timeZone: summary.timezone,
    hour12: false,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  if (authenticated) {
    try {
      const p = await api("preferences");
      if (p.value) {
        const requestedTab = activeTab;
        prefs = p.value;
        if (userNavigated) prefs.tab = requestedTab;
        revision = p.revision;
        if (!userNavigated && location.pathname === "/app" && !history.state)
          setTab(prefs.tab, false);
      }
    } catch {
      $("#sync-status").textContent =
        "No pudimos recuperar tus preferencias. No se sobrescribirán sin guardar.";
    }
    try {
      const r = await fetch("/api/workspace/assistant");
      const data = await r.json();
      configured = !!data.configured;
    } catch {}
    const previous = sessionStorage.getItem(conversationKey);
    if (previous)
      try {
        await openConversation(previous, false);
      } catch {
        sessionStorage.removeItem(conversationKey);
      }
  }
  $("#ai-configuration").hidden = configured;
  await refresh();
  if (activeArea === "agenda") await agenda.refresh();
  renderMessages();
  initialized = true;
  input.disabled = false;
  $<HTMLButtonElement>("#send-message").disabled = false;
}
void init();
let refreshTick = 0;
setInterval(() => {
  if (
    initialized &&
    authenticated &&
    navigator.onLine &&
    document.visibilityState === "visible" &&
    !editing &&
    !busy
  )
    if (activeArea === "agenda") void agenda.refresh();
    else
      void refresh(
        ++refreshTick % 2 ? ["reservations"] : ["reservations", "billing"],
      );
}, 60000);
// VisualViewport reports the iOS keyboard separately from the layout viewport.
if (window.visualViewport) {
  const syncKeyboard = () =>
    document.documentElement.style.setProperty(
      "--ws-keyboard-inset",
      Math.max(
        0,
        window.innerHeight -
          window.visualViewport!.height -
          window.visualViewport!.offsetTop,
      ) + "px",
    );
  window.visualViewport.addEventListener("resize", syncKeyboard);
  window.visualViewport.addEventListener("scroll", syncKeyboard);
  syncKeyboard();
}
