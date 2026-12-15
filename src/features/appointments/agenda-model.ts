import { shiftDay, periodStart, businessDay } from "../../lib/api/contracts.ts";
export type AgendaBooking = {
  id: number;
  customerName: string;
  serviceName?: string;
  professionalName?: string;
  professionalId?: number;
  startAt: string;
  endAt: string;
  status: string;
};
export function agendaWeek(day: string) {
  return Array.from({ length: 7 }, (_, i) =>
    shiftDay(periodStart(day, "week"), i),
  );
}
export function filterAgenda(
  rows: AgendaBooking[],
  status = "all",
  query = "",
) {
  const term = query.trim().toLocaleLowerCase("es-CL");
  return [...rows]
    .filter(
      (r) =>
        (status === "all" || r.status === status) &&
        (!term ||
          [r.customerName, r.serviceName, r.professionalName].some((v) =>
            v?.toLocaleLowerCase("es-CL").includes(term),
          )),
    )
    .sort(
      (a, b) => Date.parse(a.startAt) - Date.parse(b.startAt) || a.id - b.id,
    );
}
export function nextAppointment(rows: AgendaBooking[], now = Date.now()) {
  return filterAgenda(rows).find(
    (r) =>
      ["pending", "confirmed"].includes(r.status) && Date.parse(r.endAt) > now,
  );
}
export function appointmentDuration(row: AgendaBooking) {
  return Math.max(
    0,
    Math.round((Date.parse(row.endAt) - Date.parse(row.startAt)) / 60000),
  );
}

export function groupAgendaWeek(rows: AgendaBooking[], day: string, timezone: string) {
  return agendaWeek(day).map(day => ({
    day,
    rows: filterAgenda(rows).filter(row => businessDay(new Date(row.startAt), timezone) === day),
  }));
}
