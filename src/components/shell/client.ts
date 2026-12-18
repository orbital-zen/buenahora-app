import {installAvailabilityDates,styleAvailabilityChoices} from '@/features/appointments/date-picker';
import {installBookingWizard} from '@/features/appointments/booking-wizard';
import {changeAgendaDay,stepAgendaDate,ensureAgendaDay,dayAgendaRows,installDayAgendaGestures} from '@/features/today/day-agenda';
import {appointmentRows} from "@/features/appointments/components/rows";
import {installReorder} from "@/features/today/reorder";
import {composeSchedulePanel,switchScheduleTab,groupedReservationLayout,arrangeScheduleCards,installScheduleSizing,type ScheduleTab} from '@/features/today/schedule-panel';
import {changeAvailabilityDay,updateAvailabilitySlots} from '@/features/today/availability';
import { renderTodayWidget, todayWidgetSubtitle } from '@/features/today/widgets';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import {renderComponent as renderGenerativeComponent} from '@/features/assistant/renderers/components';
import {prepareReminderCommand} from "@/features/assistant/reminders/client";
import { createAgendaController } from "@/features/appointments/agenda";
import {
  validPreferences,
  widgetDefinitions,
  defaultLayout,
  packedColumns,
  businessDay,
  shiftDay,
  time,
  validComponent,
  type Preferences,
  type LayoutItem,
  type UIComponent,
} from "@/lib/api/contracts";
const $ = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!;
const $$ = (s: string) => Array.from(document.querySelectorAll<HTMLElement>(s));
import {escape} from "@/components/ui/html";
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let smoothScroll: Lenis | undefined;
function configureScroll() {
  smoothScroll?.destroy();
  smoothScroll = reducedMotion.matches ? undefined : new Lenis({
    autoRaf: true,
    allowNestedScroll: 'smooth',
    stopInertiaOnNavigate: true,
    prevent: (element) => editing || !!element.closest("dialog, [data-lenis-prevent]"),
  });
}
reducedMotion.addEventListener("change", configureScroll);
const authenticated = document.body.dataset.authenticated === "true";
let bookingWizard:ReturnType<typeof installBookingWizard>|undefined;
const visualExamples = import.meta.env.DEV && authenticated
  && ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)
  && new URLSearchParams(location.search).get("ejemplos") === "1";
const conversationKey =
  "native-conversation:" + document.body.dataset.sessionKey;
