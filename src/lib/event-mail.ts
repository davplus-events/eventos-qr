import type { Attendee } from "./operations";
export type MailAudience = "registered" | "attended" | "absent" | "completed";
export type EventMail = {
  id: string;
  name: string;
  date: string;
  place: string;
  room?: string;
};
export type MailDraft = {
  phase: "pre" | "post";
  audience: MailAudience;
  subject: string;
  body: string;
  plannedAt: string;
};
export type MailBatch = MailDraft & {
  id: string;
  createdAt: string;
  recipients: { id: string; name: string; email: string }[];
};
export const audienceLabels: Record<MailAudience, string> = {
  registered: "Inscripciones vigentes",
  attended: "Personas que han asistido",
  absent: "Personas que no asistieron",
  completed: "Personas con los cuatro fichajes",
};
export function mailRecipients(
  people: Attendee[],
  audience: MailAudience,
  closed: boolean,
) {
  if (audience === "absent" && !closed) return [];
  const seen = new Set<string>();
  return people.filter((p) => {
    if (p.status === "cancelled") return false;
    if (audience === "attended" && !p.firstEntry) return false;
    if (audience === "absent" && p.firstEntry) return false;
    if (
      audience === "completed" &&
      !(p.firstEntry && p.breakExit && p.breakReturn && p.lastExit)
    )
      return false;
    const email = p.email.trim().toLowerCase();
    if (!email || seen.has(email)) return false;
    seen.add(email);
    return true;
  });
}
export function defaultMail(
  phase: "pre" | "post",
  event: EventMail,
): MailDraft {
  return {
    phase,
    audience: phase === "pre" ? "registered" : "attended",
    subject:
      phase === "pre"
        ? "Todo listo para {{evento}}"
        : "Gracias por participar en {{evento}}",
    body:
      phase === "pre"
        ? "Hola, {{nombre}}:\n\nTe esperamos en {{evento}} el {{fecha}}.\nLugar: {{lugar}}.\n\nConsulta el programa y prepara tu acreditación antes de venir. Recuerda que registraremos tu entrada, salida al descanso, vuelta del descanso y salida final.\n\n¡Nos vemos pronto!\nEl equipo DAV+"
        : "Hola, {{nombre}}:\n\nGracias por participar en {{evento}}. Esperamos que el encuentro te haya aportado nuevas ideas y conexiones.\n\nCuando se publiquen materiales o recuerdos autorizados, podrás consultarlos en el espacio del evento.\n\nGracias por compartir la experiencia.\nEl equipo DAV+",
    plannedAt: "",
  };
}
export function renderMail(
  template: string,
  event: EventMail,
  person?: Pick<Attendee, "name">,
) {
  const values: Record<string, string> = {
    nombre: person?.name || "Participante de ejemplo",
    evento: event.name,
    fecha: new Date(event.date + "T12:00:00").toLocaleDateString("es", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
    lugar: event.place + (event.room ? " · " + event.room : ""),
  };
  return template.replace(
    /{{\s*(\w+)\s*}}/g,
    (original, key: string) => values[key] ?? original,
  );
}
export function mailDraftError(
  draft: MailDraft,
  closed: boolean,
  now = new Date(),
): string | null {
  if (draft.phase === "pre" && draft.audience !== "registered")
    return "Los correos previos se preparan para las inscripciones vigentes. Usa el mensaje posterior para segmentar por asistencia.";
  if (!draft.subject.trim() || !draft.body.trim())
    return "Escribe el asunto y el mensaje.";
  if (draft.subject.length > 200 || draft.body.length > 10000)
    return "El asunto o el mensaje supera el límite permitido.";
  if (/[\r\n]/.test(draft.subject))
    return "El asunto debe ocupar una sola línea.";
  const content = draft.subject + "\n" + draft.body;
  const remaining = content.replace(/{{([\s\S]*?)}}/g, "");
  if (remaining.includes("{{") || remaining.includes("}}"))
    return "Revisa las llaves de las variables del mensaje.";
  const unknown = [...content.matchAll(/{{([\s\S]*?)}}/g)]
    .map((m) => m[1].trim())
    .filter((k) => !["nombre", "evento", "fecha", "lugar"].includes(k));
  if (unknown.length)
    return (
      "Hay variables no admitidas: " + [...new Set(unknown)].join(", ") + "."
    );
  if (draft.audience === "absent" && !closed)
    return "Cierra la revisión de asistencia para seleccionar a quienes no asistieron.";
  if (
    draft.plannedAt &&
    (!Number.isFinite(new Date(draft.plannedAt).getTime()) ||
      new Date(draft.plannedAt) <= now)
  )
    return "Elige una fecha prevista posterior al momento actual.";
  return null;
}
