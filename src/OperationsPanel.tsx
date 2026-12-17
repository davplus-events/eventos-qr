import { useState } from "react";
import {
  Users,
  UserCheck,
  ScanLine,
  ClipboardList,
  Download,
  Search,
  Plus,
  MapPin,
  CalendarDays,
  AlertCircle,
} from "lucide-react";
import {
  attendanceSummary,
  attendanceLabel,
  assignmentConflict,
  type Attendee,
  type EventOperations,
  type Post,
  type Task,
} from "./lib/operations";
import { punchSteps } from "./lib/punches";
import { csvCell } from "./lib/domain";
import "./operations.css";
type EventInfo = {
  id: string;
  name: string;
  date: string;
  place: string;
  room?: string;
  capacity: number;
};
export default function OperationsPanel({
  page,
  event,
  people,
  operations,
  onChange,
}: {
  page: string;
  event: EventInfo;
  people: Attendee[];
  operations: EventOperations;
  onChange: (value: EventOperations) => void;
}) {
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("all"),
    [error, setError] = useState(""),
    [form, setForm] = useState<"task" | "post" | "member" | null>(null);
  const summary = attendanceSummary(people);
  const member = (id: string) =>
    operations.team.find((m) => m.id === id)?.name || "Sin asignar";
  const postName = (id: string) =>
    operations.posts.find((p) => p.id === id)?.name || "Sin puesto";
  function save(next: EventOperations, text: string) {
    onChange({
      ...next,
      activity: [
        {
          id: crypto.randomUUID(),
          at: new Date().toLocaleTimeString("es", {
            hour: "2-digit",
            minute: "2-digit",
          }),
          text,
        },
        ...operations.activity,
      ],
    });
    setError("");
  }
  function assign(post: Post, staffId: string) {
    const candidate = { ...post, staffId };
    if (assignmentConflict(operations.posts, candidate)) {
      setError(
        `${member(staffId)} ya tiene otro puesto en ese horario. Elige otra persona o crea un puesto con un turno compatible.`,
      );
      return;
    }
    save(
      {
        ...operations,
        posts: operations.posts.map((p) => (p.id === post.id ? candidate : p)),
      },
      `Puesto «${post.name}» asignado a ${member(staffId)}.`,
    );
  }
  const rows = people.filter(
    (p) =>
      (filter === "all" || p.status === filter) &&
      (p.name + " " + p.email)
        .toLocaleLowerCase("es")
        .includes(query.toLocaleLowerCase("es")),
  );
  function exportRows() {
    const text =
      "\ufeff" +
      [
        [
          "Nombre",
          "Correo",
          "Tipo de entrada",
          "Asistencia",
          "Entrada",
          "Salida al descanso",
          "Vuelta del descanso",
          "Salida final",
        ],
        ...rows.map((p) => [
          p.name,
          p.email,
          p.ticket,
          attendanceLabel(p.status, operations.closed),
          p.firstEntry || "",
          p.breakExit || "",
          p.breakReturn || "",
          p.lastExit || "",
        ]),
      ]
        .map((r) => r.map(csvCell).join(";"))
        .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "asistencia-ejemplo-" + event.id + ".csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  const accessRows = people
    .flatMap((p) =>
      punchSteps
        .filter((step) => !!p[step.field])
        .map((step) => ({
          id: p.id + step.action,
          time: p[step.field]!,
          name: p.name,
          type: step.label,
          place: "Puerta principal",
        })),
    )
    .sort((a, b) => a.time.localeCompare(b.time));
  return (
    <div className="ops">
      <div className="ops-event-info">
        <div>
          <CalendarDays size={16} />
          <span>
            {new Date(event.date + "T12:00:00").toLocaleDateString("es")}
          </span>
        </div>
        <div>
          <MapPin size={16} />
          <span>
            {event.place}
            {event.room ? " · " + event.room : ""}
          </span>
        </div>
        <span className="ops-simulation">
          Instantánea simulada de la jornada
        </span>
      </div>
      {page === "Estadísticas" && (
        <>
          <div className="ops-metrics">
            {[
              {
                label: "Inscripciones vigentes",
                value: summary.confirmed,
                note: `${summary.cancelled} ${summary.cancelled === 1 ? "anulada" : "anuladas"}`,
                icon: Users,
              },
              {
                label: "Han asistido",
                value: summary.attended,
                note: `${summary.rate}% de los inscritos vigentes`,
                icon: UserCheck,
              },
              {
                label: "Dentro del recinto",
                value: summary.inside,
                note: `Aforo: ${event.capacity} · ${summary.onBreak} en descanso`,
                icon: ScanLine,
              },
              {
                label: operations.closed
                  ? "No asistieron"
                  : "Pendientes de llegar",
                value: summary.pending,
                note: operations.closed
                  ? "Revisión de asistencia cerrada"
                  : "Todavía no se consideran ausencias",
                icon: ClipboardList,
              },
            ].map(({ label, value, note, icon: Icon }) => (
              <article key={label}>
                <Icon size={20} />
                <span>{label}</span>
                <strong>{value}</strong>
                <small>{note}</small>
              </article>
            ))}
          </div>
          <div className="ops-chart-grid">
            <section className="ops-section">
              <h2>Distribución de asistencia</h2>
              <p>Personas únicas; una reentrada no sumaría otra persona.</p>
              {[
                { label: "Dentro", value: summary.inside, color: "#0b44c4" },
                {
                  label: "En descanso",
                  value: summary.onBreak,
                  color: "#d2a35a",
                },
                {
                  label: "Salida final",
                  value: summary.left,
                  color: "#5a97af",
                },
                {
                  label: operations.closed ? "No asistieron" : "Pendientes",
                  value: summary.pending,
                  color: "#c1d0e5",
                },
              ].map((item) => (
                <div className="ops-bar-row" key={item.label}>
                  <div>
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                  </div>
                  <div className="ops-bar-track">
                    <div
                      style={{
                        width: `${summary.confirmed ? (item.value / summary.confirmed) * 100 : 0}%`,
                        background: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
              <p className="ops-small">
                Las inscripciones anuladas quedan fuera del porcentaje de
                asistencia.
              </p>
            </section>
            <section className="ops-section">
              <h2>Tipos de entrada</h2>
              <p>Inscripciones vigentes por modalidad.</p>
              {[
                ...new Set(
                  people
                    .filter((p) => p.status !== "cancelled")
                    .map((p) => p.ticket),
                ),
              ].map((ticket) => {
                const amount = people.filter(
                  (p) => p.status !== "cancelled" && p.ticket === ticket,
                ).length;
                return (
                  <div className="ops-ticket-row" key={ticket}>
                    <span>{ticket}</span>
                    <strong>{amount}</strong>
                    <small>
                      {summary.confirmed
                        ? Math.round((amount / summary.confirmed) * 100)
                        : 0}
                      %
                    </small>
                  </div>
                );
              })}
              {!summary.confirmed && (
                <p>No hay inscripciones en este evento.</p>
              )}
              <div className="ops-rate">
                <strong>{summary.rate}%</strong>
                <span>
                  de asistencia acumulada
                  <br />
                  en esta simulación
                </span>
              </div>
            </section>
          </div>
          <section className="ops-section">
            <h2>Primeras entradas por franja</h2>
            <p>
              Distribución de la instantánea de ejemplo; no es una lectura en
              tiempo real.
            </p>
            <div className="ops-hour-grid">
              {["09", "10", "11", "12"].map((hour) => {
                const amount = people.filter((p) =>
                  p.firstEntry?.startsWith(hour + ":"),
                ).length;
                return (
                  <div key={hour}>
                    <strong>{amount}</strong>
                    <span>
                      {hour}:00–{hour}:59
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
      {page === "Asistentes" && (
        <>
          <div className="ops-attendance-summary">
            <span>
              <strong>{summary.confirmed}</strong> inscritos vigentes
            </span>
            <span>
              <strong>{summary.attended}</strong> han asistido
            </span>
            <span>
              <strong>{summary.onBreak}</strong> en descanso
            </span>
            <span>
              <strong>{summary.left}</strong> con salida final
            </span>
            <button
              className="secondary"
              onClick={() =>
                save(
                  { ...operations, closed: !operations.closed },
                  operations.closed
                    ? "Revisión de asistencia reabierta."
                    : "Revisión de asistencia cerrada en la demostración.",
                )
              }
            >
              {operations.closed
                ? "Reabrir revisión de ejemplo"
                : "Cerrar revisión de ejemplo"}
            </button>
          </div>
          <div className="ops-attendance-note">
            <AlertCircle size={17} />
            <p>
              {operations.closed
                ? "Revisión cerrada: las personas sin ninguna entrada figuran como «No asistió»."
                : "Mientras la revisión siga abierta, quienes no tienen entrada figuran como «Pendiente de llegar». El descanso y la salida final no equivalen a faltar."}{" "}
              Esta acción no cierra un evento real.
            </p>
          </div>
          <div className="ops-filters">
            <label className="search">
              <Search size={17} />
              <input
                aria-label="Buscar asistentes"
                placeholder="Nombre o correo…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label>
              Asistencia
              <select
                aria-label="Filtrar asistencia"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">Todas las personas</option>
                <option value="inside">Dentro</option>
                <option value="break">En descanso</option>
                <option value="left">Salida final</option>
                <option value="pending">
                  {operations.closed ? "No asistieron" : "Pendientes de llegar"}
                </option>
                <option value="cancelled">Inscripciones anuladas</option>
              </select>
            </label>
            <button className="secondary" onClick={exportRows}>
              <Download size={16} />
              Exportar vista CSV
            </button>
          </div>
          <p className="ops-small">
            {rows.length} resultados de {people.length} registros de ejemplo. La
            exportación respeta búsqueda y filtro.
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Participante</th>
                  <th>Tipo de entrada</th>
                  <th>Asistencia</th>
                  <th>Entrada</th>
                  <th>Salida al descanso</th>
                  <th>Vuelta del descanso</th>
                  <th>Salida final</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <strong>{p.name}</strong>
                      <small>{p.email}</small>
                    </td>
                    <td>{p.ticket}</td>
                    <td>
                      <span className={"ops-state " + p.status}>
                        {attendanceLabel(p.status, operations.closed)}
                      </span>
                    </td>
                    <td>{p.firstEntry || "—"}</td>
                    <td>{p.breakExit || "—"}</td>
                    <td>{p.breakReturn || "—"}</td>
                    <td>{p.lastExit || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && (
              <p className="empty">
                No hay personas que coincidan con el filtro.
              </p>
            )}
          </div>
        </>
      )}
      {page === "Equipo y tareas" && (
        <>
          <div className="ops-team-stats">
            <span>
              <strong>{operations.team.length}</strong> personas de ejemplo
            </span>
            <span>
              <strong>
                {operations.posts.filter((p) => !p.staffId).length}
              </strong>{" "}
              puestos sin cubrir
            </span>
            <span>
              <strong>
                {
                  operations.tasks.filter((t) => t.state !== "Completada")
                    .length
                }
              </strong>{" "}
              tareas abiertas
            </span>
          </div>
          <div className="ops-form-actions">
            <button
              className="secondary"
              onClick={() => {
                setForm(form === "member" ? null : "member");
                setError("");
              }}
            >
              <Plus size={16} />
              Añadir persona de ejemplo
            </button>
            <button
              className="secondary"
              onClick={() => {
                setForm(form === "post" ? null : "post");
                setError("");
              }}
            >
              <Plus size={16} />
              Añadir puesto
            </button>
            <button
              className="primary"
              onClick={() => {
                setForm(form === "task" ? null : "task");
                setError("");
              }}
            >
              <Plus size={16} />
              Crear tarea
            </button>
          </div>
          {error && (
            <p role="alert" className="ops-error">
              {error}
            </p>
          )}
          {form && (
            <form
              className="ops-create-form"
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget),
                  title = String(d.get("title")).trim();
                if (!title) {
                  setError("Escribe un nombre o título.");
                  return;
                }
                if (form === "member") {
                  const role = String(d.get("role")).trim();
                  if (!role) {
                    setError("Escribe una función de equipo.");
                    return;
                  }
                  save(
                    {
                      ...operations,
                      team: [
                        ...operations.team,
                        { id: crypto.randomUUID(), name: title, role },
                      ],
                    },
                    `Persona de ejemplo añadida: ${title}.`,
                  );
                } else if (form === "task") {
                  save(
                    {
                      ...operations,
                      tasks: [
                        ...operations.tasks,
                        {
                          id: crypto.randomUUID(),
                          title,
                          staffId: String(d.get("staffId")),
                          postId: String(d.get("postId")),
                          due: String(d.get("due")),
                          state: "Pendiente",
                        },
                      ],
                    },
                    `Tarea creada: ${title}.`,
                  );
                } else {
                  const candidate: Post = {
                    id: crypto.randomUUID(),
                    name: title,
                    location: String(d.get("location")).trim(),
                    from: String(d.get("from")),
                    to: String(d.get("to")),
                    staffId: String(d.get("staffId")),
                  };
                  if (candidate.to <= candidate.from) {
                    setError(
                      "El final del turno debe ser posterior al inicio, en el mismo día.",
                    );
                    return;
                  }
                  if (assignmentConflict(operations.posts, candidate)) {
                    setError(
                      "Esta persona ya tiene un puesto durante ese horario.",
                    );
                    return;
                  }
                  save(
                    { ...operations, posts: [...operations.posts, candidate] },
                    `Puesto creado: ${title}.`,
                  );
                }
                setForm(null);
              }}
            >
              <h2>
                {form === "member"
                  ? "Añadir al equipo de ejemplo"
                  : form === "post"
                    ? "Nuevo puesto"
                    : "Nueva tarea"}
              </h2>
              <label>
                {form === "member"
                  ? "Nombre de ejemplo"
                  : form === "post"
                    ? "Nombre del puesto"
                    : "Título de la tarea"}
                <input name="title" maxLength={140} required />
              </label>
              {form === "member" ? (
                <label>
                  Función
                  <input
                    name="role"
                    maxLength={80}
                    required
                    placeholder="Apoyo de sala"
                  />
                </label>
              ) : (
                <label>
                  Responsable
                  <select name="staffId" aria-label="Responsable">
                    <option value="">Sin asignar</option>
                    {operations.team.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {form === "task" && (
                <>
                  <label>
                    Puesto
                    <select name="postId" aria-label="Puesto">
                      <option value="">Sin puesto</option>
                      {operations.posts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Hora límite del día del evento
                    <input name="due" type="time" required />
                  </label>
                </>
              )}
              {form === "post" && (
                <>
                  <label>
                    Ubicación
                    <input name="location" required maxLength={120} />
                  </label>
                  <label>
                    Inicio
                    <input name="from" type="time" required />
                  </label>
                  <label>
                    Final
                    <input name="to" type="time" required />
                  </label>
                </>
              )}
              <p className="ops-small">
                Personal ficticio. Añadir una persona no crea una cuenta ni le
                concede permisos.
              </p>
              <div className="ops-form-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => {
                    setForm(null);
                    setError("");
                  }}
                >
                  Cancelar
                </button>
                <button className="primary" type="submit">
                  Guardar en demostración
                </button>
              </div>
            </form>
          )}
          <section className="ops-section">
            <h2>Quién está en cada puesto</h2>
            <p>
              Turnos del día del evento. No se permite asignar dos puestos
              simultáneos a la misma persona.
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Puesto y ubicación</th>
                    <th>Turno</th>
                    <th>Persona asignada</th>
                  </tr>
                </thead>
                <tbody>
                  {operations.posts.map((post) => (
                    <tr key={post.id}>
                      <td>
                        <strong>{post.name}</strong>
                        <small>{post.location}</small>
                      </td>
                      <td>
                        {post.from}–{post.to}
                      </td>
                      <td>
                        <select
                          aria-label={"Responsable de " + post.name}
                          value={post.staffId}
                          onChange={(e) => assign(post, e.target.value)}
                        >
                          <option value="">Sin asignar</option>
                          {operations.team.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} · {m.role}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!operations.posts.length && (
                <p className="empty">
                  Crea un puesto para organizar el equipo.
                </p>
              )}
            </div>
          </section>
          <section className="ops-section">
            <h2>Reparto de tareas</h2>
            <p>Responsable, puesto, hora límite y estado de cada tarea.</p>
            <div className="ops-task-list">
              {operations.tasks.map((task) => (
                <article className="ops-task" key={task.id}>
                  <div>
                    <h3>{task.title}</h3>
                    <span>
                      {postName(task.postId)} · Antes de las {task.due}
                    </span>
                  </div>
                  <label>
                    Responsable
                    <select
                      value={task.staffId}
                      onChange={(e) =>
                        save(
                          {
                            ...operations,
                            tasks: operations.tasks.map((t) =>
                              t.id === task.id
                                ? { ...t, staffId: e.target.value }
                                : t,
                            ),
                          },
                          `Responsable actualizado en «${task.title}».`,
                        )
                      }
                    >
                      <option value="">Sin asignar</option>
                      {operations.team.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Estado
                    <select
                      value={task.state}
                      onChange={(e) =>
                        save(
                          {
                            ...operations,
                            tasks: operations.tasks.map((t) =>
                              t.id === task.id
                                ? {
                                    ...t,
                                    state: e.target.value as Task["state"],
                                  }
                                : t,
                            ),
                          },
                          `Tarea «${task.title}»: ${e.target.value}.`,
                        )
                      }
                    >
                      {["Pendiente", "En curso", "Completada"].map((state) => (
                        <option key={state}>{state}</option>
                      ))}
                    </select>
                  </label>
                </article>
              ))}
            </div>
            {!operations.tasks.length && (
              <p className="empty">No hay tareas en este evento.</p>
            )}
          </section>
        </>
      )}
      {page === "Registros" && (
        <>
          <section className="ops-section">
            <h2>Entradas y salidas de ejemplo</h2>
            <p>
              Movimientos de la muestra de participantes. No proceden de un
              escáner real.
            </p>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Hora</th>
                    <th>Participante</th>
                    <th>Movimiento</th>
                    <th>Punto</th>
                  </tr>
                </thead>
                <tbody>
                  {accessRows.map((row) => (
                    <tr key={row.id}>
                      <td>{row.time}</td>
                      <td>{row.name}</td>
                      <td>
                        <span className="ops-state">{row.type}</span>
                      </td>
                      <td>{row.place}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!accessRows.length && (
                <p className="empty">
                  Todavía no hay movimientos de asistencia.
                </p>
              )}
            </div>
          </section>
          <section className="ops-section">
            <h2>Actividad local de gestión</h2>
            <p>
              Cambios realizados en tareas, puestos y revisión de asistencia
              durante esta sesión.
            </p>
            {operations.activity.map((a) => (
              <div className="ops-activity" key={a.id}>
                <time>{a.at}</time>
                <span>{a.text}</span>
              </div>
            ))}
            {!operations.activity.length && (
              <p>No hay cambios registrados en esta sesión de demostración.</p>
            )}
            <p className="ops-small">
              Este historial local se reinicia al recargar. La auditoría
              inmutable con usuario y fecha del servidor sigue pendiente.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