import {icon} from "@/components/ui/icon-markup";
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
let scheduleTab:ScheduleTab='today';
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
  draftTimer: ReturnType<typeof setTimeout>;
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
function withCurrentDefaultOrder(value: Preferences): Preferences {
  if (value.orderUpdated) return value;
  const layouts = structuredClone(value.layouts);
  for (const items of Object.values(layouts)) {
    if (items[0]?.id === "upcoming" && items[1]?.id === "appointments") {
      [items[0], items[1]] = [items[1], items[0]];
    }
  }
  return { ...value, layouts, orderUpdated: true };
}
function defaults() {
  return defaultLayout(summary.available, document.body.dataset.role);
}
function layout() {
  const all = editing ? draft! : prefs;
  const fichasVisible=authenticated&&summary.available.includes('fichas');
  const items = all.layouts[breakpoint as keyof typeof all.layouts].filter((w) => summary.available.includes(w.id)&&w.id!=='documents'&&(w.id!=='fichas'||fichasVisible));
  if(fichasVisible&&!items.some(w=>w.id==='fichas')){
    const index=items.findIndex(w=>w.id==='insight');
    items.splice(index<0?items.length:index,0,{id:'fichas',size:'medium'});
  }
  const billingVisible=summary.available.includes('billing');
  if (billingVisible && !items.some(w => w.id === "billing")) {
    const index = items.findIndex(w => w.id === "fichas" || w.id === "insight");
    items.splice(index < 0 ? items.length : index, 0, { id: "billing", size: "medium" });
  }
  return groupedReservationLayout(items);
}
function orderableLayout() {
  const items=layout();
  return items.some(item=>item.id==='appointments')&&items.some(item=>item.id==='upcoming')
    ? items.filter(item=>item.id!=='upcoming') : items;
}
async function savePreferences() {
  if (!authenticated) {
    localStorage.setItem("bh-demo-layout",JSON.stringify(prefs));
    revision++;
    return;
  }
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
function selectTab(tab: "today" | "assistant") {
  activeTab = tab;
  document.body.dataset.tab = tab;
  for (const t of ["today", "assistant"]) {
    const button = $("#tab-" + t);
    button.setAttribute("aria-selected", String(t === tab));
    button.tabIndex = t === tab ? 0 : -1;
  }
}
let workspaceMotion:Animation|undefined;
function setTab(tab: "today" | "assistant", navigate = true) {
  const previousTab=activeTab,previousArea=activeArea;
  workspaceMotion?.cancel();
  const management=document.querySelector<HTMLElement>("#pane-management");if(management)management.hidden=true;
  if (navigate) userNavigated = true;
  if (activeArea === "workspace") scrollPositions[activeTab] = window.scrollY;
  activeArea = "workspace";
  document.body.dataset.area = "workspace";
  $("#pane-agenda").hidden = true;
  $("#pane-public-settings").hidden = true;
  selectTab(tab);
  $("#pane-today").hidden = tab !== "today";
  $("#pane-assistant").hidden = tab !== "assistant";
  if(previousArea==='workspace'&&previousTab!==tab&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    workspaceMotion=$('#pane-'+tab).animate([
      {opacity:0,transform:`translateX(${tab==='assistant'?48:-48}px)`},
      {opacity:1,transform:'translateX(0)'},
    ],{duration:450,easing:'cubic-bezier(.22,1,.36,1)'});
  }
  if (tab === "assistant") syncComposer();
  document.title = (tab === "today" ? "Hoy" : "Asistente") + " · BuenaHora";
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
  const management=document.querySelector<HTMLElement>("#pane-management");if(management)management.hidden=true;
  if (activeArea === "workspace") scrollPositions[activeTab] = window.scrollY;
  activeArea = "agenda";
  document.body.dataset.area = "agenda";
  $("#pane-today").hidden = true;
  $("#pane-public-settings").hidden = true;
  $("#pane-assistant").hidden = true;
  $("#pane-agenda").hidden = false;
  selectTab("today");
  document.title = "Agenda · BuenaHora";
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
function openPublicSettings() {
  setTab("today", false);
  activeArea = "public-settings";
  document.body.dataset.area = activeArea;
  $("#pane-today").hidden = true;
  $("#pane-public-settings").hidden = false;
  document.title = "Reservas públicas y avisos · BuenaHora";
}
const managementPath=activeArea==='management'?location.pathname:null;
const managementTitle = document.title;
function restoreManagement() {
  activeArea = "management";
  document.body.dataset.area = activeArea;
  document.title = managementTitle;
  selectTab("today");
  for (const id of ["today", "assistant", "agenda", "public-settings"])
    $("#pane-" + id).hidden = true;
  $("#pane-management").hidden = false;
}
window.addEventListener("popstate", () =>
  managementPath===location.pathname?restoreManagement():location.pathname === "/app/agendamiento/reservas-publicas" ? openPublicSettings() : /^\/app\/agendamiento(?:\/agenda)?\/?$/.test(location.pathname)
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
    url.origin === location.origin && !url.searchParams.has("fecha") &&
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
$("#main-menu-trigger").addEventListener("click", () => {
  for (const link of document.querySelectorAll<HTMLAnchorElement>("#main-menu a[href]")) {
    if (link.pathname === location.pathname) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  showDialog("#main-menu");
});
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
  billing: "Facturación de hoy",
  documents: "Fichas",
  upcoming: "Próximas reservas",
  availability: "Horarios disponibles",
  insight: "Sugerencias",
};
const renderWidget = (id: string) => {
  return renderTodayWidget(id, summary, loading, authenticated,
    visualExamples && summary.sources.billing !== "ready");
};
const wideBento = window.matchMedia("(min-width: 880px)");
wideBento.addEventListener("change", () => { if (editing) arrangeScheduleCards($("#bento-grid")); else renderGrid(); });

function bookingNavigation(today: boolean) {
  const total = Number(today ? summary.schedule?.todayTotal : summary.schedule?.upcomingTotal);
  const size = 4;
  const suffix = today ? " de hoy" : "";
  if (!(total > size)) return icon(today ? "calendar" : "clock");
  const arrow = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  return `<div class="upcoming-nav" data-size="${size}" data-total="${total}">${today ? "" : `<span>1–${size} de ${total}</span>`}
    <button data-step="-1" aria-label="Reservas anteriores${suffix}" disabled>${arrow}</button>
    <button data-step="1" aria-label="Reservas siguientes${suffix}">${arrow}</button></div>`;
}
function updateRange(list: HTMLElement) {
  const nav = list.closest(".widget")?.querySelector<HTMLElement>(".upcoming-nav");
  if (!nav || !list.clientHeight) return;
  const total = Number(nav.dataset.total);
  const rowHeight = parseFloat(getComputedStyle(list).getPropertyValue("--row-height"));
  const size = Math.max(1, Math.floor(list.clientHeight / rowHeight));
  nav.dataset.size = String(size);
  const start = Math.max(0,Math.min(total - size, Math.round(list.scrollTop / rowHeight)));
  const range = nav.querySelector("span");
  if (range) range.textContent = `${start + 1}–${start + size} de ${total}`;
  nav.querySelector("button")!.disabled = start === 0;
  nav.querySelector<HTMLButtonElement>('[data-step="1"]')!.disabled = start + size >= total;
}
let lastListScroll = 0;
async function loadMoreBookings(button: HTMLButtonElement) {
  const schedule = summary.schedule;
  const list = button.closest<HTMLElement>("[data-booking-list]");
  const isToday = list?.dataset.bookingList === "today";
  const key = isToday ? "today" : "upcoming";
  const moreKey = isToday ? "hasMoreToday" : "hasMore";
  const bookings = schedule?.[key];
  const last = bookings?.at(-1);
  if (!authenticated || !last || button.disabled) return;
  button.disabled = true;
  button.textContent = "Cargando reservas…";
  try {
    const query = new URLSearchParams({
      action: isToday ? "today-bookings" : "upcoming",
      after: String(last.id),
      ...(isToday ? { day: summary.today } : {}),
    });
    const response = await fetch("/api/saas/reservations?" + query, {
      cache: "no-store", signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error();
    const page = await response.json();
    if (!button.isConnected || schedule !== summary.schedule) return;
    const ids = new Set(bookings.map((row:any) => Number(row.id)));
    const rows = page[key].filter((row:any) => !ids.has(Number(row.id)));
    button.insertAdjacentHTML("beforebegin", isToday ? dayAgendaRows(rows,summary.timezone) : appointmentRows(rows,summary.timezone,true,true));
    if (editing) {
      for (const row of list!.querySelectorAll<HTMLElement>("[data-booking]")) row.inert = true;
    }
    bookings.push(...rows);
    schedule[moreKey] = page.hasMore && rows.length > 0;
    if (!schedule[moreKey]) button.remove();
    else button.textContent = "Ver más reservas";
  } catch {
    button.textContent = "No se pudieron cargar más reservas. Reintentar";
  } finally {
    button.disabled = false;
  }
}
$("#bento-grid").addEventListener("scroll", (event) => {
  const list = event.target as HTMLElement;
  if (!list.matches("[data-booking-list]")) return;
  lastListScroll = Date.now();
  updateRange(list);
  if (list.scrollHeight - list.clientHeight - list.scrollTop > 120) return;
  const more = list.querySelector<HTMLButtonElement>("[data-more-bookings]");
  if (more) void loadMoreBookings(more);
}, true);
const pendingPageStarts = new WeakMap<HTMLElement, number[]>();
const pendingFitDimensions = new WeakMap<HTMLElement, string>();

function showWidgetPage(navigation: HTMLElement, page: number, animate = false) {
  const total = Number(navigation.dataset.total);
  const pages = pendingPageStarts.get(navigation);
  const start = pages?.[page];
  if (start === undefined) return;
  const end = pages?.[page+1] ?? total;
  const direction = Math.sign(page - Number(navigation.dataset.page));
  const list = navigation.closest<HTMLElement>("[data-paged-widget]")!.querySelector<HTMLElement>(".attention-people")!;
  const shouldAnimate = animate && direction !== 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const previousHeight = shouldAnimate ? list.getBoundingClientRect().height : 0;
  list.getAnimations().forEach(animation => animation.cancel());
  Array.from(list.children).forEach((entry, index) => {
    (entry as HTMLElement).hidden = index < start || index >= end;
  });
  const nextHeight = shouldAnimate ? list.getBoundingClientRect().height : 0;
  if (shouldAnimate) {
    const resize = Math.abs(previousHeight - nextHeight) > 1;
    list.animate(
      [
        {opacity:0, transform:`translateX(${direction * 8}px)`, ...(resize ? {height:`${previousHeight}px`, overflow:"clip"} : {})},
        {opacity:1, transform:"translateX(0)", ...(resize ? {height:`${nextHeight}px`, overflow:"clip"} : {})},
      ],
      { duration: 280, easing: "cubic-bezier(.22,1,.36,1)" },
    );
  }
  navigation.dataset.page = String(page);
  navigation.dataset.pageStart = String(start);
  navigation.querySelector(".pending-page-count")!.textContent = `${end} de ${navigation.dataset.peopleCount} personas`;
  navigation.querySelector('[data-pager-step="-1"]')!.setAttribute("aria-disabled", String(start === 0));
  navigation.querySelector('[data-pager-step="1"]')!.setAttribute("aria-disabled", String(end === total));
}

function fitPendingPage(widget: HTMLElement, previousOffset?: number) {
  const list=widget.querySelector<HTMLElement>(".attention-people");
  const navigation=widget.querySelector<HTMLElement>(".widget-pager");
  const card=widget.closest<HTMLElement>('[data-widget="attention"]');
  if (!list || !navigation || !card || !list.clientWidth) return;
  const gap=parseFloat(getComputedStyle(list).rowGap)||0;
  const cardTop=card.getBoundingClientRect().top+window.scrollY;
  const gridTop=$('#bento-grid').getBoundingClientRect().top+window.scrollY;
  const top=Math.min(cardTop,gridTop)+(list.getBoundingClientRect().top-card.getBoundingClientRect().top);
  const cardPadding=parseFloat(getComputedStyle(card).paddingBottom)||0;
  const available=window.innerHeight-top-cardPadding;
  const desktop=matchMedia("(width > 1100px)").matches;
  const twoColumns=matchMedia("(width < 880px)").matches && list.clientWidth>=480;
  const desktopLayout=desktop||twoColumns;
  const columns=twoColumns?2:1;
  const dimensions=`${list.clientWidth}:${Math.round(available)}:${desktopLayout}:${columns}`;
  if (pendingFitDimensions.get(widget)===dimensions && previousOffset===undefined) return;
  pendingFitDimensions.set(widget,dimensions);

  list.classList.toggle('pending-two-columns',twoColumns);
  list.classList.toggle('pending-desktop-layout',desktopLayout);
  const cards=Array.from(list.querySelectorAll<HTMLElement>('.appointment-card'));
  cards.forEach(card=>{
    card.hidden=false;
    card.classList.remove('pending-status-above');
  });
  if (desktop) {
    const needsTopRow=cards.map(card=>{
      const name=card.querySelector<HTMLElement>('.appointment-name')!;
      return name.scrollWidth>name.clientWidth;
    });
    cards.forEach((card,index)=>card.classList.toggle('pending-status-above',needsTopRow[index]));
  }
  const heights:number[]=[];
  for(let index=0;index<cards.length;index+=columns) {
    heights.push(Math.max(...cards.slice(index,index+columns).map(card=>card.offsetHeight)));
  }
  const footerHeight=parseFloat(getComputedStyle(widget).getPropertyValue('--pending-pager-height'))||40;
  const pages=[0];
  if (heights.reduce((height,rowHeight)=>height+rowHeight+gap,-gap)>available) {
    const budget=available-footerHeight-gap;
    let used=0;
    for (const [index,height] of heights.entries()) {
      if (used && used+gap+height>budget) {
        pages.push(index*columns);
        used=0;
      }
      used+=used?gap+height:height;
    }
  }
  const offset=previousOffset??Number(navigation.dataset.pageStart??0);
  pendingPageStarts.set(navigation,pages);
  showWidgetPage(navigation,pages.findLastIndex(start=>start<=offset));
  navigation.hidden=pages.length===1;
}

function fitPendingPages() {
  for (const widget of $$('[data-paged-widget="pending"]')) fitPendingPage(widget);
}
let pendingSizeFrame=0;
function schedulePendingSizing() {
  cancelAnimationFrame(pendingSizeFrame);
  pendingSizeFrame=requestAnimationFrame(fitPendingPages);
}
window.addEventListener("resize",schedulePendingSizing);
void document.fonts.ready.then(()=>{
  for (const widget of $$('[data-paged-widget="pending"]')) pendingFitDimensions.delete(widget);
  schedulePendingSizing();
});
new ResizeObserver(schedulePendingSizing).observe($('#bento-grid'));
installScheduleSizing($("#bento-grid"), updateRange);
installDayAgendaGestures($("#bento-grid"), () => ({summary,authenticated,render:renderGrid}));
$("#bento-grid").addEventListener("click", async (event) => {
  const tab=(event.target as HTMLElement).closest<HTMLButtonElement>('button[data-schedule-tab]');
  if(tab){scheduleTab=tab.dataset.scheduleTab as ScheduleTab;await switchScheduleTab($("#bento-grid"),scheduleTab);$(`button[data-schedule-tab="${scheduleTab}"]`)?.focus({preventScroll:true});return;}
  const availabilityDay=(event.target as HTMLElement).closest<HTMLButtonElement>('[data-availability-day]');
  if(availabilityDay){
    await changeAvailabilityDay(availabilityDay.dataset.availabilityDay!,summary,async input=>authenticated
      ?queryTool('getAvailability',input)
      :{data:(await import('@/features/today/demo')).demoAvailability(input.day)},phase=>updateAvailabilitySlots(phase==='ready'?renderWidget('availability'):undefined));
    const focus=availabilityDay.isConnected && !availabilityDay.disabled
      ? availabilityDay : $('#bento-grid .availability-day-nav button:not(:disabled)');
    focus?.focus({preventScroll:true});
    return;
  }
  const dayButton = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-agenda-day]");
  if(dayButton) { await changeAgendaDay(dayButton.dataset.agendaDay!,summary,authenticated,renderGrid); return; }
  const weekButton = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-agenda-step]");
  if(weekButton) { await stepAgendaDate(Number(weekButton.dataset.agendaStep),summary,authenticated,renderGrid); return; }

  const pageStep = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-pager-step]");
  if (pageStep) {
    if (pageStep.getAttribute("aria-disabled") === "true") return;
    const navigation = pageStep.closest<HTMLElement>(".widget-pager")!;
    showWidgetPage(navigation, Number(navigation.dataset.page) + Number(pageStep.dataset.pagerStep), true);
    return;
  }
  const step = (event.target as HTMLElement).closest<HTMLButtonElement>(".upcoming-nav button");
  if (step) {
    const list = step.closest(".widget")?.querySelector<HTMLElement>("[data-booking-list]");
    if (!list) return;
    const more = list.querySelector<HTMLButtonElement>("[data-more-bookings]");
    if (more && step.dataset.step === "1" && list.scrollHeight - list.scrollTop <= 3 * list.clientHeight)
      await loadMoreBookings(more);
    list.scrollBy({top: Number(step.dataset.step) * list.clientHeight,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
    return;
  }
  const more = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-more-bookings]");
  if (more) void loadMoreBookings(more);
});

function decorateWidgetForOrdering(markup: string) {
  if (!editing) return markup;
  const grip = '<span class="widget-drag-grip" aria-hidden="true">⠿</span>';
  return markup
    .replace("<article ", '<article tabindex="0" aria-describedby="order-instructions" ')
    .replace(/(<h2 class="widget-title"[^>]*>)/, "$1" + grip);
}

function renderGrid() {
  const visibleRows=new Map($$('#bento-grid .day-appointments').map(list=>[
    list.closest<HTMLElement>('[data-widget]')!.dataset.widget,
    list.style.getPropertyValue('--visible-bookings'),
  ]));
  $("#bento-grid").classList.remove('schedule-layout');
  $("#bento-grid").setAttribute("aria-busy", String(loading));
  $<HTMLButtonElement>("#refresh-data").disabled = loading;
  $("#bento-grid").classList.toggle("editing", editing);
  const items = layout();
  const [first, second, third] = items;
  const todayFirst = first?.id === "appointments";
  const today = todayFirst ? first : second;
  const upcoming = todayFirst ? second : first;
  const paired = wideBento.matches && today?.id === "appointments" && today.size === "compact"
    && upcoming?.id === "upcoming" && upcoming.size === "expanded";
  const stack = paired && third?.id === "attention" && Number(summary.schedule?.todayTotal) === 0;
  const summaryColumns = todayFirst ? [5, 7] : [7, 5];
  const columns = paired
    ? [...summaryColumns, ...(stack ? [5] : []), ...packedColumns(items.slice(stack ? 3 : 2), breakpoint)]
    : packedColumns(items, breakpoint);
  $("#bento-grid").classList.toggle("stack-summary", stack);
  const scrollPositions = new Map($$("[data-booking-list]").map(list => [
    list.dataset.bookingList, list.scrollTop,
  ]));
  const previousWidget=$('[data-paged-widget="pending"]');
  const previousPager=previousWidget?.querySelector<HTMLElement>(".widget-pager");
  const previousOffset=Number(previousPager?.dataset.pageStart??0);
  $("#bento-grid").innerHTML = items
    .map((w, i) => {
      if (w.id === "documents" || w.id === "fichas") {
        const fichas = $("#fichas-preview").innerHTML.replace(
          'class="widget fichas-preview"',
          `class="widget fichas-preview" data-widget="${w.id}" aria-label="Fichas" style="grid-column:span ${columns[i]}"`,
        );
        return decorateWidgetForOrdering(fichas);
      }
      const definition = widgetDefinitions.find((d) => d.id === w.id)!;
      const d = { ...definition, name: widgetLabels[w.id] || definition.name };
      const card = `<article class="widget ${w.id === "appointments" ? "hero-widget" : ""}" data-widget="${w.id}" data-size="${w.size}" style="grid-column:span ${columns[i]}" aria-label="${d.name}">`;
      const subtitle = todayWidgetSubtitle(w.id, summary);
      const resetDate = w.id === "upcoming" ? `<button type="button" class="agenda-reset" data-agenda-day="${shiftDay(summary.today,1)}" aria-label="Restablecer fecha" title="Volver a mañana">Restablecer</button>` : "";
      const heading = w.id === "insight" ? "" : `<div class="widget-top"><div><h2 class="widget-title">${d.name}</h2>${subtitle ? `<p class="widget-subtitle">${escape(subtitle)}</p>` : ""}</div>${resetDate}${w.id === "appointments" ? bookingNavigation(true) : w.id === "upcoming" ? "" : icon(w.id)}</div>`;
      return decorateWidgetForOrdering(card + heading + renderWidget(w.id) + "</article>");
    })
    .join("");
  const billingCard = $('#bento-grid [data-widget="billing"]');
  const billingTitle = billingCard?.querySelector('.widget-top > div');
  const documentCount = billingCard?.querySelector('.billing-document-pill');
  if (billingTitle && documentCount) {
    billingTitle.classList.add('billing-heading');
    billingTitle.append(documentCount);
  }
  const todayCard = $('#bento-grid [data-widget="appointments"]');
  const todayNavigation = todayCard?.querySelector<HTMLElement>(".upcoming-nav");
  const todayActions = todayCard?.querySelector<HTMLElement>(".widget-actions");
  if (todayNavigation && todayActions) todayActions.append(todayNavigation);
  const todayHeading=todayCard?.querySelector<HTMLElement>(".widget-top");
  const todayLink=todayActions?.querySelector<HTMLAnchorElement>("a");
  if(todayHeading && todayLink) {
    todayHeading.querySelector(":scope > svg")?.remove();
    todayHeading.append(todayLink);
  }
  const upcomingCard=$('#bento-grid [data-widget="upcoming"]');
  const weekNavigation=upcomingCard?.querySelector<HTMLElement>(".day-week-nav");
  const upcomingActions=upcomingCard?.querySelector<HTMLElement>(".widget-actions");
  if(weekNavigation && upcomingActions) upcomingActions.append(weekNavigation);
  composeSchedulePanel($("#bento-grid"),summary,scheduleTab);
  for(const list of $$('#bento-grid .day-appointments')){
    const rows=visibleRows.get(list.closest<HTMLElement>('[data-widget]')!.dataset.widget);
    if(rows)list.style.setProperty('--visible-bookings',rows);
  }
  arrangeScheduleCards($("#bento-grid"));
  if (editing) {
    const panel=$('#bento-grid > .schedule-panel');
    if(panel){
      panel.querySelectorAll('.widget-drag-grip').forEach(grip=>grip.remove());
      panel.querySelectorAll('[role="tabpanel"]').forEach(view=>{view.removeAttribute('tabindex');view.removeAttribute('aria-describedby');});
      panel.tabIndex=0;panel.setAttribute('aria-describedby','order-instructions');
      panel.querySelector('.schedule-panel-header')?.insertAdjacentHTML('afterbegin','<span class="widget-drag-grip" aria-hidden="true">⠿</span>');
    }
    for (const control of $$("#bento-grid :is(button, a, input, select, textarea):not([data-step], [data-pager-step], [data-more-bookings], [data-agenda-day], [data-agenda-step], [data-schedule-tab])")) {
      control.inert = true;
    }
  }
  const pendingWidget=$('[data-paged-widget="pending"]');
  if(pendingWidget)fitPendingPage(pendingWidget,
    pendingWidget.dataset.pageKey===previousWidget?.dataset.pageKey?previousOffset:0);
  for (const list of $$("[data-booking-list]")) {
    list.scrollTop = scrollPositions.get(list.dataset.bookingList) ?? 0;
    updateRange(list);
  }
  if(summary.schedule && $('#bento-grid [data-widget="upcoming"]')) ensureAgendaDay(summary,authenticated,renderGrid);

}
$("#bento-grid").addEventListener('keydown',async event=>{
  const tab=(event.target as HTMLElement).closest('button[data-schedule-tab]');
  if(!tab || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();
  scheduleTab=event.key==='Home'?'today':event.key==='End'?'upcoming':scheduleTab==='today'?'upcoming':'today';
  await switchScheduleTab($("#bento-grid"),scheduleTab);$(`button[data-schedule-tab="${scheduleTab}"]`)?.focus({preventScroll:true});
});
function updateLayout(items: LayoutItem[]) {
  const key = breakpoint as keyof Preferences["layouts"];
  const visible = new Set(items.map(item => item.id));
  const ordered = items.values();
  const saved = draft!.layouts[key];
  const all = [...saved, ...items.filter(item => !saved.some(entry => entry.id === item.id))];
  draft!.layouts[key] = all.map(item => visible.has(item.id) ? ordered.next().value! : item);
  renderGrid();
}
$("#customize").addEventListener("click", () => {
  editing = true;
  draft = structuredClone(prefs);
  breakpoint = screenBreakpoint();
  $("#order-actions").hidden = false;
  $("#customize").hidden = true;
  $("#sync-status").textContent = "";
  renderGrid();
  $<HTMLElement>("#bento-grid > [data-order-id]")?.focus();
});
$("#cancel-layout").addEventListener("click", () => {
  if ($<HTMLButtonElement>("#save-layout").disabled && editing) return;
  finishOrdering();
});
function finishOrdering() {
  editing = false;
  draft = null;
  breakpoint = screenBreakpoint();
  $("#order-actions").hidden = true;
  $("#customize").hidden = false;
  renderGrid();
  $("#customize").focus();
}
$("#save-layout").addEventListener("click", async () => {
  const button = $<HTMLButtonElement>("#save-layout");
  button.disabled = true;
  const previous = prefs;
  prefs = { ...structuredClone(draft!), orderUpdated: true };
  try {
    await savePreferences();
    finishOrdering();
    live("Distribución guardada.");
    $("#sync-status").textContent = "Distribución guardada.";
  } catch (error) {
    prefs = previous;
    $("#sync-status").textContent = (error as Error).message;
  } finally {
    button.disabled = false;
  }
});
function moveWidget(source: string, target: string, after: boolean) {
  if (!editing || $<HTMLButtonElement>("#save-layout").disabled) return;
  const items = orderableLayout();
  const from = items.findIndex(item => item.id === source);
  const to = items.findIndex(item => item.id === target);
  if (from < 0 || to < 0 || from === to) return;
  const position = to - Number(from < to) + Number(after);
  if (position === from) return;
  const [item] = items.splice(from, 1);
  items.splice(position, 0, item);
  const upcoming=layout().find(entry=>entry.id==='upcoming');
  updateLayout(items.flatMap(entry=>entry.id==='appointments'&&upcoming?[entry,upcoming]:[entry]));
  $(`#bento-grid > [data-order-id="${item.id}"]`).focus({preventScroll:true});
  live(`Tarjeta movida a la posición ${position + 1}.`);
}
installReorder($("#bento-grid"), moveWidget);
$("#bento-grid").addEventListener("keydown", (event) => {
  if (!editing || !event.altKey || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
  const source = (event.target as HTMLElement).dataset.orderId;
  const items = orderableLayout();
  const from = items.findIndex(item => item.id === source);
  const after = event.key === "ArrowDown";
  const target = items[from + (after ? 1 : -1)];
  if (from < 0 || !target) return;
  event.preventDefault();
  moveWidget(source!, target.id, after);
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
    const { demoSummary } = await import("@/features/today/demo");
    Object.assign(summary,demoSummary(summary.today));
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
  $("#data-freshness").textContent = summary.updatedAt
    ? "Última consulta a las " + time(summary.updatedAt, summary.timezone)
    : "No hay una consulta confirmada.";
  const failedSources=Object.entries(summary.sources).filter(([,state])=>state==='error').map(([source])=>source==='billing'?'Facturación':'Reservas');
  $("#sync-status").textContent = failedSources.length
    ? `No pudimos actualizar ${failedSources.join(' y ')}. La información previa puede estar desactualizada.`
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
const renderComponent=(c:UIComponent)=>renderGenerativeComponent(c,summary);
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
let openingAvailability=false;
async function availabilityForm(booking = false) {
  if(openingAvailability)return;
  bookingWizard=undefined;
  $('#detail-dialog').classList.remove('booking-flow-dialog');
  if (!authenticated) {
    showDetail({
      type: "ErrorCard",
      source: "Conexión",
      data: { message: "Inicia sesión para consultar la disponibilidad real." },
    });
    return;
  }
  openingAvailability=true;
  const detailDialog=$<HTMLDialogElement>('#detail-dialog');
  $('#detail-title').textContent=booking?'Nueva reserva':'Consultar disponibilidad';
  $("#detail-content").innerHTML =
    '<p role="status">Cargando servicios…</p>';
  try {
    const services = await queryTool("getServices");
    $("#detail-content").innerHTML =
      `<form id="availability-form" class="booking-form"><label>Servicio<select name="serviceId" required>${services.data.length?services.data.map((s: any) => `<option value="${Number(s.id)}">${escape(s.name)}</option>`).join(""):'<option value="">No hay servicios disponibles</option>'}</select></label><fieldset class="availability-date-picker"><legend>Fecha</legend><input type="hidden" name="day" value="${summary.today}"/><div class="availability-date-browser"><div class="day-strip availability-date-strip" role="group" aria-label="Elegir fecha"></div><div class="availability-date-navigation"><button type="button" class="icon-button" data-date-page="-1" aria-label="Fechas anteriores">‹</button><button type="button" class="icon-button" data-date-page="1" aria-label="Fechas siguientes">›</button></div></div></fieldset><div id="availability-result"></div><p class="muted">Para servicios con sucursal, extras o paquetes, utiliza la gestión avanzada.</p><a class="text-button" href="/app/agendamiento/gestion">Gestión avanzada</a></form>`;
    const availabilityForm=$<HTMLFormElement>('#availability-form');
    installAvailabilityDates(availabilityForm,summary.today);
    let availabilityRequest=0;
    const searchAvailability=async()=>{
      const form=availabilityForm;
      if(!form.isConnected||!form.checkValidity())return;
      const data = new FormData(form);
      const version=++availabilityRequest;
      const host=form.querySelector<HTMLElement>('#availability-result')!;
      host.setAttribute('aria-busy','true');
      host.innerHTML='<p role="status">Consultando horarios…</p>';
      try {
        const result = await queryTool("getAvailability", {
          serviceId: Number(data.get("serviceId")),
          day: data.get("day"),
          ...(data.get("professionalId")
            ? { professionalId: Number(data.get("professionalId")) }
            : {}),
        });
        if(!form.isConnected||version!==availabilityRequest)return;
        if(!booking){
          summary.availabilityView=undefined;
          summary.lastAvailability=result;
          renderGrid();
        }
        $("#availability-result").innerHTML = renderComponent(result);
        styleAvailabilityChoices($("#availability-result"),result.data?.timezone||summary.timezone);
      } catch (error) {
        if(form.isConnected&&version===availabilityRequest)$("#availability-result").textContent = (error as Error).message;
      } finally {
        if(version===availabilityRequest)host.setAttribute('aria-busy','false');
      }
    };
    availabilityForm.addEventListener('change',()=>void searchAvailability());
    availabilityForm.addEventListener('submit',event=>{event.preventDefault();void searchAvailability();});
    if(booking){
      bookingWizard=installBookingWizard({host:$('#detail-content'),dialog:$('#detail-dialog') as HTMLDialogElement,timezone:()=>summary.timezone,profession:()=>document.body.dataset.practitionerProfession||'',
        prepare:async input=>{await ensureConversation();return queryTool('prepareAppointment',input);},
        confirm:id=>api('confirm',{id}),dismiss:id=>api('dismiss',{id}),
        completed:()=>{live('Reserva creada.');return Promise.allSettled([refresh(['reservations']),agenda.refresh()]);},
      });
    }
    // Assemble the first complete state before presenting the modal. Loading and
    // date-strip measurement must not become separate visible opening frames.
    await searchAvailability();
    detailDialog.style.visibility='hidden';
    if(!detailDialog.open)showDialog('#detail-dialog');
    await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
    bookingWizard?.reveal();
    detailDialog.style.removeProperty('visibility');
    detailDialog.querySelector<HTMLElement>('select')?.focus({preventScroll:true});
  } catch (error) {
    $("#detail-content").textContent = (error as Error).message;
    if(!detailDialog.open)showDialog('#detail-dialog');
  } finally {
    openingAvailability=false;
    detailDialog.style.removeProperty('visibility');
  }
}
function renderMessages() {
  $("#assistant-empty").hidden = messages.length > 0;
  syncComposer();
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
      "Preparar una nueva reserva",
      "Reagendar o cancelar una reserva",
    );
  if (authenticated && summary.available.includes("documents"))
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
    if(!authenticated && (b.dataset.booking || b.dataset.slot || b.dataset.serviceChoice || b.dataset.tool || b.dataset.action==="booking-form" || b.dataset.action==="availability-form")){
      showDetail({type:"ErrorCard",source:"Demo",data:{message:"La demo es de solo lectura. Inicia sesión para gestionar reservas."}},"Datos de ejemplo");
      return;
    }
    if(b.dataset.serviceChoice){
      const result=await queryTool("getAvailability",{serviceId:Number(b.dataset.serviceChoice),day:b.dataset.day});
      showDetail(result,"Horarios disponibles");
      return;
    }
    if (b.dataset.context) contextToAssistant(b.dataset.context);
    if (b.dataset.suggestion && !busy) {
      $<HTMLTextAreaElement>("#composer-input").value = b.dataset.suggestion;
      $<HTMLTextAreaElement>("#composer-input").dispatchEvent(
        new Event("input"),
      );
      $("#composer-input").focus();
      if (!configured) $<HTMLFormElement>("#composer-form").requestSubmit();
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
      if(!bookingWizard?.connected)await availabilityForm(true);
      bookingWizard?.selectSlot(params);
      return;
    }
    if (b.hasAttribute("data-dismiss-confirm")) {
      const id = b
        .closest(".generative-card")
        ?.querySelector<HTMLElement>("[data-confirm]")?.dataset.confirm;
      if (id) {
        await api("dismiss", { id });
        for(const message of messages)
          for(const c of message.components||[]) if(c.type==="ConfirmationCard" && c.data.id===id)c.data.state="discarded";
      }
      b.closest(".generative-card")!.innerHTML =
        '<p class="muted">Confirmación descartada. No se realizó ningún cambio.</p>';
    }
    if (b.dataset.confirm) {
      (b as HTMLButtonElement).disabled = true;
      b.textContent = "Confirmando…";
      try {
        const result = await api("confirm", { id: b.dataset.confirm });
        for(const message of messages)
          message.components=message.components?.map((c:any)=>c.type==="ConfirmationCard" && c.data.id===b.dataset.confirm ? result : c);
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
function syncComposer() {
  $<HTMLButtonElement>("#send-message").disabled = !initialized || busy || !input.value.trim();
  input.style.height = "auto";
  input.style.height = Math.min(input.scrollHeight, 180) + "px";
}
input.addEventListener("input", () => {
  syncComposer();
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
  if (authenticated && await prepareReminderCommand(input.value,summary.timezone)) return;
  if (!authenticated) {
    const {demoReply}=await import("@/features/today/demo");
    const response=await demoReply(input.value,summary);
    messages.push({id:crypto.randomUUID(),role:"user",content:input.value},{id:crypto.randomUUID(),role:"assistant",...response});
    input.value="";
    renderMessages();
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
    if (!input.value) input.value = text;
    input.dispatchEvent(new Event("input"));
    $("#assistant-error").textContent =
      (error as Error).name === "AbortError"
        ? "La respuesta se detuvo. El mensaje está disponible para reintentar."
        : (error as Error).message;
    if (abort && messages.at(-1)?.role === "assistant") messages.at(-1).status = "error";
  } finally {
    busy = false;
    syncComposer();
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
  configureScroll();
  $("#business-date").textContent = new Intl.DateTimeFormat("es-CL", {
    timeZone: summary.timezone,
    hour12: false,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  if (!authenticated) {
    try {
      const saved=JSON.parse(localStorage.getItem("bh-demo-layout")||"null");
      if(validPreferences(saved)){prefs=withCurrentDefaultOrder(saved);revision=1;}
    } catch {}
  }
  if (authenticated) {
    try {
      const p = await api("preferences");
      if (p.value) {
        const requestedTab = activeTab;
        prefs = withCurrentDefaultOrder(p.value);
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
  await refresh();
  if (activeArea === "agenda") await agenda.refresh();
  renderMessages();
  initialized = true;
  input.disabled = false;
  syncComposer();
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
    (activeArea !== "workspace" || activeTab !== "today" || Date.now() - lastListScroll > 60000) &&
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
