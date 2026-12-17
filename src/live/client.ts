import { supabase } from "../lib/supabase";
export const db = supabase;
const messages: Record<string, string> = {
  assignment_conflict: "La persona ya tiene un puesto durante ese horario.",
  invalid_values: "Revisa los valores y límites de la operación.",
  forbidden: "Tu cuenta no tiene permiso para esta operación.",
  verified_session_required: "Inicia sesión con un correo verificado.",
  authentication_required: "Inicia sesión para continuar.",
  registration_closed: "Las inscripciones de este evento están cerradas.",
  capacity_reached: "Se ha alcanzado el aforo disponible.",
  duplicate_registration: "Ya existe una inscripción para este correo.",
  registration_cancelled:
    "La inscripción está anulada. Contacta con la organización.",
  people_still_inside:
    "Todavía hay personas dentro. Registra sus salidas antes de cerrar.",
  band_unavailable: "La pulsera no está disponible para esta operación.",
  invalid_digital: "La acreditación digital no está activa.",
  invalid_invitation: "La invitación no existe, ha caducado o ya se utilizó.",
  no_recipients: "El grupo seleccionado no tiene destinatarios.",
  invalid_audience: "Revisa el grupo y el cierre de asistencia.",
  rate_limit: "Demasiadas operaciones seguidas. Espera un minuto.",
  idempotency_mismatch: "Esta referencia ya corresponde a otra lectura.",
  invalid_qr: "El código no pertenece a esta plataforma.",
  invalid_action: "La operación no es válida.",
  operation_failed:
    "No se pudo completar la operación. Revisa la conexión y vuelve a intentarlo.",
};
export async function api<T = unknown>(
  action: string,
  data: Record<string, unknown> = {},
): Promise<T> {
  if (!db) throw Error("Falta la configuración de Supabase.");
  const { data: result, error } = await db.functions.invoke("api", {
    body: { action, ...data },
  });
  if (error) {
    let code = "";
    try {
      code =
        (await (error as { context?: Response }).context?.json())?.error || "";
    } catch {
      /* no body */
    }
    throw Error(
      messages[code] ||
        "No se pudo completar la operación. Comprueba sesión, permisos y configuración.",
    );
  }
  if (result?.error) throw Error(messages[result.error] || result.error);
  return result?.data as T;
}
export type LiveEvent = {
  id: string;
  organization_id: string;
  slug: string;
  name: string;
  description: string;
  place: string;
  room: string;
  starts_at: string;
  ends_at: string;
  registration_deadline: string;
  capacity: number;
  occupancy_capacity: number;
  registration_count: number;
  inside_count: number;
  review_closed: boolean;
  status: "draft" | "published" | "closed";
  theme: { accent?: string };
  sessions: { time: string; format: string; title: string }[];
};
export type LiveRegistration = {
  id: string;
  event_id: string;
  ticket_type_id: string;
  user_id: string;
  name: string;
  email: string;
  status: "confirmed" | "cancelled";
  stage: number;
  first_entry: string | null;
  break_exit: string | null;
  break_return: string | null;
  final_exit: string | null;
};
export type Dashboard = {
  registrations: LiveRegistration[];
  total: number;
  statistics: {
    confirmed: number;
    attended: number;
    on_break: number;
    completed: number;
    pending: number;
  };
  bands: { id: string; registration_id: string | null; status: string }[];
  logs: { id: string; created_at: string; action: string; result: string }[];
  team: { user_id: string; email: string; role: string }[];
  mail: {
    id: string;
    subject: string;
    scheduled_at: string;
    deliveries: Record<string, number>;
  }[];
  outbox: Record<string, number>;
};
export const stageLabels = [
  "Pendiente de llegar",
  "Dentro · antes del descanso",
  "En descanso",
  "Dentro · tras el descanso",
  "Salida final registrada",
];
export const dateTime = (value: string | null) =>
  value
    ? new Date(value).toLocaleString("es", {
        dateStyle: "short",
        timeStyle: "short",
      })
    : "—";
