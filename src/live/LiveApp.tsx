import { useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import QRCode from "qrcode";
import {
  api,
  db,
  dateTime,
  stageLabels,
  type LiveEvent,
  type LiveRegistration,
  type Dashboard,
} from "./client";
import LiveScanner from "./LiveScanner";
import LiveMail from "./LiveMail";
import LiveEventForm from "./LiveEventForm";
import { csvCell } from "../lib/domain";
import { downloadText } from "../lib/calendar";
import "../operations.css";
import "./live.css";
type Task = {
  id: string;
  title: string;
  assignee: string | null;
  due_at: string;
  state: string;
};
type Assignment = {
  id: string;
  post: string;
  location: string;
  assignee: string;
  starts_at: string;
  ends_at: string;
  active: boolean;
};
const err = (issue: unknown) =>
  issue instanceof Error ? issue.message : "No se pudo completar la operación.";
export default function LiveApp() {
  const loadCounter = useRef(0),
    dashboardCounter = useRef(0),
    selectedRef = useRef("");
  const [session, setSession] = useState<Session | null>(null),
    [events, setEvents] = useState<LiveEvent[]>([]),
    [selected, setSelected] = useState(""),
    [page, setPage] = useState("Eventos"),
    [organizations, setOrganizations] = useState<
      { id: string; name: string }[]
    >([]),
    [roles, setRoles] = useState<{ event_id: string; role: string }[]>([]),
    [mine, setMine] = useState<LiveRegistration[]>([]),
    [tickets, setTickets] = useState<
      {
        id: string;
        event_id: string;
        name: string;
        capacity: number;
        registered: number;
      }[]
    >([]);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null),
    [offset, setOffset] = useState(0),
    [tasks, setTasks] = useState<Task[]>([]),
    [assignments, setAssignments] = useState<Assignment[]>([]);
  const [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false),
    [editing, setEditing] = useState<LiveEvent | "new" | null>(null),
    [loginCode, setLoginCode] = useState(false),
    [loginEmail, setLoginEmail] = useState(""),
    [credential, setCredential] = useState<{
      registration: LiveRegistration;
      qr: string | null;
    } | null>(null),
    [bandBatch, setBandBatch] = useState<
      { id: string; code: string; qr: string }[]
    >([]),
    [invite, setInvite] = useState("");
  const event = events.find((e) => e.id === selected),
    owner =
      !!event && organizations.some((o) => o.id === event.organization_id),
    role = roles.find((r) => r.event_id === selected)?.role,
    manager = owner || role === "manager",
    staff = manager || !!role;
  selectedRef.current = selected;
  async function load() {
    if (!db) return;
    const version = ++loadCounter.current;
    const [ev, org, st, reg, ti] = await Promise.all([
      db.from("events").select("*").order("starts_at").limit(1000),
      session
        ? db.from("organizations").select("id,name")
        : Promise.resolve({ data: [], error: null }),
      session
        ? db
            .from("event_staff")
            .select("event_id,role")
            .eq("user_id", session.user.id)
        : Promise.resolve({ data: [], error: null }),
      session
        ? db.from("registrations").select("*").eq("user_id", session.user.id)
        : Promise.resolve({ data: [], error: null }),
      db.from("ticket_types").select("*"),
    ]);
    if (version !== loadCounter.current) return;
    for (const result of [ev, org, st, reg, ti])
      if (result.error) throw result.error;
    setEvents(ev.data || []);
    setOrganizations(org.data || []);
    setRoles(st.data || []);
    setMine(reg.data || []);
    setTickets(ti.data || []);
    setSelected((current) =>
      current && (ev.data || []).some((e) => e.id === current)
        ? current
        : ev.data?.[0]?.id || "",
    );
  }
  async function loadDashboard() {
    const version = ++dashboardCounter.current;
    if (!event || !db || !staff) {
      setDashboard(null);
      return;
    }
    const [a, t] = await Promise.all([
      db
        .from("staff_assignments")
        .select("*")
        .eq("event_id", event.id)
        .order("starts_at"),
      db
        .from("event_tasks")
        .select("*")
        .eq("event_id", event.id)
        .order("due_at"),
    ]);
    if (a.error || t.error) throw a.error || t.error;
    const info = manager
      ? await api<Dashboard>("dashboard", { event_id: event.id, offset })
      : null;
    if (
      version !== dashboardCounter.current ||
      selectedRef.current !== event.id
    )
      return;
    setAssignments(a.data || []);
    setTasks(t.data || []);
    setDashboard(info);
  }
  useEffect(() => {
    if (!db) return;
    void db.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = db.auth.onAuthStateChange((_type, value) => {
      setSession(value);
      if (_type === "SIGNED_OUT") {
        loadCounter.current++;
        dashboardCounter.current++;
        setOrganizations([]);
        setRoles([]);
        setMine([]);
        setDashboard(null);
        setCredential(null);
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    void load().catch((e) => setError(err(e)));
    const timer = setInterval(() => {
      if (document.visibilityState === "visible")
        void load().catch((e) => setError(err(e)));
    }, 15000);
    return () => clearInterval(timer);
  }, [session?.user.id]);
  useEffect(() => {
    void loadDashboard().catch((e) => setError(err(e)));
  }, [
    event?.id,
    event?.inside_count,
    event?.registration_count,
    manager,
    staff,
    offset,
    page,
  ]);
  async function run(
    action: () => Promise<unknown>,
    message = "Cambios guardados",
  ) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(message);
      await load();
      await loadDashboard();
    } catch (issue) {
      setError(err(issue));
    } finally {
      setBusy(false);
    }
  }
  const field = (d: FormData, name: string) => String(d.get(name) || "");
  if (!db)
    return (
      <main className="live-start">
        <img src="/brand/dav-plus-logo.jpg" alt="DAV+" />
        <h1>Falta configurar la conexión</h1>
        <p>
          El responsable del despliegue debe configurar la URL y la clave
          pública de Supabase. Este modo no acepta el código de la demostración.
        </p>
      </main>
    );
  const privacy = import.meta.env.VITE_PRIVACY_URL as string | undefined;
  return (
    <div className="live-app">
      <header className="live-header">
        <img src="/brand/dav-plus-logo.jpg" alt="DAV+" />
        <div>
          <strong>Eventos y accesos</strong>
          <small>
            {session ? session.user.email : "Descubre los próximos encuentros"}
          </small>
        </div>
        {session && (
          <button
            className="secondary"
            onClick={() => {
              void db!.auth.signOut();
              setPage("Eventos");
              setDashboard(null);
              setCredential(null);
            }}
          >
            Cerrar sesión
          </button>
        )}
      </header>
      <nav className="live-nav" aria-label="Navegación conectada">
        {[
          "Eventos",
          "Mis acreditaciones",
          ...(staff ? ["Lector", "Mis tareas"] : []),
          ...(manager || role === "accreditation" ? ["Pulseras"] : []),
          ...(manager ? ["Participantes", "Equipo", "Correos"] : []),
        ].map((item) => (
          <button
            key={item}
            className={page === item ? "active" : ""}
            onClick={() => {
              setPage(item);
              setError("");
              setNotice("");
            }}
          >
            {item}
          </button>
        ))}
      </nav>
      <main className="live-main">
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
        {!session && (
          <section className="ops-section live-auth">
            <h2>Accede con tu correo</h2>
            <p>
              Consulta eventos sin cuenta. Para inscribirte o gestionar accesos,
              verifica tu correo. El personal utiliza una invitación individual,
              además de iniciar sesión.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await run(async () => {
                  const { error } = await db!.auth.signInWithOtp({
                    email: loginEmail,
                    options: {
                      shouldCreateUser: true,
                      emailRedirectTo: window.location.origin,
                    },
                  });
                  if (error) throw error;
                  setLoginCode(true);
                }, "Revisa tu correo. Sigue el enlace recibido o introduce el código si tu organización lo ha habilitado.");
              }}
            >
              <label>
                Correo electrónico
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                />
              </label>
              <button className="primary" disabled={busy}>
                Recibir acceso por correo
              </button>
            </form>
            {loginCode && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const d = new FormData(e.currentTarget);
                  await run(async () => {
                    const { error } = await db!.auth.verifyOtp({
                      email: loginEmail,
                      token: field(d, "token"),
                      type: "email",
                    });
                    if (error) throw error;
                  }, "Sesión verificada");
                }}
              >
                <label>
                  Código del correo
                  <input
                    name="token"
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                  />
                </label>
                <button className="secondary" disabled={busy}>
                  Verificar código
                </button>
              </form>
            )}
          </section>
        )}
        {session && (
          <details className="ops-section live-invitation">
            <summary>Tengo un código de invitación del equipo</summary>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const code = field(new FormData(e.currentTarget), "invitation");
                await run(
                  () => api("accept-invite", { code }),
                  "Invitación aceptada. Ya puedes acceder a las funciones de tu puesto.",
                );
              }}
            >
              <label>
                Código de invitación
                <input
                  name="invitation"
                  required
                  autoComplete="off"
                  maxLength={80}
                />
              </label>
              <button className="primary" disabled={busy}>
                Aceptar invitación
              </button>
            </form>
          </details>
        )}
        <div className="live-title">
          <div>
            <h1>{page}</h1>
            {event && (
              <p>
                {event.name} · {dateTime(event.starts_at)}
              </p>
            )}
          </div>
          {organizations.length > 0 && (
            <button className="primary" onClick={() => setEditing("new")}>
              Crear evento
            </button>
          )}
        </div>
        {events.length > 0 && (
          <label className="live-field">
            Evento
            <select
              aria-label="Evento conectado"
              value={selected}
              onChange={(e) => {
                setSelected(e.target.value);
                setOffset(0);
                setDashboard(null);
                setCredential(null);
                setBandBatch([]);
                setInvite("");
                setError("");
              }}
            >
              {events.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                  {e.status === "draft"
                    ? " · Borrador"
                    : e.status === "closed"
                      ? " · Cerrado"
                      : ""}
                </option>
              ))}
            </select>
          </label>
        )}
        {editing && (
          <LiveEventForm
            key={editing === "new" ? "new" : editing.id}
            event={editing === "new" ? undefined : editing}
            organizations={organizations}
            onCancel={() => setEditing(null)}
            onSaved={() => {
              setEditing(null);
              void load().catch((e) => setError(err(e)));
            }}
          />
        )}
        {page === "Eventos" && event && (
          <>
            <section className="ops-section live-event" style={{borderTop:'4px solid '+(event.theme.accent||'#0b44c4')}}>
              <span className="status">
                {event.status === "published"
                  ? "Publicado"
                  : event.status === "draft"
                    ? "Borrador"
                    : "Cerrado"}
              </span>
              <h2>{event.name}</h2>
              <p>{event.description}</p>
              <p>
                {event.place}
                {event.room ? " · " + event.room : ""}
              </p>
              <p>
                Inicio: {dateTime(event.starts_at)} · Final:{" "}
                {dateTime(event.ends_at)}
              </p>
              <p>
                Inscripciones: {event.registration_count}/{event.capacity} ·
                Dentro: {event.inside_count}/{event.occupancy_capacity}
              </p>
              {manager && (
                <button className="secondary" onClick={() => setEditing(event)}>
                  Editar información y programa
                </button>
              )}
              <h3>Programa</h3>
              {event.sessions.length ? (
                event.sessions.map((s, i) => (
                  <div className="live-session" key={i}>
                    <time>{s.time}</time>
                    <div>
                      <span>{s.format}</span>
                      <strong>{s.title}</strong>
                    </div>
                  </div>
                ))
              ) : (
                <p>Programa pendiente de publicar.</p>
              )}
              {session && event.status === "published" && (
                <form
                  className="live-registration"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const d = new FormData(e.currentTarget);
                    await run(
                      () =>
                        api("register", {
                          event_id: event.id,
                          ticket_id: field(d, "ticket"),
                          name: field(d, "name"),
                          privacy_version: "v1",
                        }),
                      "Inscripción confirmada y acreditación disponible. El correo queda en cola para su envío.",
                    );
                  }}
                >
                  <h3>Inscribirme</h3>
                  <label>
                    Nombre y apellidos
                    <input name="name" required maxLength={120} />
                  </label>
                  <label>
                    Tipo de entrada
                    <select name="ticket" required>
                      {tickets
                        .filter((t) => t.event_id === event.id)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name} · {t.registered}/{t.capacity}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label className="live-check">
                    <input type="checkbox" required />
                    He leído la información de privacidad
                    {privacy && (
                      <>
                        {" "}
                        ·{" "}
                        <a href={privacy} target="_blank" rel="noreferrer">
                          Consultar
                        </a>
                      </>
                    )}
                  </label>
                  {!privacy && (
                    <p className="ops-error">
                      La organización debe configurar y publicar la información
                      de privacidad antes de abrir inscripciones.
                    </p>
                  )}
                  <button className="primary" disabled={busy || !privacy}>
                    Confirmar inscripción
                  </button>
                </form>
              )}
            </section>
            {manager && (
              <section className="ops-section">
                <h2>Tipos de entrada</h2>
                {tickets
                  .filter((t) => t.event_id === event.id)
                  .map((t) => (
                    <p key={t.id}>
                      {t.name}: {t.registered}/{t.capacity} plazas
                    </p>
                  ))}
                <form
                  className="live-inline-form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const d = new FormData(e.currentTarget);
                    await run(() =>
                      api("save-ticket", {
                        event_id: event.id,
                        ticket_id: field(d, "ticket") || null,
                        name: field(d, "name"),
                        capacity: Number(d.get("capacity")),
                      }),
                    );
                  }}
                >
                  <label>
                    Tipo a editar
                    <select name="ticket">
                      <option value="">Crear tipo nuevo</option>
                      {tickets
                        .filter((t) => t.event_id === event.id)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label>
                    Nombre
                    <input name="name" required maxLength={100} />
                  </label>
                  <label>
                    Cupo
                    <input name="capacity" type="number" min="1" required />
                  </label>
                  <button className="primary" disabled={busy}>
                    Guardar entrada
                  </button>
                </form>
              </section>
            )}
          </>
        )}
        {!events.length && (
          <section className="ops-section">
            <h2>No hay eventos disponibles</h2>
            <p>
              {organizations.length
                ? "Crea el primer evento con el botón superior."
                : "La organización publicará aquí los próximos eventos."}
            </p>
          </section>
        )}
        {page === "Mis acreditaciones" && session && (
          <section className="ops-section">
            <h2>Tus inscripciones</h2>
            {mine.map((r) => (
              <article className="live-my-ticket" key={r.id}>
                <h3>
                  {events.find((e) => e.id === r.event_id)?.name || "Evento"}
                </h3>
                <p>
                  {r.name} ·{" "}
                  {r.status === "cancelled"
                    ? "Inscripción anulada"
                    : stageLabels[r.stage]}
                </p>
                <button
                  className="secondary"
                  disabled={busy || r.status === "cancelled"}
                  onClick={() => {
                    void run(async () => {
                      const c = await api<{ code: string | null }>(
                        "credential",
                        { registration_id: r.id },
                      );
                      setCredential({
                        registration: r,
                        qr: c.code
                          ? await QRCode.toDataURL(c.code, {
                              width: 320,
                              margin: 4,
                            })
                          : null,
                      });
                    }, "Acreditación consultada");
                  }}
                >
                  Ver acreditación
                </button>
              </article>
            ))}
            {!mine.length && <p>Todavía no tienes inscripciones.</p>}
            {credential && (
              <div className="live-badge">
                <img src="/brand/dav-plus-logo.jpg" alt="DAV+" />
                <h3>{credential.registration.name}</h3>
                {credential.qr ? (
                  <>
                    <img
                      className="live-qr"
                      src={credential.qr}
                      alt="Código QR personal de acceso"
                    />
                    <a
                      className="secondary"
                      href={credential.qr}
                      download="acreditacion.png"
                    >
                      Descargar QR
                    </a>
                  </>
                ) : (
                  <p>
                    La acreditación digital ya no permite acceso. Utiliza tu
                    pulsera física o consulta con el personal de acreditación.
                  </p>
                )}
              </div>
            )}
          </section>
        )}
        {page === "Lector" && event && staff && (
          <LiveScanner
            key={event.id}
            event={event}
            onRefresh={() => {
              void load().catch((e) => setError(err(e)));
            }}
          />
        )}
        {page === "Participantes" && event && dashboard && manager && (
          <>
            <div className="ops-metrics">
              {[
                ["Inscritos vigentes", dashboard.statistics.confirmed],
                ["Han asistido", dashboard.statistics.attended],
                ["Dentro", event.inside_count],
                ["En descanso", dashboard.statistics.on_break],
                ["Cuatro fichajes", dashboard.statistics.completed],
                [
                  event.review_closed ? "No asistieron" : "Pendientes",
                  dashboard.statistics.pending,
                ],
              ].map(([label, value]) => (
                <article key={String(label)}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </article>
              ))}
            </div>
            <section className="ops-section">
              <div className="ops-form-actions">
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() => {
                    void run(() =>
                      api("review", {
                        event_id: event.id,
                        closed: !event.review_closed,
                      }),
                    );
                  }}
                >
                  {event.review_closed
                    ? "Reabrir revisión"
                    : "Cerrar revisión de asistencia"}
                </button>
                <button
                  className="secondary"
                  disabled={busy}
                  onClick={() => {
                    void run(async () => {
                      let all: LiveRegistration[] = [];
                      for (let n = 0; n < dashboard.total; n += 200) {
                        const d = await api<Dashboard>("dashboard", {
                          event_id: event.id,
                          offset: n,
                        });
                        all = all.concat(d.registrations);
                      }
                      downloadText(
                        "\ufeff" +
                          [
                            [
                              "Nombre",
                              "Correo",
                              "Estado",
                              "Entrada",
                              "Salida al descanso",
                              "Vuelta del descanso",
                              "Salida final",
                            ],
                            ...all.map((r) => [
                              r.name,
                              r.email,
                              r.status === "cancelled"
                                ? "Anulada"
                                : stageLabels[r.stage],
                              dateTime(r.first_entry),
                              dateTime(r.break_exit),
                              dateTime(r.break_return),
                              dateTime(r.final_exit),
                            ]),
                          ]
                            .map((row) => row.map(csvCell).join(";"))
                            .join("\r\n"),
                        "asistentes.csv",
                        "text/csv;charset=utf-8",
                      );
                    }, "CSV generado");
                  }}
                >
                  Exportar CSV completo
                </button>
              </div>
              <p>
                {dashboard.total} registros. Página{" "}
                {Math.floor(offset / 200) + 1}, hasta 200 filas por página. Las
                cifras se consultan de nuevo al cambiar de pantalla; la cabecera
                se actualiza cada 15 segundos.
              </p>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Participante</th>
                      <th>Estado</th>
                      <th>Entrada</th>
                      <th>Descanso</th>
                      <th>Vuelta</th>
                      <th>Final</th>
                      <th>Gestión</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.registrations.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.name}</strong>
                          <small>{r.email}</small>
                          <small>ID: {r.id}</small>
                        </td>
                        <td>
                          {r.status === "cancelled"
                            ? "Anulada"
                            : r.stage === 0 && event.review_closed
                              ? "No asistió"
                              : stageLabels[r.stage]}
                        </td>
                        <td>{dateTime(r.first_entry)}</td>
                        <td>{dateTime(r.break_exit)}</td>
                        <td>{dateTime(r.break_return)}</td>
                        <td>{dateTime(r.final_exit)}</td>
                        <td>
                          <button
                            className="secondary"
                            disabled={busy || r.status === "cancelled"}
                            onClick={() => {
                              if (
                                window.confirm(
                                  "¿Anular esta inscripción? Sus códigos dejarán de permitir acceso.",
                                )
                              )
                                void run(() =>
                                  api("cancel", {
                                    event_id: event.id,
                                    registration_id: r.id,
                                  }),
                                );
                            }}
                          >
                            Anular
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="ops-form-actions">
                <button
                  className="secondary"
                  disabled={offset === 0}
                  onClick={() => setOffset(Math.max(0, offset - 200))}
                >
                  Anterior
                </button>
                <button
                  className="secondary"
                  disabled={offset + 200 >= dashboard.total}
                  onClick={() => setOffset(offset + 200)}
                >
                  Siguiente
                </button>
              </div>
              <h3>Últimos movimientos</h3>
              {dashboard.logs.map((log) => (
                <p key={log.id} className="live-log">
                  {dateTime(log.created_at)} · {log.action} · {log.result}
                </p>
              ))}
            </section>
          </>
        )}
        {page === "Pulseras" &&
          event &&
          (manager || role === "accreditation") && (
            <>
              {manager && (
                <section className="ops-section">
                  <h2>Generar códigos físicos</h2>
                  <p>
                    Los códigos originales se entregan una sola vez. Descarga el
                    lote antes de salir de esta pantalla. No contiene datos
                    personales.
                  </p>
                  <form
                    className="live-inline-form"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      const count = Number(
                        new FormData(e.currentTarget).get("count"),
                      );
                      await run(async () => {
                        const result = await api<{
                          bands: { id: string; code: string }[];
                        }>("bands", { event_id: event.id, count });
                        setBandBatch(
                          await Promise.all(
                            result.bands.map(async (b) => ({
                              ...b,
                              qr: await QRCode.toDataURL(b.code, {
                                width: 180,
                                margin: 4,
                              }),
                            })),
                          ),
                        );
                      }, "Lote generado. Descárgalo para conservar los códigos.");
                    }}
                  >
                    <label>
                      Cantidad (máximo 200)
                      <input
                        name="count"
                        type="number"
                        min="1"
                        max="200"
                        defaultValue="10"
                        required
                      />
                    </label>
                    <button className="primary" disabled={busy}>
                      Generar lote
                    </button>
                  </form>
                  {bandBatch.length > 0 && (
                    <>
                      <div className="ops-form-actions">
                        <button
                          className="secondary"
                          onClick={() =>
                            downloadText(
                              [
                                "ID;Código",
                                ...bandBatch.map((b) =>
                                  [b.id, b.code].map(csvCell).join(";"),
                                ),
                              ].join("\r\n"),
                              "pulseras.csv",
                              "text/csv;charset=utf-8",
                            )
                          }
                        >
                          Descargar códigos CSV
                        </button>
                        <button
                          className="secondary"
                          onClick={() => {
                            const html =
                              '<!doctype html><html lang="es"><meta charset="utf-8"><title>Pulseras DAV+</title><style>body{font-family:sans-serif;display:flex;flex-wrap:wrap;gap:12px}article{break-inside:avoid;width:190px;text-align:center;border:1px solid #bbb;padding:10px}img{width:160px}small{display:block;font-size:9px;overflow-wrap:anywhere}@media print{article{border:1px dashed #aaa}}</style>' +
                              bandBatch
                                .map(
                                  (b) =>
                                    `<article><strong>DAV+</strong><img alt="QR de pulsera" src="${b.qr}"><small>${b.id}</small></article>`,
                                )
                                .join("") +
                              "</html>";
                            downloadText(
                              html,
                              "pulseras-imprimibles.html",
                              "text/html;charset=utf-8",
                            );
                          }}
                        >
                          Descargar hoja imprimible
                        </button>
                      </div>
                      <p>
                        Abre la hoja descargada e imprime muestras para
                        comprobar tamaño, contraste y lectura.
                      </p>
                    </>
                  )}
                </section>
              )}
              <section className="ops-section">
                <h2>Vincular o sustituir pulsera</h2>
                <p>
                  El personal de acreditación podrá usar también el lector. La
                  vinculación desactiva el QR digital para acceder.
                </p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const d = new FormData(e.currentTarget);
                    await run(() =>
                      api("bind", {
                        event_id: event.id,
                        digital_code: field(d, "digital"),
                        band_code: field(d, "band"),
                      }),
                    );
                  }}
                >
                  <label>
                    QR digital (contenido completo)
                    <input name="digital" required autoComplete="off" />
                  </label>
                  <label>
                    QR de pulsera (contenido completo)
                    <input name="band" required autoComplete="off" />
                  </label>
                  <button className="primary" disabled={busy}>
                    Vincular códigos
                  </button>
                </form>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const d = new FormData(e.currentTarget);
                    await run(() =>
                      api("replace-band", {
                        event_id: event.id,
                        registration_id: field(d, "registration"),
                        band_code: field(d, "band"),
                      }),
                    );
                  }}
                >
                  <h3>Sustituir pulsera perdida</h3>
                  <label>
                    ID de la inscripción
                    <input name="registration" required />
                  </label>
                  <label>
                    Nueva pulsera sin asignar
                    <input name="band" required autoComplete="off" />
                  </label>
                  <button className="secondary" disabled={busy}>
                    Sustituir y bloquear la anterior
                  </button>
                </form>
                {dashboard?.bands.map((b) => (
                  <div className="live-band" key={b.id}>
                    <span>
                      {b.id} · {b.status}
                    </span>
                    <button
                      className="secondary"
                      disabled={busy || b.status !== "active"}
                      onClick={() => {
                        void run(() =>
                          api("block-band", {
                            event_id: event.id,
                            band_id: b.id,
                          }),
                        );
                      }}
                    >
                      Bloquear
                    </button>
                  </div>
                ))}
              </section>
            </>
          )}
        {page === "Equipo" && event && dashboard && manager && (
          <section className="ops-section">
            <h2>Invitaciones del personal</h2>
            <p>
              El código es de un solo uso, caduca a las 48 horas y exige una
              cuenta con correo verificado. Comparte el código por un canal
              privado.
            </p>
            <form
              className="live-inline-form"
              onSubmit={async (e) => {
                e.preventDefault();
                const value = field(new FormData(e.currentTarget), "role");
                await run(async () => {
                  const result = await api<{ code: string }>("invite", {
                    event_id: event.id,
                    role: value,
                  });
                  setInvite(result.code);
                }, "Invitación creada");
              }}
            >
              <label>
                Permiso
                <select name="role">
                  <option value="access">Control de acceso</option>
                  <option value="accreditation">Acreditación y accesos</option>
                  {owner && <option value="manager">Gestión del evento</option>}
                </select>
              </label>
              <button className="primary" disabled={busy}>
                Crear invitación
              </button>
            </form>
            {invite && (
              <p className="live-secret">
                Código de invitación: <code>{invite}</code>
              </p>
            )}
            {dashboard.team.map((m) => (
              <div className="live-band" key={m.user_id}>
                <span>
                  {m.email} · {m.role}
                </span>
                <button
                  className="secondary"
                  disabled={busy || m.user_id === session?.user.id}
                  onClick={() => {
                    if (
                      window.confirm(
                        "¿Retirar el acceso de esta persona al evento?",
                      )
                    )
                      void run(() =>
                        api("remove-staff", {
                          event_id: event.id,
                          user_id: m.user_id,
                        }),
                      );
                  }}
                >
                  Retirar acceso
                </button>
              </div>
            ))}
          </section>
        )}
        {page === "Mis tareas" && staff && event && (
          <section className="ops-section">
            <h2>Puestos y tareas</h2>
            {assignments
              .filter((a) => a.active)
              .map((a) => (
                <p key={a.id}>
                  {a.post} · {a.location} · {dateTime(a.starts_at)}–
                  {dateTime(a.ends_at)} · {a.assignee}
                </p>
              ))}
            {tasks.map((t) => (
              <p key={t.id}>
                {t.title} · {dateTime(t.due_at)} · {t.state} ·{" "}
                {t.assignee || "Sin asignar"}
              </p>
            ))}
            {!tasks.length && !assignments.length && (
              <p>No hay tareas ni puestos asignados.</p>
            )}
            {manager && (
              <>
                <form
                  className="live-inline-form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const d = new FormData(e.currentTarget);
                    await run(() =>
                      api("save-assignment", {
                        event_id: event.id,
                        data: {
                          post: field(d, "post"),
                          location: field(d, "location"),
                          assignee: field(d, "assignee"),
                          starts_at: new Date(field(d, "start")).toISOString(),
                          ends_at: new Date(field(d, "end")).toISOString(),
                        },
                      }),
                    );
                  }}
                >
                  <h3>Asignar puesto</h3>
                  <label>
                    Puesto
                    <input name="post" required maxLength={120} />
                  </label>
                  <label>
                    Ubicación
                    <input name="location" required />
                  </label>
                  <label>
                    Persona
                    <select name="assignee" required>
                      <option value={session?.user.id}>Mi cuenta</option>
                      {dashboard?.team.map((m) => (
                        <option key={m.user_id} value={m.user_id}>
                          {m.email}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Inicio
                    <input name="start" type="datetime-local" required />
                  </label>
                  <label>
                    Final
                    <input name="end" type="datetime-local" required />
                  </label>
                  <button className="primary" disabled={busy}>
                    Asignar turno
                  </button>
                </form>
                <form
                  className="live-inline-form"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const d = new FormData(e.currentTarget);
                    await run(() =>
                      api("save-task", {
                        event_id: event.id,
                        data: {
                          id: field(d, "id") || null,
                          title: field(d, "title"),
                          assignee: field(d, "assignee") || null,
                          due_at: new Date(field(d, "due")).toISOString(),
                          state: field(d, "state"),
                        },
                      }),
                    );
                  }}
                >
                  <h3>Crear o actualizar tarea</h3>
                  <label>
                    Tarea
                    <select name="id">
                      <option value="">Nueva tarea</option>
                      {tasks.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Título
                    <input name="title" required maxLength={200} />
                  </label>
                  <label>
                    Responsable
                    <select name="assignee">
                      <option value="">Sin asignar</option>
                      <option value={session?.user.id}>Mi cuenta</option>
                      {dashboard?.team.map((m) => (
                        <option key={m.user_id} value={m.user_id}>
                          {m.email}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Plazo
                    <input name="due" type="datetime-local" required />
                  </label>
                  <label>
                    Estado
                    <select name="state">
                      <option value="pending">Pendiente</option>
                      <option value="in_progress">En curso</option>
                      <option value="done">Completada</option>
                    </select>
                  </label>
                  <button className="primary" disabled={busy}>
                    Guardar tarea
                  </button>
                </form>
              </>
            )}
          </section>
        )}
        {page==='Correos'&&event&&manager&&<LiveMail key={event.id} event={event} actor={session!.user.id} dashboard={dashboard} onQueue={async payload=>{const result=await api<{id:string;recipients:number}>('queue-mail',payload);await loadDashboard();return result;}}/>}
        <footer>
          DAV+ · Eventos y accesos · Datos compartidos mediante Supabase
        </footer>
      </main>
    </div>
  );
}
