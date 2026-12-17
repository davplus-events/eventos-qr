import { useState } from "react";
import {
  CalendarDays,
  Users,
  ScanLine,
  Settings2,
  Ticket,
  ArrowUpRight,
  Plus,
  Search,
  X,
  ShieldCheck,
  Menu,
  BarChart3,
  ClipboardList,
  History,
  Mail,
} from "lucide-react";
import EntryScreen from "./EntryScreen";
import ParticipantPortal, { type Registration } from "./ParticipantPortal";
import AccessControl from "./AccessControl";
import EventMailPanel from "./EventMailPanel";
import { defaultMail, type MailDraft, type MailBatch } from "./lib/event-mail";
import { recordEventPunch, punchSteps, type PunchAction } from "./lib/punches";
import OperationsPanel from "./OperationsPanel";
import {
  demoAttendees,
  demoOperations,
  emptyOperations,
  attendanceSummary,
  type Attendee,
  type EventOperations,
} from "./lib/operations";
import EventDetail, { type Session } from "./EventDetail";
import BrandEditor from "./BrandEditor";
import { defaultBrand, type EventBrand } from "./lib/branding";

const sessions = [
  {
    time: "09:30",
    format: "Ponencia",
    title: "Planificación financiera y decisiones de gestión",
  },
  {
    time: "11:00",
    format: "Mesa redonda",
    title: "Retos de la administración financiera",
  },
  {
    time: "12:30",
    format: "Entrevista grupal a oyentes",
    title: "Experiencias y preguntas de las personas asistentes",
  },
];

