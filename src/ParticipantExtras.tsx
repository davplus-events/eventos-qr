import { useState } from "react";
import { Bell, MessageCircle, Download, Check, FileText } from "lucide-react";
import { downloadText } from "./lib/calendar";
import type { ParticipantEvent } from "./ParticipantPortal";
export type LocalQuestion = {
  id: string;
  eventId: string;
  session: string;
  text: string;
};
export default function ParticipantExtras({
  event,
  tab,
  questions,
  onQuestion,
  subscribed,
  onReminderToggle,
}: {
  event: ParticipantEvent;
  tab: string;
  questions: LocalQuestion[];
  onQuestion: (q: LocalQuestion) => void;
  subscribed: boolean;
  onReminderToggle: () => void;
}) {
  const [error, setError] = useState("");
  return (
    <section className="p-white-section p-extras">
      {tab === "Avisos" && (
        <>
          <Bell size={26} />
          <h2>Lo importante, a mano</h2>
          <p>
            Los avisos reales de cambios de sala y horario aparecerán aquí. No
            se han publicado avisos de la organización para este evento.
          </p>
          <div className="p-local-alert">
            <strong>Ejemplo de recordatorio</strong>
            <p>
              Revisa el programa antes de desplazarte y localiza el punto de
              recepción.
            </p>
            <span>Contenido de demostración · No es un cambio real</span>
          </div>
          <button
            className="p-secondary"
            aria-pressed={subscribed}
            onClick={onReminderToggle}
          >
            {subscribed ? <Check size={17} /> : <Bell size={17} />}{" "}
            {subscribed ? "Preferencia local activada" : "Probar recordatorios"}
          </button>
          <p className="p-fine">
            Solo cambia una preferencia en esta vista. No programa avisos,
            correos ni notificaciones del dispositivo.
          </p>
        </>
      )}
      {tab === "Preguntas" && (
        <>
          <MessageCircle size={26} />
          <h2>Tu pregunta también cuenta</h2>
          <p>
            Prepara una pregunta para una sesión. En la versión real pasará por
            moderación antes de mostrarse o compartirse con el ponente.
          </p>
          {event.sessions.length ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget),
                  text = String(d.get("question")).trim();
                if (!text) {
                  setError("Escribe una pregunta antes de guardarla.");
                  return;
                }
                onQuestion({
                  id: crypto.randomUUID(),
                  eventId: event.id,
                  session: String(d.get("session")),
                  text,
                });
                e.currentTarget.reset();
                setError("");
              }}
            >
              <label htmlFor="question-session">Sesión</label>
              <select id="question-session" name="session">
                {event.sessions.map((s) => (
                  <option key={s.time + s.title}>
                    {s.time} · {s.title}
                  </option>
                ))}
              </select>
              <label htmlFor="question-text">Tu pregunta de ejemplo</label>
              <textarea
                id="question-text"
                name="question"
                rows={4}
                maxLength={500}
                required
                placeholder="¿Qué te gustaría preguntar?"
              />
              {error && (
                <p role="alert" className="p-error">
                  {error}
                </p>
              )}
              <button className="p-primary" type="submit">
                Guardar pregunta de ejemplo
              </button>
            </form>
          ) : (
            <p>Las preguntas se habilitarán cuando se publique el programa.</p>
          )}
          <p className="p-fine">
            No se envía al ponente ni se publica. No incluyas información
            personal.
          </p>
          <div className="p-question-list" aria-live="polite">
            {questions
              .filter((q) => q.eventId === event.id)
              .map((q) => (
                <article key={q.id}>
                  <span>Pendiente de moderación · Simulación</span>
                  <strong>{q.session}</strong>
                  <p>{q.text}</p>
                </article>
              ))}
          </div>
        </>
      )}
      {tab === "Materiales" && (
        <>
          <FileText size={26} />
          <h2>Prepara el encuentro</h2>
          <p>
            Los documentos y presentaciones que la organización autorice se
            reunirán en este espacio.
          </p>
          <article className="p-material">
            <div>
              <strong>Guía de preparación de ejemplo</strong>
              <p>
                Información básica y recomendaciones para usar la demostración.
              </p>
              <span>TXT · Documento local DAV+</span>
            </div>
            <button
              className="p-secondary"
              onClick={() =>
                downloadText(
                  `DAV+ · Guía de preparación (demostración)\n\n${event.name}\nFecha: ${event.date}\nLugar: ${event.place}${event.room ? " · " + event.room : ""}\n\n1. Revisa las sesiones que te interesan y guárdalas en Mi agenda.\n2. Prepara preguntas para los ponentes.\n3. Consulta los avisos antes de desplazarte.\n4. El QR de esta demostración NO es válido para acceder a eventos.\n5. Los nombres, horarios y ubicaciones son ejemplos sin confirmar.\n\nNo se han publicado presentaciones de ponentes reales.\n`,
                  "guia-ejemplo-" + event.id + ".txt",
                )
              }
            >
              <Download size={16} />
              Descargar guía
            </button>
          </article>
          <p className="p-fine">
            No hay presentaciones reales de ponentes publicadas. El acceso a
            materiales privados requerirá comprobar la inscripción en el
            servidor.
          </p>
        </>
      )}
    </section>
  );
}
