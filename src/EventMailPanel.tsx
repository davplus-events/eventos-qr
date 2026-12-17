import { useState } from "react";
import { Mail, Eye, Save, Users, Clock3, Check, Download } from "lucide-react";
import {
  audienceLabels,
  mailRecipients,
  renderMail,
  mailDraftError,
  type EventMail,
  type MailAudience,
  type MailDraft,
  type MailBatch,
} from "./lib/event-mail";
import type { Attendee } from "./lib/operations";
import { downloadText } from "./lib/calendar";
export default function EventMailPanel({
  event,
  people,
  closed,
  draft,
  batches,
  onDraft,
  onBatch,
  onPhase,
}: {
  event: EventMail;
  people: Attendee[];
  closed: boolean;
  draft: MailDraft;
  batches: MailBatch[];
  onDraft: (d: MailDraft) => void;
  onBatch: (b: MailBatch) => void;
  onPhase: (phase: "pre" | "post") => void;
}) {
  const [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [previewId, setPreviewId] = useState("");
  const recipients = mailRecipients(people, draft.audience, closed),
    person = recipients.find((p) => p.id === previewId) || recipients[0];
  const update = (patch: Partial<MailDraft>) => {
    onDraft({ ...draft, ...patch });
    setNotice("");
    setError("");
  };
  const previewSubject = renderMail(draft.subject, event, person),
    previewBody = renderMail(draft.body, event, person);
  return (
    <div className="mail-panel">
      <div className="mail-demo-banner">
        <Mail size={21} />
        <div>
          <strong>Correos del evento · Preparación de ejemplo</strong>
          <p>
            Prepara comunicaciones antes y después del encuentro. Resend no está
            conectado: no se envía, programa ni comparte ningún correo.
          </p>
        </div>
      </div>
      <div
        className="mail-phase-tabs"
        role="group"
        aria-label="Momento de comunicación"
      >
        {[
          { value: "pre", label: "Antes del evento" },
          { value: "post", label: "Después del evento" },
        ].map(({ value, label }) => (
          <button
            key={value}
            aria-pressed={draft.phase === value}
            className={draft.phase === value ? "active" : ""}
            onClick={() => {
              onPhase(value as "pre" | "post");
              setError("");
              setNotice("");
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mail-layout">
        <form
          className="ops-section mail-editor"
          onSubmit={(e) => {
            e.preventDefault();
            const issue = mailDraftError(draft, closed);
            if (issue) {
              setError(issue);
              return;
            }
            if (!recipients.length) {
              setError("No hay destinatarios en este grupo.");
              return;
            }
            onBatch({
              ...draft,
              id: crypto.randomUUID(),
              createdAt: new Date().toISOString(),
              recipients: recipients.map((p) => ({
                id: p.id,
                name: p.name,
                email: p.email,
              })),
            });
            setError("");
            setNotice(
              `Lote de ejemplo preparado para ${recipients.length} personas. No se ha enviado ni programado ningún correo.`,
            );
          }}
        >
          <h2>
            Mensaje {draft.phase === "pre" ? "previo" : "posterior"} al evento
          </h2>
          <label>
            Destinatarios
            <select
              aria-label="Destinatarios del correo"
              value={draft.audience}
              onChange={(e) =>
                update({ audience: e.target.value as MailAudience })
              }
            >
              {Object.entries(audienceLabels)
                .filter(
                  ([value]) => draft.phase === "post" || value === "registered",
                )
                .map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                    {value === "absent" && !closed
                      ? " · Requiere cerrar revisión"
                      : ""}
                  </option>
                ))}
            </select>
          </label>
          <div className="mail-recipient-count">
            <Users size={17} />
            <span>
              <strong>{recipients.length}</strong> destinatarios de ejemplo ·
              anulaciones excluidas
            </span>
          </div>
          {draft.audience === "absent" && !closed && (
            <p className="ops-error">
              Las personas pendientes todavía no son ausentes. Cierra la
              revisión en Asistentes para utilizar este grupo.
            </p>
          )}
          <label>
            Asunto
            <input
              aria-label="Asunto del correo"
              value={draft.subject}
              onChange={(e) => update({ subject: e.target.value })}
              maxLength={200}
              required
            />
          </label>
          <label>
            Mensaje
            <textarea
              aria-label="Mensaje del correo"
              value={draft.body}
              onChange={(e) => update({ body: e.target.value })}
              rows={13}
              maxLength={10000}
              required
            />
          </label>
          <p className="ops-small">
            Variables disponibles: {"{{nombre}}"}, {"{{evento}}"}, {"{{fecha}}"}{" "}
            y {"{{lugar}}"}. El texto se previsualiza sin interpretar HTML.
          </p>
          <label>
            Fecha prevista opcional
            <input
              type="datetime-local"
              aria-label="Fecha prevista del correo"
              value={draft.plannedAt}
              onChange={(e) => update({ plannedAt: e.target.value })}
            />
          </label>
          <p className="ops-small">
            La fecha solo se anota en el borrador local. No crea una
            programación real. Se interpreta con la zona horaria de este
            dispositivo.
          </p>
          {error && (
            <p role="alert" className="ops-error">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="punch-notice">
              <Check size={18} />
              {notice}
            </p>
          )}
          <button
            className="primary"
            type="submit"
            disabled={
              !recipients.length || (draft.audience === "absent" && !closed)
            }
          >
            <Save size={17} />
            Preparar lote de ejemplo
          </button>
          <p className="ops-small">
            Cada evento conserva sus borradores previo y posterior por separado
            durante esta sesión. Los lotes preparados guardan una copia de la
            versión y los destinatarios elegidos.
          </p>
        </form>
        <section className="ops-section mail-preview">
          <div className="section-bar">
            <h2>Vista previa</h2>
            <Eye size={20} />
          </div>
          <label>
            Persona de ejemplo
            <select
              aria-label="Persona de vista previa"
              value={person?.id || ""}
              onChange={(e) => setPreviewId(e.target.value)}
            >
              {recipients.length ? (
                recipients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))
              ) : (
                <option value="">Sin destinatarios</option>
              )}
            </select>
          </label>
          <div className="mail-preview-envelope">
            <img src="/brand/dav-plus-logo.jpg" alt="DAV+" />
            <span>Ejemplo de comunicación · Sin envío</span>
            <strong>{previewSubject}</strong>
            <p>{previewBody}</p>
            <small>Organiza DAV+ · {event.name}</small>
          </div>
          <button
            className="secondary"
            onClick={() =>
              downloadText(
                `ASUNTO: ${previewSubject}\n\n${previewBody}\n\nDEMO: no enviado ni programado.\n`,
                "correo-ejemplo-" + draft.phase + "-" + event.id + ".txt",
              )
            }
          >
            <Download size={16} />
            Descargar texto de ejemplo
          </button>
          <p className="ops-small">
            En el envío real, cada persona recibirá un correo individual sin ver
            otras direcciones. El correo de confirmación con acreditación
            seguirá siendo independiente.
          </p>
        </section>
      </div>
      <section className="ops-section">
        <h2>Lotes de comunicación preparados</h2>
        <p>
          No hay envíos ni programaciones reales. Son instantáneas de prueba del
          mensaje y sus destinatarios.
        </p>
        {batches.length ? (
          <div className="mail-batches">
            {batches.map((batch) => (
              <article key={batch.id}>
                <Mail size={20} />
                <div>
                  <strong>{renderMail(batch.subject, event)}</strong>
                  <p>
                    {batch.phase === "pre" ? "Antes" : "Después"} del evento ·{" "}
                    {audienceLabels[batch.audience]} · {batch.recipients.length}{" "}
                    destinatarios
                  </p>
                  <span>
                    <Clock3 size={12} />
                    {batch.plannedAt
                      ? "Fecha prevista: " +
                        new Date(batch.plannedAt).toLocaleString("es")
                      : "Sin fecha prevista"}
                  </span>
                </div>
                <span className="status">Preparado · No enviado</span>
              </article>
            ))}
          </div>
        ) : (
          <p className="ops-small">
            Todavía no hay lotes preparados para este evento.
          </p>
        )}
      </section>
    </div>
  );
}
