import {profileCard} from '../settings/profile-card';
const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id)! as T;
const escape = (value: unknown) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
const slug = document.body.dataset.publicSlug!;
let config: any,
  selected: string | null = null,
  waiting = false,
  review = "",
  requestKey = crypto.randomUUID(),
  booking: any;
let token = new URLSearchParams(location.hash.slice(1)).get("gestion");
const date = (value: string) =>
  new Intl.DateTimeFormat("es-CL", {
    timeZone: config.timezone,
    dateStyle: "medium",
    timeStyle: "short",
    hour12: false,
  }).format(new Date(value));
const money = (value: number) =>
  new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: config.currency,
    maximumFractionDigits: 0,
  }).format(value);
async function api(body?: any) {
  const response = await fetch(
    "/api/reservas/publicas" +
      (body ? "" : "?slug=" + encodeURIComponent(slug)),
    {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify({ slug, ...body }) : undefined,
    },
  );
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.error || "No pudimos completar la solicitud.");
  return result;
}
function error(error: unknown) {
  el("public-error").textContent =
    (error as Error).message || "No pudimos completar la solicitud.";
  el("public-error").scrollIntoView({ block: "center" });
}
function service() {
  return config.services.find(
    (item: any) =>
      String(item.id) === el<HTMLSelectElement>("public-service").value,
  );
}
function selection() {
  return {
    serviceId: Number(el<HTMLSelectElement>("public-service").value),
    day: el<HTMLInputElement>("public-day").value,
    ...(el<HTMLSelectElement>("public-professional").value
      ? {
          professionalId: Number(
            el<HTMLSelectElement>("public-professional").value,
          ),
        }
      : {}),
    ...(el<HTMLSelectElement>("public-location").value
      ? { locationId: Number(el<HTMLSelectElement>("public-location").value) }
      : {}),
  };
}
function resetReview() {
  review = "";
  el("public-review").hidden = true;
  el("public-confirm").textContent = waiting
    ? "Revisar solicitud"
    : "Revisar reserva";
}
let searchVersion = 0;
const calendar = el<HTMLInputElement>("public-day");
function quickDays() {
  const start = new Date(config.today + "T12:00:00Z");
  const format = new Intl.DateTimeFormat("es-CL", {
    weekday: "short",
    timeZone: "UTC",
  });
  el("quick-days").innerHTML = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(+start + i * 86400000);
    const iso = day.toISOString().slice(0, 10);
    const label = day.toLocaleDateString("es-CL", {
      timeZone: "UTC",
      dateStyle: "full",
    });
    return `<button type="button" data-day="${iso}" aria-label="${label}" aria-pressed="${iso === calendar.value}"><span>${i === 0 ? "Hoy" : format.format(day).replace(".", "")}</span><strong>${day.getUTCDate()}</strong></button>`;
  }).join("");
}
el("quick-days").addEventListener("click", (event) => {
  const day = (event.target as HTMLElement).closest<HTMLButtonElement>(
    "[data-day]",
  )?.dataset.day;
  if (!day || calendar.value === day) return;
  calendar.value = day;
  calendar.dispatchEvent(new Event("change"));
});
el("change-selection").onclick = () => {
  const target =
    el("public-slots").querySelector<HTMLElement>('[aria-pressed="true"]') ||
    calendar;
  target.focus();
  target.scrollIntoView({ block: "center" });
};
function resetSlots() {
  searchVersion++;
  const search = el("public-availability").querySelector<HTMLButtonElement>(
    "button[type=submit]",
  )!;
  search.disabled = false;
  search.textContent = "Buscar horarios";
  el("quick-days")
    .querySelectorAll<HTMLButtonElement>("button")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.day === calendar.value)),
    );
  el("public-error").textContent = "";
  selected = null;
  waiting = false;
  el("public-slots").innerHTML = "";
  el("public-customer").hidden = true;
  resetReview();
}
function chooseService() {
  resetSlots();
  const item = service();
  if (!item) return;
  for (const [key, name, items] of [
    ["public-professional", "Sin profesional asignado", config.professionals],
    ["public-location", "Sin sucursal", config.locations],
  ] as const) {
    const ids =
      key === "public-professional" ? item.professionalIds : item.locationIds;
    const select = el<HTMLSelectElement>(key);
    select.innerHTML =
      (ids.length ? "" : `<option value="">${name}</option>`) +
      items
        .filter((row: any) => ids.includes(row.id))
        .map(
          (row: any) =>
            `<option value="${row.id}">${escape(row.name)}</option>`,
        )
        .join("");
    select.required = ids.length > 0;
  }
  el("public-professional").closest("label")!.hidden =
    !item.professionalIds.length;
  el("public-location-label").hidden = !item.locationIds.length;
  el("public-service-detail").textContent =
    `${item.durationMinutes} min · ${money(item.price)}`;
}
function bookingContext() {
  return ["public-professional", "public-location"]
    .map(id => el<HTMLSelectElement>(id))
    .filter(field => field.value)
    .map(field => field.selectedOptions[0].text)
    .join(" · ");
}
function showCustomer() {
  el("public-customer").hidden = false;
  el("public-customer-title").textContent = waiting
    ? "Lista de espera"
    : "Datos de la reserva";
  el("public-selected").textContent = waiting
    ? "Esta solicitud no reserva ni garantiza un horario."
    : [service().name, date(selected!), bookingContext()].filter(Boolean).join(" · ");
  resetReview();
  el("public-slots")
    .querySelectorAll<HTMLButtonElement>("[data-public-slot]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.publicSlot === selected)),
    );
  el("public-customer-title").focus({ preventScroll: true });
  el("public-customer").scrollIntoView({
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
    block: "start",
  });
}
async function load() {
  el("public-error").textContent = "";
  el("public-loading").hidden = false;
  el("public-retry").hidden = true;
  try {
    config = await api();
    el("public-business-name").textContent = config.business.name;
    document.title = config.business.name + " · Reservar";
    el("public-description").textContent = config.business.description;
    el("public-address").textContent = config.business.address;
    el("public-business").hidden = false;
    if (!token && config.presentation) {
      const profile = el("public-practice");
      profile.innerHTML = profileCard(config.presentation);
      profile.hidden = false;
      const jump = document.createElement("button");
      jump.type = "button";
      jump.className = "button primary";
      jump.textContent = "Elegir una hora ↓";
      jump.onclick = () => {
        el("public-booking").scrollIntoView({block:"start"});
        el("public-service").focus({preventScroll:true});
      };
      if (config.services.length) el("public-business").append(jump);
      document.body.dataset.practice = config.presentation.palette;
    }
    el("public-privacy-text").textContent = config.business.privacyText;
    el("public-policy").textContent =
      `Puedes cancelar o cambiar la hora hasta ${config.business.cancellationHours} horas antes de la atención.`;
    el("public-wa-status").textContent = config.whatsapp
      ? "Los avisos se enviarán al teléfono indicado si das tu autorización."
      : "El negocio todavía no tiene habilitados los avisos por WhatsApp.";
    const consent = el<HTMLFormElement>("public-customer").elements.namedItem(
      "whatsappConsent",
    ) as HTMLInputElement;
    consent.disabled = !config.whatsapp;
    consent.closest("label")!.hidden = !config.whatsapp;
    el("public-wa-status").hidden = !config.whatsapp;
    if (token) {
      await loadManagement();
      return;
    }
    const withdraw = new URLSearchParams(location.hash.slice(1)).get("retirar");
    if (withdraw) {
      el("public-result").hidden = false;
      el("public-result").innerHTML =
        '<h2>Retirar solicitud de lista de espera</h2><button class="button primary" id="public-withdraw">Confirmar retiro</button>';
      el("public-withdraw").addEventListener("click", async () => {
        try {
          await api({ action: "unsubscribe", token: withdraw });
          el("public-result").innerHTML = "<h2>Solicitud retirada</h2>";
        } catch (e) {
          error(e);
        }
      });
      return;
    }
    el<HTMLSelectElement>("public-service").innerHTML = config.services
      .map(
        (item: any) =>
          `<option value="${item.id}">${escape(item.name)}</option>`,
      )
      .join("");
    el<HTMLInputElement>("public-day").value = config.today;
    el<HTMLInputElement>("public-day").min = config.today;
    quickDays();
    el("public-booking").hidden = false;
    if (!config.services.length) {
      el("public-booking").innerHTML =
        "<h2>No hay servicios disponibles para reservar en línea.</h2>";
      return;
    }
    chooseService();
  } catch (e) {
    error(e);
    el("public-retry").hidden = false;
  } finally {
    el("public-loading").hidden = true;
  }
}
el("public-service").addEventListener("change", chooseService);
el("public-professional").addEventListener("change", resetSlots);
el("public-location").addEventListener("change", resetSlots);
el("public-day").addEventListener("change", resetSlots);
el("public-retry").addEventListener("click", () => void load());
el("public-availability").addEventListener("submit", async (event) => {
  event.preventDefault();
  resetSlots();
  el("public-error").textContent = "";
  const button = el<HTMLFormElement>(
    "public-availability",
  ).querySelector<HTMLButtonElement>("[type=submit]")!;
  const version = searchVersion;
  button.disabled = true;
  button.textContent = "Buscando horarios…";
  try {
    const result = await api({ action: "availability", ...selection() });
    if (version !== searchVersion) return;
    el("public-slots").innerHTML = result.slots.length
      ? `<p>Horarios disponibles · Hora de ${escape(result.timezone.split("/").pop().replaceAll("_", " "))}</p><div class="public-slots">${result.slots.map((slot: any) => `<button type="button" class="button" aria-pressed="false" data-public-slot="${escape(slot.start)}">${escape(slot.time)}</button>`).join("")}</div>`
      : '<p>No hay horarios disponibles para esta selección.</p><button type="button" class="button" id="public-join-waitlist">Unirme a la lista de espera</button>';
    el("public-slots")
      .querySelectorAll<HTMLButtonElement>("[data-public-slot]")
      .forEach((b) =>
        b.addEventListener("click", () => {
          selected = b.dataset.publicSlot!;
          waiting = false;
          showCustomer();
        }),
      );
    document
      .getElementById("public-join-waitlist")
      ?.addEventListener("click", () => {
        waiting = true;
        showCustomer();
      });
    el("public-slots").scrollIntoView({ block: "nearest" });
  } catch (e) {
    if (version === searchVersion) error(e);
  } finally {
    if (version === searchVersion) {
      button.disabled = false;
      button.textContent = "Buscar horarios";
    }
  }
});
el("public-customer").addEventListener("input", resetReview);
el("public-customer").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!waiting && !selected) return;
  const form = event.target as HTMLFormElement;
  const data = new FormData(form);
  const input = {
    action: waiting ? "waitlist" : "create",
    ...selection(),
    startAt: selected,
    customerName: String(data.get("customerName")),
    customerEmail: String(data.get("customerEmail")),
    phone: String(data.get("phone") || ""),
    whatsappConsent: data.has("whatsappConsent"),
    privacyAccepted: data.has("privacyAccepted"),
    website: String(data.get("website") || ""),
  };
  const exact = JSON.stringify(input);
  if (review !== exact) {
    review = exact;
    requestKey = crypto.randomUUID();
    el("public-review").hidden = false;
    el("public-review").innerHTML =
      `<h3>${waiting ? "Revisar lista de espera" : "Revisar reserva"}</h3><p>${escape(input.customerName)} · ${escape(service().name)}</p><p>${escape(bookingContext())}</p><p>${waiting ? escape(input.day) : escape(date(selected!))}</p><p>${waiting ? "No se reservará un horario." : `Valor del servicio: ${escape(money(service().price))}`}</p>`;
    el("public-confirm").textContent = waiting
      ? "Confirmar lista de espera"
      : "Confirmar reserva";
    el("public-review").scrollIntoView({ block: "center" });
    return;
  }
  const button = el<HTMLButtonElement>("public-confirm");
  button.disabled = true;
  el("public-error").textContent = "";
  try {
    const result = await api({ ...input, requestKey });
    el("public-booking").hidden = true;
    el("public-result").hidden = false;
    if (result.waiting) {
      const href =
        location.origin +
        "/reservar/" +
        encodeURIComponent(slug) +
        "#retirar=" +
        encodeURIComponent(result.withdrawToken);
      el("public-result").innerHTML =
        `<h2>Solicitud registrada</h2><p>Estás en la lista de espera. Todavía no tienes una reserva.</p><a class="public-result-link" href="${escape(href)}">Guardar enlace para retirar mi solicitud</a>`;
    } else {
      el("public-result").innerHTML =
        `<h2>${result.booking.status === "confirmed" ? "Reserva confirmada" : "Reserva pendiente"}</h2><p>${escape(result.booking.serviceName)} · ${escape(date(result.booking.startAt))}</p><p>${result.whatsappQueued ? "El aviso por WhatsApp está programado." : "Guarda el enlace para consultar o modificar tu reserva."}</p><a class="public-result-link" id="public-manage-link" href="${escape(result.managePath)}">Gestionar mi reserva</a>`;
    }
    el("public-result").scrollIntoView({ behavior: "smooth" });
  } catch (e) {
    error(e);
  } finally {
    button.disabled = false;
  }
});
async function loadManagement() {
  const result = await api({ action: "details", token });
  booking = result.booking;
  el("public-management").hidden = false;
  el("public-booking").hidden = true;
  el("public-management-detail").innerHTML =
    `<dl class="public-management-grid"><div><dt>Cliente</dt><dd>${escape(booking.customerName)}</dd></div><div><dt>Servicio</dt><dd>${escape(booking.serviceName)}</dd></div><div><dt>Fecha y hora</dt><dd>${escape(date(booking.startAt))}</dd></div><div><dt>Estado</dt><dd>${escape(({ confirmed: "Confirmada", pending: "Pendiente", canceled: "Cancelada", completed: "Completada", no_show: "No asistió" } as Record<string, string>)[booking.status] || booking.status)}</dd></div></dl><p>Puedes cambiar o cancelar hasta ${config.business.cancellationHours} horas antes de la atención.</p>`;
  el("public-management-actions").hidden = !["pending", "confirmed"].includes(
    booking.status,
  );
}
el("public-cancel").addEventListener("click", async () => {
  if (
    !confirm(
      `¿Cancelar la reserva de ${booking.serviceName} del ${date(booking.startAt)}?`,
    )
  )
    return;
  const button = el<HTMLButtonElement>("public-cancel");
  button.disabled = true;
  try {
    await api({ action: "cancel", token, version: booking.version });
    await loadManagement();
  } catch (e) {
    error(e);
  } finally {
    button.disabled = false;
  }
});
el("public-reschedule-open").addEventListener("click", () => {
  el("public-reschedule").hidden = false;
  const input = el<HTMLFormElement>("public-reschedule").elements.namedItem(
    "day",
  ) as HTMLInputElement;
  input.value = config.today;
  input.min = config.today;
});
el("public-reschedule").addEventListener("change", () => {
  el("public-reschedule-slots").replaceChildren();
});
el("public-reschedule").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.target as HTMLFormElement;
  const day = new FormData(form).get("day");
  try {
    const result = await api({ action: "manage-availability", token, day });
    if (day !== new FormData(form).get("day")) return;
    el("public-reschedule-slots").innerHTML = result.slots.length
      ? `<div class="public-slots">${result.slots.map((slot: any) => `<button type="button" class="button" data-reschedule-slot="${escape(slot.start)}">${escape(slot.time)}</button>`).join("")}</div>`
      : "<p>No hay horarios disponibles.</p>";
    el("public-reschedule-slots")
      .querySelectorAll<HTMLButtonElement>("[data-reschedule-slot]")
      .forEach((button) =>
        button.addEventListener("click", async () => {
          const startAt = button.dataset.rescheduleSlot!;
          if (
            !confirm(
              `¿Cambiar la reserva del ${date(booking.startAt)} al ${date(startAt)}?`,
            )
          )
            return;
          button.disabled = true;
          try {
            await api({
              action: "reschedule",
              token,
              version: booking.version,
              startAt,
            });
            el("public-reschedule").hidden = true;
            await loadManagement();
          } catch (e) {
            error(e);
          } finally {
            button.disabled = false;
          }
        }),
      );
  } catch (e) {
    error(e);
  }
});
window.addEventListener("hashchange", () => {
  token = new URLSearchParams(location.hash.slice(1)).get("gestion");
  el("public-result").hidden = true;
  void load();
});
void load();
