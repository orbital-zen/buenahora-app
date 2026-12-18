import { escape } from "@/components/ui/html";
import { time, statusLabels } from "@/lib/api/contracts";

export function appointmentInitials(name:string) {
  return name.trim().split(/\s+/).slice(0,2).map(part=>Array.from(part)[0]).join('').toLocaleUpperCase('es-CL');
}

export function appointmentRows(
  rows: any[],
  timezone = "America/Santiago",
  showDate = false,
  card: boolean | "pending" = false,
) {
  return rows.map((booking) => {
    const pending = card === "pending";
    const name = (pending ? booking.customerName?.replace(/\s*·\s*prueba\s*$/i, "") : booking.customerName) || "Paciente";
    const hours = time(booking.startAt, timezone);
    const date = showDate
      ? new Date(booking.startAt).toLocaleDateString("es-CL", {
          timeZone: timezone, day: "numeric", month: "short",
        })
      : "";
    const professional = document.body.dataset.practiceMode !== "solo" && booking.professionalName;
    const service = [booking.serviceName || "Servicio", professional].filter(Boolean).join(" · ");
    const status = `<span class="status-label" data-status="${escape(booking.status)}">${escape(statusLabels[booking.status] || booking.status)}</span>`;
    const action = `class="list-button${card ? " appointment-card" : ""}" data-booking="${Number(booking.id)}"`;
    const title = `<p class="appointment-name" title="${escape(name)}">${escape(name)}</p>`;
    if (card) {
      const initials = appointmentInitials(name);
      const meta = pending ? hours : [date, hours, service].filter(Boolean).join(" · ");
      return `<button type="button" ${action}><div class="appointment-row">
        <span class="appointment-avatar" aria-hidden="true">${escape(initials)}</span>
        <div class="appointment-copy">${title}<p class="appointment-meta" title="${escape(meta)}">${escape(meta)}</p></div>
        ${status}
      </div></button>`;
    }
    return `<button type="button" ${action}><div class="appointment-row">
      <span class="appointment-time">${escape(hours)}${date ? `<small class="appointment-date">${escape(date)}</small>` : ""}</span>
      <div class="appointment-copy">${title}<p class="appointment-meta">${escape(service)}</p></div>
      ${status}
    </div></button>`;
  }).join("");
}
