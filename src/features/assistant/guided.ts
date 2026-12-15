// Local, deterministic routing. Only reads are callable here. Mutations start in the UI.
type Read = (name: string, input: Record<string, unknown>) => Promise<any>;
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
export async function guide(
  text: string,
  today: string,
  allowed: string[],
  read: Read,
  previous = "",
) {
  const reply = (content: string, ...components: any[]) => ({
    content,
    components,
  });
  const q = normalize(text).replace(/^¿/, "");
  const prior = normalize(previous);
  const date = q.match(/\b\d{4}-\d\d-\d\d\b/)?.[0];
  const base = new Date(today + "T12:00:00Z");
  const weekday = [
    "domingo",
    "lunes",
    "martes",
    "miercoles",
    "jueves",
    "viernes",
    "sabado",
  ].findIndex((w) => q.includes(w));
  const offset = q.includes("pasado manana")
    ? 2
    : q.includes("manana")
      ? 1
      : q.includes("ayer")
        ? -1
        : weekday >= 0
          ? (weekday - base.getUTCDay() + 7) % 7
          : 0;
  const day =
    date || new Date(+base + offset * 86400000).toISOString().slice(0, 10);
  if (
    !Number.isFinite(Date.parse(day)) ||
    new Date(day).toISOString().slice(0, 10) !== day ||
    /\d{1,2}\/\d|\bel \d{1,2} de\b/.test(q)
  )
    return reply(
      "Indica la fecha como año-mes-día, por ejemplo " + today + ".",
    );
  const follow =
    /^(?:y )?(?:para )?(?:hoy|manana|pasado manana|ayer|(?:el )?(?:lunes|martes|miercoles|jueves|viernes|sabado|domingo)|\d{4}-\d\d-\d\d)\??$/.test(
      q,
    );
  const intent = follow ? prior : q;
  const denied = reply("Tu cuenta no tiene acceso a esa consulta.");
  if (/factur|boleta|documento|sii|ingreso|cobrad/.test(intent)) {
    const docs = /rechaz|documento|sii/.test(intent);
    const tool = docs ? "getTaxDocuments" : "getBillingSummary";
    if (!allowed.includes(tool)) return denied;
    if (offset || date || /anterior|pasad/.test(q))
      return reply("Puedo consultar lo facturado hoy, esta semana o este mes.");
    return reply(
      docs
        ? "Estos son los documentos del registro tributario."
        : "Estos montos corresponden a documentos emitidos. Los pagos se registran por separado.",
      await read(
        tool,
        docs
          ? /rechaz/.test(intent)
            ? { state: "rejected" }
            : {}
          : {
              period: intent.includes("semana")
                ? "week"
                : intent.includes("mes")
                  ? "month"
                  : "today",
            },
      ),
    );
  }
  if (/resum|panorama/.test(intent) && allowed.includes("getTodaySummary"))
    return reply(
      "Este es el resumen de hoy.",
      await read("getTodaySummary", {}),
    );
  if (!allowed.includes("getAppointments")) return denied;
  const change =
    /cancel|elimin|borrar|reagend|reprogram|mover|modific|cambiar/.test(intent);
  const create =
    /\b(agendar|agenda una|nueva|crear?|agregar?|reservar|anadir|programar)\b/.test(
      intent,
    );
  if (
    !change &&
    (create || /disponib|libre|horario|cupo|hueco|servicio/.test(intent))
  ) {
    if (!allowed.includes("getServices")) return denied;
    const services = await read("getServices", {});
    if (!services.data.length)
      return reply("Aún no hay servicios activos para reservar.");
    if (!create && !/disponib|libre|horario|cupo|hueco/.test(intent))
      return reply("Estos son los servicios disponibles.", services);
    if (!allowed.includes("getAvailability")) return denied;
    const matches = services.data.filter(
      (s: any) =>
        normalize(s.name).split(" · ")[0] &&
        (" " + intent.replace(/[?.,!]/g, " ") + " ").includes(
          " " + normalize(s.name).split(" · ")[0] + " ",
        ),
    );
    if (matches.length === 1 || services.data.length === 1) {
      const service = matches[0] || services.data[0];
      return reply(
        "Revisa las horas disponibles para " + service.name + ".",
        await read("getAvailability", { day, serviceId: service.id }),
      );
    }
    return reply(
      "Elige el servicio para ver sus horarios. Puedes cambiar la fecha antes de reservar.",
      {
        type: "BookingForm",
        source: services.source,
        period: day,
        data: { services: services.data },
      },
    );
  }
  if (
    /proxim/.test(intent) &&
    !date &&
    !offset &&
    !change &&
    allowed.includes("getTodaySummary")
  ) {
    const summary = await read("getTodaySummary", {});
    const rows = summary.data.schedule?.upcoming;
    if (!Array.isArray(rows))
      return reply(
        "No pude consultar las próximas reservas. Revisa la agenda.",
      );
    return reply(
      rows.length
        ? "Estas son tus próximas atenciones."
        : "No hay próximas reservas.",
      {
        type: "AppointmentList",
        source: summary.source,
        period: "por atender",
        data: {
          rows,
          total: rows.length,
          timezone: summary.data.timezone || "America/Santiago",
          showDate: true,
        },
      },
    );
  }
  if (
    change ||
    /reserv|agenda|sesion|paciente|viene|cita|atencion|pendiente|confirm|tengo|hora|proxim/.test(
      intent,
    ) ||
    follow
  ) {
    const pending = /pendiente|sin confirmar/.test(intent);
    const tool = pending ? "getPendingAppointments" : "getAppointments";
    if (!allowed.includes(tool)) return denied;
    const week = /semana/.test(intent);
    if (change && !offset && !date && !/hoy/.test(q) && weekday < 0)
      return reply(
        "¿Para qué día está agendada la reserva? Puedes responder con el día de la semana o la fecha.",
      );
    const list = await read(tool, { day, ...(week ? { period: "week" } : {}) });
    const rows = list.data.rows.filter(
      (r: any) => !change || ["pending", "confirmed"].includes(r.status),
    );
    const named = rows.filter((r: any) =>
      normalize(r.customerName)
        .split(/\s+/)
        .some(
          (word: string) =>
            word.length > 2 &&
            word !== "prueba" &&
            (follow ? prior : q).split(/[^a-z]+/).includes(word),
        ),
    );
    const selected = (named.length ? named : rows).sort(
      (a: any, b: any) => Date.parse(a.startAt) - Date.parse(b.startAt),
    );
    const count = selected.length;
    return reply(
      !count
        ? "No encontré reservas para esa selección. Puedes consultar otra fecha."
        : change
          ? "Abre la reserva que quieres cambiar. Podrás reagendarla o cancelarla después de revisar los datos. La cancelación conserva el historial."
          : count === 1
            ? "Encontré una reserva."
            : "Encontré " + count + " reservas.",
      {
        ...list,
        period: week ? "de la semana de " + day : day,
        data: { ...list.data, rows: selected, total: count, showDate: week },
      },
    );
  }
  return reply(
    "Puedo ayudarte con tu agenda. Prueba con «¿Quién viene mañana?», «Crear una reserva» o «Reagendar una cita». Si quieres consultar un día específico, indica la fecha.",
  );
}
