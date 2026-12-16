import { businessDay, shiftDay, time } from "@/lib/api/contracts";
import { guide } from "@/features/assistant/guided";

const timezone = "America/Santiago";
const source = "Datos de ejemplo";
const serviceName = "Sesión individual";
function sampleDay(day: string) {
  const expanded=day>businessDay(new Date(),timezone);
  const names = [
    "Camila Rojas",
    "Matías Soto",
    "Francisca Díaz",
    "Antonia Vega",
    "Javiera Torres", "Nicolás Pérez", "Daniela Muñoz", "Tomás Castro",
  ];
  const rows = names.slice(0,expanded?8:4).map((customerName, i) => {
    const startAt = day + "T" + (expanded?[12,13,14,15,17,18,19,20]:[13,15,18,20])[i] + ":00:00Z";
    return {
      id: Math.floor(Date.parse(day)/86400000)*100+i+1,
      customerName,
      startAt,
      serviceName,
      status:
        Date.parse(startAt) < Date.now()
          ? "completed"
          : i === 3
            ? "pending"
            : "confirmed",
    };
  });
  const slots = [11, 12, 14, 16, 17, 19, 21, 22]
    .map((h) => day + "T" + h + ":00:00Z")
    .filter((start) => Date.parse(start) > Date.now())
    .map((start) => ({ start, time: time(start, timezone) }));
  return {
    rows,
    availability: {
      day,
      slots,
      timezone,
      serviceName,
      serviceId: 1,
      durationMinutes: 60,
    },
  };
}
export function demoSummary(today: string) {
  const current = sampleDay(today),
    next = sampleDay(shiftDay(today, 1));
  const future=Array.from({length:28},(_,offset)=>sampleDay(shiftDay(today,offset+1)));
  const upcoming = [...current.rows, ...future.flatMap(day=>day.rows)].filter(
    (r) => r.status !== "completed",
  );
  return {
    sources: { reservations: "ready", billing: "ready" },
    documents: [],
    billingToday: { total: 60000, count: 2 },
    schedule: {
      today: current.rows,
      todayTotal: current.rows.length,
      upcoming,
      upcomingTotal: upcoming.length,
      daily: [
        {
          day: today,
          count: current.rows.length,
          pending: current.rows.filter((r) => r.status === "pending").length,
        },
        ...future.map(day=>({day:businessDay(new Date(day.rows[0].startAt),timezone),count:day.rows.length,pending:day.rows.filter(row=>row.status==='pending').length})),
      ],
      availabilityPreview:
        current.availability.slots.length >= 2
          ? current.availability
          : next.availability,
    },
  };
}
export function demoAvailability(day:string) {
  return sampleDay(day).availability;
}
export async function demoReply(text: string, summary: any) {
  const tools = [
    "getAppointments",
    "getPendingAppointments",
    "getServices",
    "getAvailability",
    "getTodaySummary",
    "getBillingSummary",
  ];
  const result = await guide(text, summary.today, tools, async (name, args) => {
    const period = String(args.day || summary.today);
    const { rows, availability } = sampleDay(period);
    if (name === "getServices")
      return {
        source,
        type: "DataTable",
        data: [{ id: 1, name: serviceName }],
      };
    if (name === "getAvailability")
      return { source, period, type: "AvailabilityPicker", data: availability };
    if (name === "getTodaySummary")
      return { source, type: "Summary", data: { schedule: summary.schedule } };
    if (name === "getBillingSummary")
      return {
        source,
        period:
          args.period === "week"
            ? "Esta semana"
            : args.period === "month"
              ? "Este mes"
              : summary.today,
        type: "MetricCard",
        data: {
          ...summary.billingToday,
          previous: 30000,
          rows: [],
          currency: "CLP",
        },
      };
    const selected =
      name === "getPendingAppointments"
        ? rows.filter((r) => r.status === "pending")
        : rows;
    return {
      source,
      period,
      type: "AppointmentList",
      data: { rows: selected, total: selected.length, timezone },
    };
  });
  return { ...result, content: "Demo de solo lectura. " + result.content };
}
