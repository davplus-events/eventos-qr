import { useEffect, useState } from "react";
import { Check, Clock3, ShieldCheck, Users } from "lucide-react";
import {
  attendanceSummary,
  attendanceLabel,
  type Attendee,
} from "./lib/operations";
import {
  punchSteps,
  nextPunch,
  punchProgress,
  type PunchAction,
} from "./lib/punches";
export default function AccessControl({
  people,
  capacity,
  closed,
  onPunch,
}: {
  people: Attendee[];
  capacity: number;
  closed: boolean;
  onPunch: (
    id: string,
    action: PunchAction,
    time: string,
    requestId: string,
  ) => string | null;
}) {
  const [id, setId] = useState(people[0]?.id || ""),
    [time, setTime] = useState("09:00"),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const person = people.find((p) => p.id === id),
    summary = attendanceSummary(people),
    next = person ? nextPunch(person) : null;
  useEffect(() => {
    const last = person
      ? [...punchSteps]
          .reverse()
          .map((s) => person[s.field])
          .find(Boolean)
      : undefined;
    if (last) {
      const [h, m] = last.split(":").map(Number);
      const minute = Math.min(h * 60 + m + 15, 23 * 60 + 59);
      setTime(
        `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`,
      );
    } else setTime("09:00");
  }, [
    id,
    person?.firstEntry,
    person?.breakExit,
    person?.breakReturn,
    person?.lastExit,
  ]);
  return (
    <div className="punch-panel">
      <div className="ops-attendance-note">
        <ShieldCheck size={18} />
        <p>
          Simulación local de cuatro fichajes por persona. No utiliza cámara, no
          valida QR ni sustituye el control de acceso del servidor.
        </p>
      </div>
      <div className="punch-metrics">
        <span>
          <strong>{summary.inside}</strong> dentro / {capacity} plazas
        </span>
        <span>
          <strong>{summary.onBreak}</strong> en descanso
        </span>
        <span>
          <strong>{summary.left}</strong> con salida final
        </span>
      </div>
      <div className="punch-workspace">
        <section className="ops-section">
          <h2>Fichar a una persona de ejemplo</h2>
          <label className="punch-label">
            Participante
            <select
              aria-label="Participante a fichar"
              value={id}
              onChange={(e) => {
                setId(e.target.value);
                setError("");
                setNotice("");
              }}
            >
              <option value="">Selecciona una persona</option>
              {people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          {person && (
            <>
              <div className="punch-person">
                <Users size={20} />
                <div>
                  <strong>{person.name}</strong>
                  <small>
                    {attendanceLabel(person.status, closed)} ·{" "}
                    {punchProgress(person)} de 4 fichajes
                  </small>
                </div>
              </div>
              <label className="punch-label">
                Hora simulada del día del evento
                <input
                  type="time"
                  aria-label="Hora del fichaje"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  required
                />
              </label>
              <div className="punch-buttons">
                {punchSteps.map((step, i) => (
                  <button
                    key={step.action}
                    className={
                      next?.action === step.action ? "primary" : "secondary"
                    }
                    disabled={next?.action !== step.action || closed}
                    onClick={() => {
                      const issue = onPunch(
                        person.id,
                        step.action,
                        time,
                        crypto.randomUUID(),
                      );
                      setError(issue || "");
                      setNotice(
                        issue
                          ? ""
                          : `${step.label} registrada para ${person.name} a las ${time}.`,
                      );
                    }}
                  >
                    <span>{i + 1}</span>Simular{" "}
                    {step.label.toLocaleLowerCase("es")}
                  </button>
                ))}
              </div>
              {!next && person.status !== "cancelled" && (
                <p className="punch-complete">
                  <Check size={17} />
                  Cuatro fichajes completados.
                </p>
              )}
            </>
          )}
          {!people.length && (
            <p className="muted">No hay personas inscritas en este evento.</p>
          )}
          {closed && (
            <p className="ops-error">
              La revisión está cerrada. Reábrela en Asistentes para continuar.
            </p>
          )}
          {error && (
            <p role="alert" className="ops-error">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="punch-notice">
              {notice}
            </p>
          )}
        </section>
        <section className="ops-section">
          <h2>Recorrido de asistencia</h2>
          <p>
            El descanso conserva la inscripción y la asistencia acumulada, pero
            libera una plaza dentro del recinto.
          </p>
          <ol className="punch-timeline">
            {punchSteps.map((step) => (
              <li
                key={step.action}
                className={person?.[step.field] ? "done" : ""}
              >
                <span>
                  {person?.[step.field] ? (
                    <Check size={17} />
                  ) : (
                    <Clock3 size={17} />
                  )}
                </span>
                <div>
                  <strong>{step.label}</strong>
                  <small>{person?.[step.field] || "Pendiente"}</small>
                </div>
              </li>
            ))}
          </ol>
          <p className="ops-small">
            La vuelta del descanso vuelve a comprobar el aforo. Una salida final
            cierra el recorrido y no admite otro fichaje ordinario. Las
            incidencias requerirán una corrección autorizada y auditada en la
            versión real.
          </p>
        </section>
      </div>
    </div>
  );
}
