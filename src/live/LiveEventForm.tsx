import { useState } from "react";
import { api, type LiveEvent } from "./client";
const local = (value?: string) =>
  value
    ? new Date(
        new Date(value).getTime() - new Date(value).getTimezoneOffset() * 60000,
      )
        .toISOString()
        .slice(0, 16)
    : "";
export default function LiveEventForm({
  event,
  organizations,
  onSaved,
  onCancel,
}: {
  event?: LiveEvent;
  organizations: { id: string; name: string }[];
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  return (
    <form
      className="ops-create-form"
      onSubmit={async (e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        setBusy(true);
        setError("");
        try {
          const sessions = String(d.get("sessions"))
            .split("\n")
            .filter((line) => line.trim())
            .map((line) => {
              const [time, format, ...title] = line
                .split("|")
                .map((s) => s.trim());
              if (
                !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
                !format ||
                !title.join("|")
              )
                throw Error(
                  "Cada sesión debe tener hora, formato y título separados por |.",
                );
              return { time, format, title: title.join("|") };
            });
          await api("save-event", {
            event: {
              id: event?.id,
              organization_id:
                event?.organization_id || String(d.get("organization")),
              slug: String(d.get("slug")),
              name: String(d.get("name")),
              description: String(d.get("description")),
              place: String(d.get("place")),
              room: String(d.get("room")),
              starts_at: new Date(String(d.get("starts"))).toISOString(),
              ends_at: new Date(String(d.get("ends"))).toISOString(),
              registration_deadline: new Date(
                String(d.get("deadline")),
              ).toISOString(),
              capacity: Number(d.get("capacity")),
              occupancy_capacity: Number(d.get("occupancy")),
              status: String(d.get("status")),
              theme: { accent: String(d.get("accent")) },
              sessions,
            },
          });
          onSaved();
        } catch (issue) {
          setError((issue as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>{event ? "Editar evento" : "Crear evento"}</h2>
      {!event && (
        <label>
          Organización
          <select name="organization" required>
            {organizations.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label>
        Nombre
        <input
          name="name"
          defaultValue={event?.name}
          required
          maxLength={160}
        />
      </label>
      <label>
        Identificador público
        <input
          name="slug"
          defaultValue={event?.slug}
          required
          pattern="[a-z0-9][a-z0-9-]{2,79}"
          placeholder="foro-finanzas-2027"
        />
      </label>
      <label>
        Lugar
        <input
          name="place"
          defaultValue={event?.place}
          maxLength={200}
          required
        />
      </label>
      <label>
        Sala
        <input name="room" defaultValue={event?.room} maxLength={120} />
      </label>
      <label>
        Inicio
        <input
          name="starts"
          type="datetime-local"
          defaultValue={local(event?.starts_at)}
          required
        />
      </label>
      <label>
        Final
        <input
          name="ends"
          type="datetime-local"
          defaultValue={local(event?.ends_at)}
          required
        />
      </label>
      <label>
        Cierre de inscripciones
        <input
          name="deadline"
          type="datetime-local"
          defaultValue={local(event?.registration_deadline)}
          required
        />
      </label>
      <label>
        Aforo
        <input
          name="capacity"
          type="number"
          min="1"
          max="1000000"
          defaultValue={event?.capacity || 100}
          required
        />
      </label>
      <label>
        Aforo simultáneo
        <input
          name="occupancy"
          type="number"
          min="1"
          max="1000000"
          defaultValue={event?.occupancy_capacity || event?.capacity || 100}
          required
        />
      </label>
      <label>
        Estado
        <select name="status" defaultValue={event?.status || "draft"}>
          <option value="draft">Borrador</option>
          <option value="published">Publicado</option>
          <option value="closed">Cerrado</option>
        </select>
      </label>
      <label>
        Color principal
        <input
          name="accent"
          type="color"
          defaultValue={event?.theme.accent || "#0b44c4"}
        />
      </label>
      <label className="live-full">
        Descripción
        <textarea
          name="description"
          defaultValue={event?.description}
          rows={4}
          maxLength={10000}
        />
      </label>
      <label className="live-full">
        Programa: una sesión por línea
        <textarea
          name="sessions"
          rows={5}
          defaultValue={event?.sessions
            .map((s) => `${s.time} | ${s.format} | ${s.title}`)
            .join("\n")}
          placeholder="09:30 | Ponencia | Planificación financiera"
        />
        <small>
          Hora | Formato | Título. Las fechas del formulario usan la zona
          horaria de este dispositivo y se guardan en UTC.
        </small>
      </label>
      {error && (
        <p role="alert" className="ops-error live-full">
          {error}
        </p>
      )}
      <div className="ops-form-actions">
        <button className="secondary" type="button" onClick={onCancel}>
          Cancelar
        </button>
        <button className="primary" disabled={busy} type="submit">
          {busy ? "Guardando…" : "Guardar evento"}
        </button>
      </div>
    </form>
  );
}
