import { useEffect, useRef, useState, type CSSProperties } from "react";
import QRCode from "qrcode";
import ParticipantExtras, { type LocalQuestion } from "./ParticipantExtras";
import { eventCalendar, downloadText } from "./lib/calendar";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Clock3,
  MapPin,
  Ticket,
  Users,
  Heart,
  Image as ImageIcon,
  Search,
  Check,
  ArrowRight,
  Mail,
  Menu,
  X,
  Bookmark,
  Download,
} from "lucide-react";
import type { EventBrand } from "./lib/branding";
import type { Session } from "./EventDetail";
import { readableText } from "./lib/branding";
import "./participants.css";
export type ParticipantEvent = {
  id: string;
  name: string;
  place: string;
  room?: string;
  date: string;
  status: "Publicado" | "Borrador";
  brand: EventBrand;
  sessions: Session[];
  capacity: number;
  registrations: number;
};
export type Registration = {
  eventId: string;
  name: string;
  email: string;
  qr: string;
};
const speakers = [
  {
    name: "Elena Vidal",
    initials: "EV",
    role: "Directora financiera",
    bio: "Perfil ficticio: trabaja en planificación de presupuestos y coordinación de equipos financieros.",
    topic: "Planificación y decisiones de gestión",
    color: "#e4edf9",
  },
  {
    name: "Marcos Sáez",
    initials: "MS",
    role: "Especialista en administración",
    bio: "Perfil ficticio: acompaña a organizaciones en la mejora de sus procesos administrativos.",
    topic: "Administración y nuevos retos",
    color: "#e8e4f6",
  },
  {
    name: "Laura Campos",
    initials: "LC",
    role: "Moderadora del encuentro",
    bio: "Perfil ficticio: facilita conversaciones entre profesionales y personas asistentes.",
    topic: "Conversaciones con los oyentes",
    color: "#e0f0ef",
  },
];
const demoContacts = [
  {
    id: "a",
    name: "Alex Moreno",
    role: "Estudiante de Administración y Finanzas",
    initials: "AM",
    interest: "Planificación financiera",
  },
  {
    id: "b",
    name: "Carmen Soler",
    role: "Profesional de administración",
    initials: "CS",
    interest: "Gestión de equipos",
  },
  {
    id: "c",
    name: "Pablo Ríos",
    role: "Estudiante de Marketing",
    initials: "PR",
    interest: "Emprendimiento",
  },
];
const dateLabel = (date: string) =>
  new Date(date + "T12:00:00").toLocaleDateString("es", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
const sessionKey = (e: ParticipantEvent, s: Session) =>
  `${e.id}:${s.time}:${s.title}`;
const items = [
  { name: "Eventos", icon: CalendarDays },
  { name: "Mi agenda", icon: Bookmark },
  { name: "Mis acreditaciones", icon: Ticket },
  { name: "Networking", icon: Users },
  { name: "Galería", icon: ImageIcon },
];
export default function ParticipantPortal({
  events: allEvents,
  onExit,
  onRegister,
  initialRegistrations = [],
}: {
  events: ParticipantEvent[];
  onExit: () => void;
  onRegister?: (registration: Registration) => string | null;
  initialRegistrations?: Registration[];
}) {
  const events = allEvents
    .filter((e) => e.status === "Publicado")
    .sort((a, b) => a.date.localeCompare(b.date));
  const [reminderEvents, setReminderEvents] = useState<string[]>([]);
  const [questions, setQuestions] = useState<LocalQuestion[]>([]);
  const [page, setPage] = useState("Eventos"),
    [selected, setSelected] = useState<string | null>(null),
    [tab, setTab] = useState("Información");
  const [query, setQuery] = useState(""),
    [menu, setMenu] = useState(false),
    [favorites, setFavorites] = useState<string[]>([]),
    [saved, setSaved] = useState<string[]>([]);
  const [registrations, setRegistrations] =
      useState<Registration[]>(initialRegistrations),
    [signup, setSignup] = useState<string | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [confirmation, setConfirmation] = useState("");
  const [network, setNetwork] = useState<{ name: string; role: string } | null>(
      null,
    ),
    [contacts, setContacts] = useState<string[]>([]);
  const signupTrigger = useRef<HTMLElement | null>(null);
  const busyRef = useRef(false);
  busyRef.current = busy;
  useEffect(() => {
    if (!signup) return;
    const previous = signupTrigger.current;
    const dialog = document.querySelector<HTMLElement>(".p-modal");
    dialog?.querySelector<HTMLInputElement>("input")?.focus();
    const keyboard = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busyRef.current) {
        setSignup(null);
        return;
      }
      if (e.key !== "Tab" || !dialog) return;
      const focusable = [
        ...dialog.querySelectorAll<HTMLElement>(
          "button:not(:disabled),input:not(:disabled),a[href]",
        ),
      ];
      const first = focusable[0],
        last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", keyboard);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener("keydown", keyboard);
      if (previous?.isConnected) previous.focus();
      else document.querySelector<HTMLButtonElement>(".p-logo")?.focus();
    };
  }, [signup]);
  const event = events.find((e) => e.id === selected),
    next = events[0];
  const toggle = (values: string[], key: string) =>
    values.includes(key) ? values.filter((v) => v !== key) : [...values, key];
  const open = (id: string) => {
    setSelected(id);
    setTab("Información");
    setPage("Detalle");
    setConfirmation("");
    window.scrollTo({ top: 0 });
  };
  const go = (target: string) => {
    setPage(target);
    setSelected(null);
    setMenu(false);
    setConfirmation("");
    window.scrollTo({ top: 0 });
  };
  async function register(form: HTMLFormElement) {
    const target = events.find((e) => e.id === signup);
    if (!target) return;
    if (registrations.some((r) => r.eventId === target.id)) {
      setError("Ya tienes una acreditación de ejemplo para este evento.");
      return;
    }
    if (target.registrations >= target.capacity) {
      setError("Este evento no tiene plazas disponibles en la demostración.");
      return;
    }
    const data = new FormData(form);
    const name = String(data.get("name")).trim(),
      email = String(data.get("email")).trim().toLowerCase();
    if (!name) {
      setError("Escribe un nombre de ejemplo.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const token = "DAVPLUS-DEMO:NO-VALIDO:" + crypto.randomUUID();
      const qr = await QRCode.toDataURL(token, {
        width: 280,
        margin: 4,
        errorCorrectionLevel: "M",
        color: { dark: "#111111", light: "#ffffff" },
      });
      const newRegistration = { eventId: target.id, name, email, qr };
      const registrationError = onRegister?.(newRegistration);
      if (registrationError) {
        setError(registrationError);
        return;
      }
      setRegistrations((current) => [
        ...current,
        { eventId: target.id, name, email, qr },
      ]);
      setSignup(null);
      setPage("Mis acreditaciones");
      setSelected(null);
      setConfirmation(
        "Inscripción de ejemplo completada. Tu QR de demostración ya está disponible. No se ha enviado ningún correo.",
      );
      window.scrollTo({ top: 0 });
    } catch {
      setError("No se pudo generar el QR de ejemplo. Vuelve a intentarlo.");
    } finally {
      setBusy(false);
    }
  }
  function registrationButton(e: ParticipantEvent) {
    return registrations.some((r) => r.eventId === e.id) ? (
      <button className="p-primary" onClick={() => go("Mis acreditaciones")}>
        <Ticket size={17} />
        Ver mi acreditación
      </button>
    ) : (
      <button
        className="p-primary"
        disabled={e.registrations >= e.capacity}
        onClick={() => {
          signupTrigger.current = document.activeElement as HTMLElement;
          setSignup(e.id);
          setError("");
        }}
      >
        {e.registrations >= e.capacity ? "Aforo completo" : "Inscribirme"}
        <ArrowRight size={17} />
      </button>
    );
  }
  const theme = (e: ParticipantEvent) =>
    ({
      "--p-event": e.brand.accent,
      "--p-on-event": readableText(e.brand.accent),
      "--p-event-bg": e.brand.background,
      "--p-on-bg": readableText(e.brand.background),
      "--p-font":
        e.brand.font === "serif" ? "Georgia, serif" : "Inter, sans-serif",
    }) as CSSProperties;
  return (
    <div className="participant">
      <header className="p-header">
        <div className="p-header-inner">
          <button
            className="p-logo"
            onClick={() => go("Eventos")}
            aria-label="DAV+ · Eventos para participantes"
          >
            <img src="/brand/dav-plus-logo.jpg" alt="DAV+" />
            <span>Encuentros</span>
          </button>
          <button className="p-switch" onClick={onExit}>
            <ArrowLeft size={15} />
            Cambiar recorrido
          </button>
        </div>
        <div className="p-nav-wrap">
          <button
            className="p-mobile-menu"
            aria-expanded={menu}
            onClick={() => setMenu(!menu)}
          >
            <Menu size={19} />
            Menú
          </button>
          <nav
            className={menu ? "p-nav open" : "p-nav"}
            aria-label="Navegación de participantes"
          >
            {items.map(({ name, icon: Icon }) => (
              <button
                key={name}
                className={
                  page === name || (page === "Detalle" && name === "Eventos")
                    ? "active"
                    : ""
                }
                onClick={() => go(name)}
              >
                <Icon size={17} />
                {name}
                {name === "Mis acreditaciones" && registrations.length > 0 && (
                  <span>{registrations.length}</span>
                )}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <main className="p-main">
        <div className="p-demo-note">
          Demostración con datos ficticios · Los cambios se reinician al
          recargar. No hay inscripciones, mensajes ni accesos reales.
        </div>
        {confirmation && (
          <div className="p-success" role="status">
            <Check size={18} />
            {confirmation}
          </div>
        )}
        {page === "Eventos" && (
          <>
            <section className="p-welcome">
              <div>
                <span className="p-kicker">Tu próxima experiencia DAV+</span>
                <h1>
                  Ven por las ideas.
                  <br />
                  Quédate por las conexiones.
                </h1>
                <p>
                  Descubre lo que viene, encuentra tu sitio y comparte el
                  encuentro con personas que tienen mucho que aportar.
                </p>
              </div>
              <div className="p-welcome-note">
                <span>
                  <CalendarDays size={22} />
                </span>
                <strong>Tu encuentro, a tu manera.</strong>
                <p>Eventos, agenda y acreditaciones siempre a mano.</p>
              </div>
            </section>
            {next && (
              <section className="p-featured" style={theme(next)}>
                <div className="p-featured-copy">
                  <span className="p-tag">Próximo encuentro · Ejemplo</span>
                  <h2>{next.name}</h2>
                  <p>{next.brand.description}</p>
                  <div className="p-meta">
                    <span>
                      <CalendarDays size={16} />
                      {dateLabel(next.date)}
                    </span>
                    <span>
                      <Clock3 size={16} />
                      {next.sessions[0]?.time || "Horario por confirmar"}
                    </span>
                    <span>
                      <MapPin size={16} />
                      {next.place}
                    </span>
                  </div>
                  <div className="p-actions">
                    <button className="p-primary" onClick={() => open(next.id)}>
                      Descubrir evento <ArrowUpRight size={17} />
                    </button>
                    {registrationButton(next)}
                  </div>
                </div>
                <div className="p-featured-art" aria-hidden="true">
                  <span className="p-art-orbit" />
                  <div className="p-art-ticket">
                    <Ticket size={28} />
                    <small>DAV+ · Encuentros</small>
                    <strong>
                      Tu próxima
                      <br />
                      gran conexión.
                    </strong>
                    <span>Aprender. Compartir. Participar.</span>
                  </div>
                </div>
              </section>
            )}
            <section className="p-discover">
              <div className="p-section-heading">
                <div>
                  <h2>Encuentra tu próximo evento</h2>
                  <p>Solo los eventos publicados aparecen aquí.</p>
                </div>
                <label className="p-search">
                  <Search size={17} />
                  <input
                    aria-label="Buscar eventos para participantes"
                    placeholder="Buscar por nombre o lugar"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
              </div>
              <div className="p-event-grid">
                {events
                  .filter((e) =>
                    (e.name + " " + e.place)
                      .toLocaleLowerCase("es")
                      .includes(query.toLocaleLowerCase("es")),
                  )
                  .map((e) => (
                    <article
                      className="p-event-card"
                      key={e.id}
                      style={theme(e)}
                    >
                      <div className="p-card-art">
                        {e.brand.cover ? (
                          <img src={e.brand.cover} alt="" />
                        ) : (
                          <CalendarDays size={52} strokeWidth={1} />
                        )}
                        <button
                          aria-label={
                            (favorites.includes(e.id)
                              ? "Quitar de favoritos: "
                              : "Guardar evento: ") + e.name
                          }
                          aria-pressed={favorites.includes(e.id)}
                          onClick={() => setFavorites(toggle(favorites, e.id))}
                        >
                          <Heart
                            size={20}
                            fill={
                              favorites.includes(e.id) ? "currentColor" : "none"
                            }
                          />
                        </button>
                      </div>
                      <div className="p-card-content">
                        <span className="p-card-date">{dateLabel(e.date)}</span>
                        <h3>{e.name}</h3>
                        <p>
                          <Clock3 size={15} />
                          {e.sessions[0]?.time || "Horario por confirmar"}
                        </p>
                        <p>
                          <MapPin size={15} />
                          {e.place}
                          {e.room ? " · " + e.room : ""}
                        </p>
                        <button
                          className="p-text-button"
                          onClick={() => open(e.id)}
                        >
                          Ver evento y programa <ArrowUpRight size={16} />
                        </button>
                      </div>
                    </article>
                  ))}
              </div>
              {!events.some((e) =>
                (e.name + " " + e.place)
                  .toLowerCase()
                  .includes(query.toLowerCase()),
              ) && (
                <div className="p-empty">
                  <Search size={32} />
                  <h3>No hay eventos con esa búsqueda</h3>
                  <p>Prueba otro nombre o lugar.</p>
                </div>
              )}
            </section>
            <div className="p-explore-grid">
              <button onClick={() => go("Mi agenda")}>
                <Bookmark size={23} />
                <h3>Tu agenda personal</h3>
                <p>Guarda los eventos y sesiones que más te interesan.</p>
                <ArrowUpRight size={18} />
              </button>
              <button onClick={() => go("Networking")}>
                <Users size={23} />
                <h3>Conecta con otras personas</h3>
                <p>
                  Participa de forma voluntaria y guarda contactos de ejemplo.
                </p>
                <ArrowUpRight size={18} />
              </button>
              <button onClick={() => go("Galería")}>
                <ImageIcon size={23} />
                <h3>Lo que nos llevamos</h3>
                <p>Un espacio para los recuerdos de cada encuentro.</p>
                <ArrowUpRight size={18} />
              </button>
            </div>
          </>
        )}
        {page === "Detalle" && event && (
          <>
            <button
              className="p-text-button p-back"
              onClick={() => go("Eventos")}
            >
              <ArrowLeft size={16} />
              Todos los eventos
            </button>
            <section className="p-event-heading" style={theme(event)}>
              {event.brand.logo && (
                <img
                  className="p-event-logo"
                  src={event.brand.logo}
                  alt={"Logotipo de " + event.name}
                />
              )}
              <span className="p-kicker">
                Encuentro DAV+ · Datos de ejemplo
              </span>
              <h1>{event.name}</h1>
              <div className="p-meta">
                <span>
                  <CalendarDays size={16} />
                  {dateLabel(event.date)}
                </span>
                <span>
                  <Clock3 size={16} />
                  {event.sessions[0]?.time || "Horario por confirmar"}
                </span>
                <span>
                  <MapPin size={16} />
                  {event.place}
                  {event.room ? " · " + event.room : ""}
                </span>
              </div>
            </section>
            <div className="p-detail-layout">
              <div>
                <div
                  className="p-detail-tabs"
                  role="group"
                  aria-label="Información del evento"
                >
                  {[
                    "Información",
                    "Programa",
                    "Ponentes",
                    "Avisos",
                    "Preguntas",
                    "Materiales",
                  ].map((t) => (
                    <button
                      className={tab === t ? "active" : ""}
                      aria-pressed={tab === t}
                      key={t}
                      onClick={() => setTab(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                {tab === "Información" && (
                  <section className="p-white-section">
                    <h2>Un encuentro para abrir perspectivas</h2>
                    <p>{event.brand.description}</p>
                    <h3>Qué encontrarás</h3>
                    <p>
                      Ponencias para aprender, mesas redondas para contrastar
                      ideas y entrevistas grupales para dar voz a las personas
                      asistentes.
                    </p>
                    <div className="p-format-list">
                      <span>Ponencias</span>
                      <span>Mesas redondas</span>
                      <span>Participación de oyentes</span>
                    </div>
                    <h3>Antes de venir</h3>
                    <p>
                      Consulta el programa y presenta tu acreditación en el
                      punto de recepción. En la versión real, el personal la
                      asociará a tu pulsera.
                    </p>
                    <p className="p-fine">
                      Las condiciones, el horario de apertura y la información
                      de accesibilidad se confirmarán por la organización.
                    </p>
                  </section>
                )}
                {tab === "Programa" && (
                  <section className="p-white-section">
                    <h2>El programa, a tu ritmo</h2>
                    <p>
                      Sesiones ilustrativas. Guarda tus favoritas en Mi agenda;
                      guardarlas no reserva una plaza.
                    </p>
                    {event.sessions.length ? (
                      event.sessions.map((s) => (
                        <article
                          className="p-session"
                          key={sessionKey(event, s)}
                        >
                          <time>{s.time}</time>
                          <div>
                            <span>{s.format}</span>
                            <h3>{s.title}</h3>
                            <p>
                              <MapPin size={13} />
                              {event.room || "Sala por confirmar"}
                            </p>
                          </div>
                          <button
                            aria-label={
                              (saved.includes(sessionKey(event, s))
                                ? "Quitar de mi agenda: "
                                : "Añadir a mi agenda: ") + s.title
                            }
                            aria-pressed={saved.includes(sessionKey(event, s))}
                            onClick={() =>
                              setSaved(toggle(saved, sessionKey(event, s)))
                            }
                          >
                            <Bookmark
                              size={19}
                              fill={
                                saved.includes(sessionKey(event, s))
                                  ? "currentColor"
                                  : "none"
                              }
                            />
                          </button>
                        </article>
                      ))
                    ) : (
                      <div className="p-empty">
                        <Clock3 size={30} />
                        <h3>Programa por confirmar</h3>
                        <p>
                          La organización publicará aquí los horarios y las
                          sesiones.
                        </p>
                      </div>
                    )}
                  </section>
                )}
                {tab === "Ponentes" && (
                  <section className="p-white-section">
                    <h2>Quién estará en la conversación</h2>
                    <p>
                      Perfiles ficticios para mostrar el diseño. Las personas
                      participantes definitivas están por confirmar.
                    </p>
                    {event.id === "encuentro" ? (
                      <div className="p-speaker-list">
                        {speakers.map((s) => (
                          <article className="p-speaker" key={s.name}>
                            <div
                              className="p-avatar"
                              style={{ background: s.color }}
                            >
                              {s.initials}
                            </div>
                            <div>
                              <h3>{s.name}</h3>
                              <strong>{s.role}</strong>
                              <p>{s.bio}</p>
                              <span>{s.topic}</span>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <div className="p-empty">
                        <Users size={30} />
                        <h3>Ponentes por confirmar</h3>
                      </div>
                    )}
                  </section>
                )}
                {["Avisos", "Preguntas", "Materiales"].includes(tab) && (
                  <ParticipantExtras
                    key={event.id + tab}
                    event={event}
                    tab={tab}
                    questions={questions}
                    subscribed={reminderEvents.includes(event.id)}
                    onReminderToggle={() =>
                      setReminderEvents(toggle(reminderEvents, event.id))
                    }
                    onQuestion={(question) =>
                      setQuestions((current) => [...current, question])
                    }
                  />
                )}
              </div>
              <aside className="p-registration-card">
                <Ticket size={27} />
                <h2>Tu sitio en el encuentro</h2>
                <p>Entrada general · Sin pago en esta demostración.</p>
                {registrationButton(event)}
                <button
                  className="p-secondary"
                  onClick={() =>
                    downloadText(
                      eventCalendar(event),
                      "evento-" + event.id + ".ics",
                      "text/calendar;charset=utf-8",
                    )
                  }
                >
                  <CalendarDays size={17} />
                  Añadir fecha al calendario
                </button>
                <p className="p-fine">
                  Archivo ICS de día completo; el horario inicial figura en la
                  descripción, sin inventar la duración.
                </p>
                <button
                  className="p-secondary"
                  aria-pressed={favorites.includes(event.id)}
                  onClick={() => setFavorites(toggle(favorites, event.id))}
                >
                  <Heart
                    size={17}
                    fill={
                      favorites.includes(event.id) ? "currentColor" : "none"
                    }
                  />
                  {favorites.includes(event.id)
                    ? "Evento guardado"
                    : "Guardar evento"}
                </button>
                <div className="p-registration-info">
                  <Check size={16} />
                  <span>Inscripción y QR de ejemplo en este dispositivo.</span>
                </div>
                <p className="p-fine">
                  No se envían correos ni se reservan plazas reales. No
                  necesitas inscribirte para consultar el programa.
                </p>
              </aside>
            </div>
          </>
        )}
        {page === "Mi agenda" && (
          <>
            <div className="p-page-heading">
              <span className="p-kicker">Organiza tu experiencia</span>
              <h1>Tu agenda, tus intereses.</h1>
              <p>
                Eventos y sesiones que has guardado. No equivalen a una
                inscripción.
              </p>
            </div>
            <section className="p-white-section">
              <h2>Eventos guardados</h2>
              {events.filter((e) => favorites.includes(e.id)).length ? (
                events
                  .filter((e) => favorites.includes(e.id))
                  .map((e) => (
                    <div className="p-agenda-event" key={e.id}>
                      <CalendarDays size={22} />
                      <div>
                        <span>{dateLabel(e.date)}</span>
                        <h3>{e.name}</h3>
                        <p>{e.place}</p>
                      </div>
                      <button
                        className="p-secondary"
                        onClick={() => open(e.id)}
                      >
                        Ver evento
                      </button>
                    </div>
                  ))
              ) : (
                <div className="p-inline-empty">
                  <Heart size={22} />
                  <p>Guarda un evento con el corazón para encontrarlo aquí.</p>
                </div>
              )}
            </section>
            <section className="p-white-section">
              <h2>Mis sesiones</h2>
              {events.flatMap((e) =>
                e.sessions
                  .filter((s) => saved.includes(sessionKey(e, s)))
                  .map((s) => (
                    <article
                      className="p-agenda-session"
                      key={sessionKey(e, s)}
                    >
                      <div>
                        <span>
                          {dateLabel(e.date)} · {s.time}
                        </span>
                        <h3>{s.title}</h3>
                        <p>
                          {e.name} · {e.room || "Sala por confirmar"}
                        </p>
                      </div>
                      <button
                        className="p-text-button"
                        onClick={() =>
                          setSaved(toggle(saved, sessionKey(e, s)))
                        }
                      >
                        Quitar
                      </button>
                    </article>
                  )),
              )}
              {!saved.length && (
                <div className="p-inline-empty">
                  <Bookmark size={22} />
                  <p>
                    Abre el programa de un evento y guarda las sesiones que
                    quieras seguir.
                  </p>
                </div>
              )}
            </section>
          </>
        )}
        {page === "Mis acreditaciones" && (
          <>
            <div className="p-page-heading">
              <span className="p-kicker">Todo listo para el encuentro</span>
              <h1>Mis acreditaciones.</h1>
              <p>
                Tus inscripciones de ejemplo y sus códigos QR. No son válidos
                para acceder a un evento real.
              </p>
            </div>
            {!registrations.length ? (
              <div className="p-empty">
                <Ticket size={46} />
                <h2>Aún no tienes acreditaciones</h2>
                <p>
                  Explora los eventos e inscríbete en uno para probar cómo se
                  verá tu QR.
                </p>
                <button className="p-primary" onClick={() => go("Eventos")}>
                  Explorar eventos <ArrowRight size={16} />
                </button>
              </div>
            ) : (
              <div className="p-badge-grid">
                {registrations.map((r) => {
                  const e = events.find((ev) => ev.id === r.eventId)!;
                  return (
                    <article
                      className="p-digital-badge"
                      style={theme(e)}
                      key={r.eventId}
                    >
                      <div className="p-badge-head">
                        {e.brand.logo && (
                          <img src={e.brand.logo} alt="Logotipo del evento" />
                        )}
                        <span>Acreditación de demostración</span>
                        <h2>{e.name}</h2>
                      </div>
                      <div className="p-badge-body">
                        <h3>{r.name}</h3>
                        <p>Asistente · Entrada general</p>
                        <img
                          className="p-qr"
                          src={r.qr}
                          alt="QR de demostración, no válido para acceso"
                        />
                        <span className="p-invalid">No válido para acceso</span>
                        <p>
                          {dateLabel(e.date)}
                          <br />
                          {e.place}
                        </p>
                        <a
                          className="p-secondary"
                          href={r.qr}
                          download={"qr-demostracion-" + e.id + ".png"}
                        >
                          <Download size={16} />
                          Descargar QR de ejemplo
                        </a>
                        <p className="p-fine">
                          No contiene nombre ni correo. En producción, el
                          servidor emitirá y validará la acreditación.
                        </p>
                      </div>
                      <div className="p-badge-footer">
                        Organiza{" "}
                        <img src="/brand/dav-plus-logo.jpg" alt="DAV+" />
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
        {page === "Networking" && (
          <>
            <div className="p-page-heading">
              <span className="p-kicker">
                Las conversaciones también cuentan
              </span>
              <h1>Conecta con tu comunidad.</h1>
              <p>
                Un espacio voluntario para presentarte y guardar contactos. Sin
                mensajes ni publicación real en esta demostración.
              </p>
            </div>
            {!network ? (
              <section className="p-network-start">
                <div>
                  <Users size={38} />
                  <h2>Decide cómo quieres participar</h2>
                  <p>
                    Tu inscripción no te añade al directorio. En la versión
                    real, solo las personas que den su permiso compartirán un
                    perfil mínimo con asistentes del mismo evento.
                  </p>
                  <p className="p-fine">
                    Para probar esta vista utiliza un nombre ficticio. No se
                    solicita ni se publica tu correo.
                  </p>
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const d = new FormData(e.currentTarget);
                    setNetwork({
                      name: String(d.get("displayName")).trim(),
                      role: String(d.get("role")).trim(),
                    });
                  }}
                >
                  <label htmlFor="network-name">Nombre de ejemplo</label>
                  <input
                    id="network-name"
                    name="displayName"
                    pattern={String.raw`.*\S.*`}
                    title="Escribe un nombre de ejemplo que no esté vacío."
                    required
                    maxLength={70}
                    placeholder="Por ejemplo, Alex Demo"
                  />
                  <label htmlFor="network-role">Presentación breve</label>
                  <input
                    id="network-role"
                    name="role"
                    pattern={String.raw`.*\S.*`}
                    title="Escribe una presentación breve."
                    required
                    maxLength={120}
                    placeholder="Estudiante · Interés en finanzas"
                  />
                  <label className="p-checkbox">
                    <input type="checkbox" required />
                    Quiero activar mi perfil de ejemplo en este dispositivo.
                  </label>
                  <button className="p-primary" type="submit">
                    Explorar networking <ArrowRight size={17} />
                  </button>
                </form>
              </section>
            ) : (
              <>
                <div className="p-network-profile">
                  <div className="p-avatar">
                    {network.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <strong>{network.name}</strong>
                    <p>{network.role}</p>
                    <small>Perfil local · Solo visible para ti</small>
                  </div>
                  <button
                    className="p-text-button"
                    onClick={() => {
                      setNetwork(null);
                      setContacts([]);
                    }}
                  >
                    Desactivar perfil
                  </button>
                </div>
                <div className="p-section-heading">
                  <div>
                    <h2>Personas con intereses en común</h2>
                    <p>
                      Directorio ilustrativo del foro financiero · Todos los
                      perfiles son ficticios.
                    </p>
                  </div>
                  <span className="p-tag">
                    {contacts.length}{" "}
                    {contacts.length === 1
                      ? "contacto guardado"
                      : "contactos guardados"}
                  </span>
                </div>
                <div className="p-contact-grid">
                  {demoContacts.map((c) => (
                    <article className="p-contact" key={c.id}>
                      <div className="p-avatar">{c.initials}</div>
                      <h3>{c.name}</h3>
                      <p>{c.role}</p>
                      <span>{c.interest}</span>
                      <button
                        className={
                          contacts.includes(c.id) ? "p-secondary" : "p-primary"
                        }
                        aria-pressed={contacts.includes(c.id)}
                        onClick={() => setContacts(toggle(contacts, c.id))}
                      >
                        {contacts.includes(c.id) ? (
                          <Check size={16} />
                        ) : (
                          <Users size={16} />
                        )}{" "}
                        {contacts.includes(c.id)
                          ? "Contacto guardado"
                          : "Guardar contacto"}
                      </button>
                    </article>
                  ))}
                </div>
                <p className="p-fine">
                  Guardar no envía una invitación ni comparte datos con otra
                  persona. Al desactivar tu perfil se borran tus contactos
                  locales.
                </p>
              </>
            )}
          </>
        )}
        {page === "Galería" && (
          <>
            <div className="p-page-heading">
              <span className="p-kicker">Lo vivido se queda con nosotros</span>
              <h1>Encuentros para recordar.</h1>
              <p>
                Un lugar para volver a las ideas, los momentos y las personas de
                cada evento.
              </p>
            </div>
            <section className="p-gallery-empty">
              <div className="p-gallery-art" aria-hidden="true">
                <div>
                  <ImageIcon size={42} />
                </div>
                <div>
                  <Users size={42} />
                </div>
                <div>
                  <CalendarDays size={42} />
                </div>
              </div>
              <h2>Las próximas historias empiezan aquí</h2>
              <p>
                Todavía no hay fotografías publicadas. Después de cada evento,
                la organización podrá compartir una selección autorizada de
                imágenes.
              </p>
              <span className="p-tag">
                Galería preparada · Sin fotos reales
              </span>
              <p className="p-fine">
                La publicación y la gestión de permisos de imagen se
                incorporarán en una fase posterior.
              </p>
              <button className="p-primary" onClick={() => go("Eventos")}>
                Descubrir próximos eventos <ArrowRight size={17} />
              </button>
            </section>
          </>
        )}
        <footer className="p-footer">
          <img src="/brand/dav-plus-logo.jpg" alt="DAV+" />
          <span>Aprender, conectar y compartir.</span>
          <button className="p-text-button" onClick={onExit}>
            Cambiar recorrido
          </button>
        </footer>
      </main>
      {signup && (
        <div className="p-modal-backdrop">
          <section
            className="p-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="signup-title"
          >
            <button
              className="p-modal-close"
              aria-label="Cerrar inscripción"
              disabled={busy}
              onClick={() => setSignup(null)}
            >
              <X size={21} />
            </button>
            <span className="p-kicker">Tu próxima experiencia</span>
            <h2 id="signup-title">Inscripción de ejemplo</h2>
            <p>{events.find((e) => e.id === signup)?.name}</p>
            <div className="p-demo-note">
              No reserva una plaza real ni envía correo. Usa datos ficticios.
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void register(e.currentTarget);
              }}
            >
              <label htmlFor="signup-name">Nombre de ejemplo</label>
              <input
                id="signup-name"
                name="name"
                autoFocus
                required
                maxLength={100}
                autoComplete="off"
                placeholder="Alex Demo"
              />
              <label htmlFor="signup-email">Correo de ejemplo</label>
              <div className="p-input-icon">
                <Mail size={17} />
                <input
                  id="signup-email"
                  name="email"
                  required
                  type="email"
                  autoComplete="off"
                  maxLength={200}
                  placeholder="alex@example.test"
                />
              </div>
              <label className="p-checkbox">
                <input type="checkbox" required />
                Entiendo que es una demostración y que el QR no sirve para
                acceder a eventos reales.
              </label>
              {error && (
                <p role="alert" className="p-error">
                  {error}
                </p>
              )}
              <button className="p-primary" type="submit" disabled={busy}>
                {busy
                  ? "Generando acreditación…"
                  : "Crear inscripción de ejemplo"}
                <Ticket size={17} />
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
