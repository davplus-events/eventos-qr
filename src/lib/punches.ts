import { attendanceSummary, type Attendee } from "./operations";
export const punchSteps = [
  { action: "entry", field: "firstEntry", label: "Entrada", status: "inside" },
  {
    action: "break_exit",
    field: "breakExit",
    label: "Salida al descanso",
    status: "break",
  },
  {
    action: "break_return",
    field: "breakReturn",
    label: "Vuelta del descanso",
    status: "inside",
  },
  {
    action: "final_exit",
    field: "lastExit",
    label: "Salida final",
    status: "left",
  },
] as const;
export type PunchAction = (typeof punchSteps)[number]["action"];
export type PunchReceipt = {
  action: PunchAction;
  time: string;
  requestId: string;
};
export function nextPunch(person: Attendee) {
  if (person.status === "cancelled") return null;
  return punchSteps.find((step) => !person[step.field]) || null;
}
export function punchProgress(person: Attendee) {
  return punchSteps.filter((step) => !!person[step.field]).length;
}
export function recordEventPunch(
  people: Attendee[],
  personId: string,
  action: PunchAction,
  time: string,
  requestId: string,
  capacity: number,
  closed = false,
): { people: Attendee[]; error?: string; duplicate?: boolean } {
  const person = people.find((p) => p.id === personId);
  if (!person)
    return { people, error: "La persona no pertenece a este evento." };
  const prior = people
    .flatMap((p) =>
      (p.punchReceipts || []).map((receipt) => ({ person: p, receipt })),
    )
    .find((p) => p.receipt.requestId === requestId);
  if (prior)
    return prior.person.id === personId &&
      prior.receipt.action === action &&
      prior.receipt.time === time
      ? { people, duplicate: true }
      : {
          people,
          error: "La referencia de operación ya se utilizó con otros datos.",
        };
  if (!requestId)
    return { people, error: "Falta la referencia de la operación." };
  if (closed)
    return {
      people,
      error:
        "Reabre la revisión de asistencia antes de registrar fichajes de ejemplo.",
    };
  if (person.status === "cancelled")
    return { people, error: "La inscripción está anulada." };
  const step = nextPunch(person);
  if (!step)
    return { people, error: "La persona ya completó los cuatro fichajes." };
  if (step.action !== action)
    return { people, error: `El siguiente fichaje es: ${step.label}.` };
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
    return { people, error: "Introduce una hora válida." };
  const previous = punchSteps
    .slice(0, punchSteps.indexOf(step))
    .map((s) => person[s.field])
    .filter(Boolean)
    .at(-1);
  if (previous && time < previous)
    return {
      people,
      error:
        "La hora no puede ser anterior al fichaje previo. La demo utiliza turnos dentro del mismo día.",
    };
  if (
    (action === "entry" || action === "break_return") &&
    attendanceSummary(people).inside >= capacity
  )
    return {
      people,
      error:
        "El aforo simultáneo está completo; no puede registrarse esta entrada.",
    };
  const updated: Attendee = {
    ...person,
    [step.field]: time,
    status: step.status,
    punchReceipts: [
      ...(person.punchReceipts || []),
      { action, time, requestId },
    ],
  };
  return { people: people.map((p) => (p.id === personId ? updated : p)) };
}
