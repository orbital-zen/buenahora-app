import {escape} from "@/components/ui/html";
import {time,statusLabels} from "@/lib/api/contracts";
export function appointmentRows(rows: any[], timezone = "America/Santiago", showDate = false) {
  return rows
    .map(
      (b) =>
        `<button class="list-button" data-booking="${Number(b.id)}"><div class="appointment-row"><span class="appointment-time">${escape(time(b.startAt, timezone))}${showDate ? `<small class="appointment-date">${escape(new Date(b.startAt).toLocaleDateString("es-CL", {timeZone:timezone,day:"numeric",month:"short"}))}</small>` : ""}</span><div><p class="appointment-name">${escape(b.customerName)}</p><p class="appointment-meta">${escape(b.serviceName || "Servicio")} ${document.body.dataset.practiceMode !== "solo" && b.professionalName ? "· " + escape(b.professionalName) : ""}</p></div><span class="status-label ${b.status === "confirmed" ? "positive" : ""}">${escape(statusLabels[b.status] || b.status)}</span></div></button>`,
    )
    .join("");
}