type Event = {
  room?: string;
  sessions: Session[];
  brand: EventBrand;
  id: string;
  name: string;
  place: string;
  date: string;
  capacity: number;
  registrations: number;
  inside: number;
  status: "Publicado" | "Borrador";
};
const initial: Event[] = [
  {
    room: "Auditorio · Sala 1",
    sessions,
    brand: {
      ...defaultBrand(),
      headline: "La gestión financiera, a debate.",
      description:
        "Ponencias, mesas redondas y entrevistas grupales para compartir experiencias sobre gestión y administración de finanzas.",
    },
    id: "encuentro",
    name: "Foro de gestión y administración financiera",
    place: "Palacio de Congresos, Madrid",
    date: "2027-03-18",
    capacity: 600,
    registrations: 11,
    inside: 3,
    status: "Publicado",
  },
  {
    sessions: [],
    brand: {
      ...defaultBrand(),
      accent: "#644775",
      background: "#f0ebf4",
      font: "serif",
      headline: "Planificar hoy. Construir el mañana.",
    },
    id: "cultura",
    name: "Jornada de planificación financiera",
    place: "Centro de Congresos, Valencia",
    date: "2027-04-09",
    capacity: 250,
    registrations: 0,
    inside: 0,
    status: "Borrador",
  },
];
const nav = [
  { label: "Eventos", icon: CalendarDays },
  { label: "Asistentes", icon: Users },
  { label: "Estadísticas", icon: BarChart3 },
  { label: "Equipo y tareas", icon: ClipboardList },
  { label: "Registros", icon: History },
  { label: "Correos del evento", icon: Mail },
  { label: "Control de acceso", icon: ScanLine },
  { label: "Identidad del evento", icon: Settings2 },
  { label: "Configuración", icon: Settings2 },
];
export default function App() {
  const [audience, setAudience] = useState<
    "entry" | "participants" | "managers"
  >("entry");
  const [page, setPage] = useState("Eventos");
  const [storedEvents, setEvents] = useState(initial);
  const [rosters, setRosters] = useState<Record<string, Attendee[]>>({
    encuentro: demoAttendees,
  });
  const [eventOperations, setEventOperations] = useState<
    Record<string, EventOperations>
  >({ encuentro: demoOperations() });
  const [mailPhases, setMailPhases] = useState<Record<string, "pre" | "post">>(
    {},
  );
  const [mailDrafts, setMailDrafts] = useState<Record<string, MailDraft>>({});
  const [mailBatches, setMailBatches] = useState<Record<string, MailBatch[]>>(
    {},
  );
  const [participantBadges, setParticipantBadges] = useState<Registration[]>(
    [],
  );
  const events = storedEvents.map((e) => {
    const counts = attendanceSummary(rosters[e.id] || []);
    return { ...e, registrations: counts.confirmed, inside: counts.inside };
  });
  const [selected, setSelected] = useState("encuentro");
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [mobile, setMobile] = useState(false);
  const event = events.find((e) => e.id === selected)!;
  if (audience === "entry")
    return (
      <EntryScreen
        onParticipants={() => setAudience("participants")}
        onManagers={() => setAudience("managers")}
      />
    );
  if (audience === "participants")
    return (
      <ParticipantPortal
        events={events}
        initialRegistrations={participantBadges}
        onRegister={(registration) => {
          const roster = rosters[registration.eventId] || [];
          const target = events.find((e) => e.id === registration.eventId);
          if (!target || target.status !== "Publicado")
            return "Este evento no está disponible.";
          if (
            roster.some(
              (p) => p.email.toLowerCase() === registration.email.toLowerCase(),
            )
          )
            return "Ya existe una inscripción de ejemplo con este correo para el evento.";
          if (attendanceSummary(roster).confirmed >= target.capacity)
            return "No quedan plazas de ejemplo.";
          setRosters((current) => ({
            ...current,
            [registration.eventId]: [
              ...(current[registration.eventId] || []),
              {
                id: crypto.randomUUID(),
                name: registration.name,
                email: registration.email,
                ticket: "General",
                status: "pending",
              },
            ],
          }));
          setParticipantBadges((current) => [...current, registration]);
          setEventOperations((current) => {
            const ops = current[registration.eventId] || emptyOperations();
            return {
              ...current,
              [registration.eventId]: {
                ...ops,
                closed: false,
                activity: [
                  {
                    id: crypto.randomUUID(),
                    at: new Date().toLocaleTimeString("es", {
                      hour: "2-digit",
                      minute: "2-digit",
                    }),
                    text:
                      "Nueva inscripción de ejemplo recibida desde participantes." +
                      (ops.closed ? " Revisión de asistencia reabierta." : ""),
                  },
                  ...ops.activity,
                ],
              },
            };
          });
          return null;
        }}
        onExit={() => setAudience("entry")}
      />
    );
  return (
    <div className="app">
      <div className="site-utility">
        <div>
          <span>DAV+ · Eventos del campus</span>
          <span className="utility-mode">Demostración local</span>
        </div>
      </div>
      <header className="site-masthead">
        <div>
          <a
            className="site-logo"
            href="#"
            aria-label="DAV+ · Inicio"
            onClick={() => setPage("Eventos")}
          >
            <img src="/brand/davplus-web.png" alt="DAV+" />
          </a>
          <div className="masthead-copy">
            <button
              className="manager-switch"
              onClick={() => setAudience("entry")}
            >
              <ArrowUpRight size={14} />
              Cambiar recorrido
            </button>
            <span>DAV+ · Gestión de eventos</span>
          </div>
        </div>
      </header>
      <div className="site-nav-wrap">
        <div className="site-nav-inner">
          <a
            className="platform-brand"
            href="#"
            aria-label="DAV+ · Eventos"
            onClick={() => setPage("Eventos")}
          >
            <img src="/brand/davplus-web.png" alt="DAV+" />
            <span>Eventos y accesos</span>
          </a>
          <button
            className="menu icon-button"
            aria-label="Abrir navegación"
            aria-expanded={mobile}
            onClick={() => setMobile(!mobile)}
          >
            <Menu /> Menú
          </button>
          <nav
            className={mobile ? "site-nav expanded" : "site-nav"}
            aria-label="Navegación principal"
          >
            {nav.map(({ label, icon: Icon }) => (
              <button
                key={label}
                className={
                  page === label ||
                  (page === "Detalle del evento" && label === "Eventos")
                    ? "site-nav-item active"
                    : "site-nav-item"
                }
                onClick={() => {
                  setPage(label);
                  setMobile(false);
                  setQuery("");
                }}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </nav>
          <a
            className="news-link"
            href="https://davplus.click"
            target="_blank"
            rel="noreferrer"
          >
            Visitar DAV+ <ArrowUpRight size={15} />
          </a>
        </div>
      </div>
      <div className="workspace">
        <main>
          <div className="notice">
            Vista de arquitectura · Los datos son ficticios y los cambios se
            reinician al recargar. No hay servicios externos conectados.
          </div>
          <div className="heading">
            <div>
              <p className="breadcrumb">Organización / {page}</p>
              <h1>
                {page === "Eventos"
                  ? "Eventos que conectan."
                  : page === "Detalle del evento"
                    ? event.name
                    : page}
              </h1>
              <p className="subtitle">
                {page === "Eventos"
                  ? "Organiza el encuentro, las sesiones y la participación de tus asistentes."
                  : page === "Asistentes"
                    ? "Una acreditación para cada persona."
                    : page === "Control de acceso"
                      ? "Información clara para el personal de puerta."
                      : page === "Identidad del evento"
                        ? "Una marca propia para cada encuentro, con DAV+ como organizador."
                        : page === "Detalle del evento"
                          ? "Toda la organización de este evento, en un solo lugar."
                          : "Organiza y consulta la actividad de cada evento."}
              </p>
            </div>
            {page === "Eventos" && (
              <button className="primary" onClick={() => setCreating(true)}>
                <Plus size={18} /> Crear evento
              </button>
            )}
          </div>
          {page === "Eventos" && (
            <>
              <section
                className="event-spotlight"
                aria-labelledby="spotlight-title"
              >
                <div className="spotlight-copy">
                  <span className="spotlight-label">
                    <span />
                    Próximo evento · Ejemplo
                  </span>
                  <h2 id="spotlight-title">{events[0].name}</h2>
                  <p>
                    <CalendarDays size={16} />{" "}
                    {new Date(events[0].date + "T12:00:00").toLocaleDateString(
                      "es",
                      { day: "numeric", month: "long", year: "numeric" },
                    )}
                  </p>
                  <p>{events[0].place}</p>
                  <div className="spotlight-actions">
                    <button
                      onClick={() => {
                        setSelected(events[0].id);
                        setPage("Detalle del evento");
                      }}
                    >
                      Abrir evento <ArrowUpRight size={17} />
                    </button>
                    <button
                      onClick={() => {
                        setSelected(events[0].id);
                        setPage("Asistentes");
                      }}
                    >
                      Ver asistentes <Users size={17} />
                    </button>
                  </div>
                </div>
                <div className="spotlight-visual" aria-hidden="true">
                  <div className="visual-orbit orbit-one" />
                  <div className="visual-orbit orbit-two" />
                  <div className="visual-pass">
                    <div className="pass-top">
                      <img src="/brand/dav-plus-logo.jpg" alt="" />
                      <span>Evento DAV+</span>
                    </div>
                    <div className="pass-middle">
                      <span>Nos vemos dentro.</span>
                      <b>
                        Ideas. Personas.
                        <br />
                        Conexiones.
                      </b>
                    </div>
                    <div className="pass-bottom">
                      <Ticket size={22} />
                      <span>Tu próxima experiencia</span>
                    </div>
                  </div>
                </div>
              </section>
              <section
                className="overview"
                aria-label="Resumen de demostración"
              >
                <div>
                  <span>Eventos preparados</span>
                  <strong>{events.length.toString().padStart(2, "0")}</strong>
                </div>
                <div>
                  <span>Inscripciones de ejemplo</span>
                  <strong>
                    {events.reduce((a, e) => a + e.registrations, 0)}
                  </strong>
                </div>
                <div>
                  <span>Eventos publicados</span>
                  <strong>
                    {events
                      .filter((e) => e.status === "Publicado")
                      .length.toString()
                      .padStart(2, "0")}
                  </strong>
                </div>
              </section>
              <div className="section-bar">
                <h2>Todos tus eventos</h2>
                <label className="search">
                  <Search size={18} />
                  <input
                    aria-label="Buscar evento"
                    placeholder="Buscar evento…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
              </div>
              <div className="events">
                {events
                  .filter((e) =>
                    e.name
                      .toLocaleLowerCase("es")
                      .includes(query.toLocaleLowerCase("es")),
                  )
                  .map((e) => (
                    <article className="event-card" key={e.id}>
                      <div
                        className="event-art"
                        style={{
                          background: e.brand.background,
                          color: e.brand.accent,
                        }}
                      >
                        <CalendarDays size={70} strokeWidth={0.8} />
                        <span>
                          {new Date(e.date + "T12:00:00").toLocaleDateString(
                            "es",
                            { month: "long", year: "numeric" },
                          )}
                        </span>
                        <b>{e.name.split(" ")[0]}</b>
                      </div>
                      <div className="event-body">
                        <span
                          className={
                            e.status === "Publicado"
                              ? "status published"
                              : "status"
                          }
                        >
                          {e.status}
                        </span>
                        <h3>{e.name}</h3>
                        <p>{e.place}</p>
                        <p className="event-date">
                          <CalendarDays size={16} />
                          {new Date(e.date + "T12:00:00").toLocaleDateString(
                            "es",
                            { day: "numeric", month: "long", year: "numeric" },
                          )}
                        </p>
                        <div className="capacity">
                          <span>{e.registrations} inscripciones</span>
                          <span>{e.capacity} plazas</span>
                        </div>
                        <progress
                          max={e.capacity}
                          value={e.registrations}
                          aria-label="Plazas inscritas"
                        />
                        <button
                          className="event-link"
                          onClick={() => {
                            setSelected(e.id);
                            setPage("Detalle del evento");
                          }}
                        >
                          Abrir evento <ArrowUpRight size={18} />
                        </button>
                        <button
                          className="event-link identity-link"
                          onClick={() => {
                            setSelected(e.id);
                            setPage("Identidad del evento");
                          }}
                        >
                          Personalizar identidad <Settings2 size={16} />
                        </button>
                      </div>
                    </article>
                  ))}
              </div>
              {!events.some((e) =>
                e.name.toLowerCase().includes(query.toLowerCase()),
              ) && <p>No hay eventos con ese nombre. Prueba otra búsqueda.</p>}
            </>
          )}
          {page === "Eventos" && (
            <section
              className="dashboard-tools"
              aria-labelledby="dashboard-tools-title"
            >
              <div className="section-bar">
                <div>
                  <h2 id="dashboard-tools-title">
                    Herramientas de organización
                  </h2>
                  <p className="muted">
                    Acciones para preparar y gestionar tus encuentros.
                  </p>
                </div>
              </div>
              <div className="management-grid">
                <button
                  className="management-action"
                  onClick={() => setCreating(true)}
                >
                  <Plus size={21} />
                  <strong>Crear otro evento</strong>
                  <span>Empieza un borrador con su propia fecha y aforo.</span>
                  <ArrowUpRight size={17} className="action-arrow" />
                </button>
                <button
                  className="management-action"
                  onClick={() => setPage("Asistentes")}
                >
                  <Users size={21} />
                  <strong>Gestionar asistentes</strong>
                  <span>
                    Selecciona un evento y consulta su listado de ejemplo.
                  </span>
                  <ArrowUpRight size={17} className="action-arrow" />
                </button>
                <button
                  className="management-action"
                  onClick={() => setPage("Control de acceso")}
                >
                  <ScanLine size={21} />
                  <strong>Preparar accesos</strong>
                  <span>
                    Revisa la vista de puerta del evento seleccionado.
                  </span>
                  <ArrowUpRight size={17} className="action-arrow" />
                </button>
              </div>
            </section>
          )}
          {page === "Detalle del evento" && (
            <EventDetail
              key={event.id}
              event={event}
              onBack={() => setPage("Eventos")}
              onOpen={setPage}
            />
          )}
          {[
            "Asistentes",
            "Estadísticas",
            "Equipo y tareas",
            "Registros",
          ].includes(page) && (
            <>
              <div className="section-bar">
                <label>
                  Evento{" "}
                  <select
                    aria-label="Evento de gestión"
                    value={selected}
                    onChange={(e) => setSelected(e.target.value)}
                  >
                    {events.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <OperationsPanel
                key={event.id + page}
                page={page}
                event={event}
                people={rosters[event.id] || []}
                operations={eventOperations[event.id] || emptyOperations()}
                onChange={(value) =>
                  setEventOperations((current) => ({
                    ...current,
                    [event.id]: value,
                  }))
                }
              />
            </>
          )}
          {["Control de acceso", "Correos del evento"].includes(page) && (
            <>
              <div className="section-bar">
                <label>
                  Evento
                  <select
                    aria-label="Evento de operación"
                    value={selected}
                    onChange={(e) => setSelected(e.target.value)}
                  >
                    {events.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {page === "Control de acceso" ? (
                <AccessControl
                  key={event.id}
                  people={rosters[event.id] || []}
                  capacity={event.capacity}
                  closed={eventOperations[event.id]?.closed || false}
                  onPunch={(id, action: PunchAction, time, requestId) => {
                    const result = recordEventPunch(
                      rosters[event.id] || [],
                      id,
                      action,
                      time,
                      requestId,
                      event.capacity,
                      eventOperations[event.id]?.closed || false,
                    );
                    if (result.error) return result.error;
                    if (result.duplicate) return null;
                    setRosters((current) => ({
                      ...current,
                      [event.id]: result.people,
                    }));
                    setEventOperations((current) => {
                      const ops = current[event.id] || emptyOperations();
                      return {
                        ...current,
                        [event.id]: {
                          ...ops,
                          activity: [
                            {
                              id: requestId,
                              at: time,
                              text: `Fichaje de ejemplo: ${punchSteps.find((step) => step.action === action)?.label} · ${result.people.find((p) => p.id === id)?.name}.`,
                            },
                            ...ops.activity,
                          ],
                        },
                      };
                    });
                    return null;
                  }}
                />
              ) : (
                <EventMailPanel
                  key={event.id}
                  event={event}
                  people={rosters[event.id] || []}
                  closed={eventOperations[event.id]?.closed || false}
                  draft={
                    mailDrafts[
                      event.id + ":" + (mailPhases[event.id] || "pre")
                    ] || defaultMail(mailPhases[event.id] || "pre", event)
                  }
                  onPhase={(phase) =>
                    setMailPhases((current) => ({
                      ...current,
                      [event.id]: phase,
                    }))
                  }
                  batches={mailBatches[event.id] || []}
                  onDraft={(draft) =>
                    setMailDrafts((current) => ({
                      ...current,
                      [event.id + ":" + draft.phase]: draft,
                    }))
                  }
                  onBatch={(batch) =>
                    setMailBatches((current) => ({
                      ...current,
                      [event.id]: [batch, ...(current[event.id] || [])],
                    }))
                  }
                />
              )}
            </>
          )}
          {page === "Identidad del evento" && (
            <BrandEditor
              events={events}
              selected={selected}
              onSelect={setSelected}
              onChange={(brand) =>
                setEvents((current) =>
                  current.map((e) =>
                    e.id === selected
                      ? { ...e, brand: { ...e.brand, ...brand } }
                      : e,
                  ),
                )
              }
            />
          )}
          {page === "Configuración" && (
            <section className="settings">
              <h2>Plan de desarrollo</h2>
              {[
                "Arquitectura y base local",
                "Base de datos, RLS y autenticación",
                "Inscripciones, acreditaciones y correo",
                "Pulseras y control de accesos",
                "Pruebas integrales y despliegue autorizado",
              ].map((title, i) => (
                <div className="phase" key={title}>
                  <span>{i + 1}</span>
                  <div>
                    <strong>{title}</strong>
                    <small>
                      {i === 0
                        ? "Fase actual"
                        : "Pendiente de implementación y validación"}
                    </small>
                  </div>
                </div>
              ))}
              <p className="muted">
                Esta demostración no autentica personal ni valida
                acreditaciones. Consulta la documentación del proyecto para
                conocer el alcance y las decisiones técnicas.
              </p>
            </section>
          )}
          <footer>
            <span>DAV+ · Plataforma de eventos</span>
            <span>Demostración · Datos en memoria</span>
          </footer>
        </main>
      </div>
      {creating && (
        <div className="modal-backdrop">
          <section
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-title"
          >
            <div className="section-bar">
              <h2 id="new-title">Crear evento de ejemplo</h2>
              <button
                className="icon-button"
                aria-label="Cerrar"
                onClick={() => setCreating(false)}
              >
                <X />
              </button>
            </div>
            <p>Solo se guardará durante esta sesión de demostración.</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                setEvents([
                  ...events,
                  {
                    sessions: [],
                    brand: defaultBrand(),
                    id: crypto.randomUUID(),
                    name: String(data.get("name")),
                    place: String(data.get("place")),
                    date: String(data.get("date")),
                    capacity: Number(data.get("capacity")),
                    registrations: 0,
                    inside: 0,
                    status: "Borrador",
                  },
                ]);
                setCreating(false);
              }}
            >
              <label>
                Nombre del evento
                <input name="name" maxLength={120} required autoFocus />
              </label>
              <label>
                Lugar
                <input name="place" maxLength={160} required />
              </label>
              <label>
                Fecha
                <input name="date" type="date" required />
              </label>
              <label>
                Aforo
                <input
                  name="capacity"
                  type="number"
                  min="1"
                  max="1000000"
                  step="1"
                  required
                />
              </label>
              <div className="form-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setCreating(false)}
                >
                  Cancelar
                </button>
                <button className="primary" type="submit">
                  <Ticket size={17} />
                  Crear borrador local
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
