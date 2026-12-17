import { useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  MapPin,
  Users,
  ScanLine,
  Palette,
  Clock3,
  BarChart3,
  ClipboardList,
  History,
  Mail,
} from "lucide-react";
export type Session = { time: string; format: string; title: string };
type DetailEvent = {
  id: string;
  name: string;
  date: string;
  place: string;
  capacity: number;
  registrations: number;
  status: string;
  sessions: Session[];
};
export default function EventDetail({
  event,
  onBack,
  onOpen,
}: {
  event: DetailEvent;
  onBack: () => void;
  onOpen: (page: string) => void;
}) {
  const [tab, setTab] = useState("Resumen");
  return (
    <div className="event-detail">
      <button className="back-link" onClick={onBack}>
        <ArrowLeft size={16} />
        Todos los eventos
      </button>
      <div className="event-context">
        <div>
          <span
            className={
              event.status === "Publicado" ? "status published" : "status"
            }
          >
            {event.status}
          </span>
          <p>
            <CalendarDays size={16} />
            {new Date(event.date + "T12:00:00").toLocaleDateString("es", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </p>
          <p>
            <MapPin size={16} />
            {event.place}
          </p>
        </div>
        <div className="event-context-count">
          <strong>
            {event.registrations}
            <span> / {event.capacity}</span>
          </strong>
          <span>Inscripciones de ejemplo</span>
        </div>
      </div>
      <div
        className="event-detail-tabs"
        role="group"
        aria-label="Secciones del evento"
      >
        {["Resumen", "Programa"].map((t) => (
          <button
            key={t}
            aria-pressed={tab === t}
            className={tab === t ? "active" : ""}
            onClick={() => setTab(t)}
          >
            {t === "Programa" ? (
              <Clock3 size={16} />
            ) : (
              <CalendarDays size={16} />
            )}{" "}
            {t}
            {t === "Programa" && <span>{event.sessions.length}</span>}
          </button>
        ))}
      </div>
      {tab === "Resumen" ? (
        <>
          <section className="event-management">
            <h2>Gestiona este evento</h2>
            <p className="muted">
              Las acciones se abren con este evento seleccionado.
            </p>
            <div className="management-grid">
              {[
                {
                  title: "Asistentes",
                  text: "Consulta el listado y exporta los datos de ejemplo.",
                  icon: Users,
                  page: "Asistentes",
                },
                {
                  title: "Identidad visual",
                  text: "Prepara la web, la acreditación y el correo del evento.",
                  icon: Palette,
                  page: "Identidad del evento",
                },
                {
                  title: "Control de acceso",
                  text: "Consulta la vista de puerta y la ocupación de ejemplo.",
                  icon: ScanLine,
                  page: "Control de acceso",
                },
                {
                  title: "Estadísticas",
                  text: "Consulta asistencia y distribución de participantes.",
                  icon: BarChart3,
                  page: "Estadísticas",
                },
                {
                  title: "Equipo y tareas",
                  text: "Asigna responsables, puestos y turnos.",
                  icon: ClipboardList,
                  page: "Equipo y tareas",
                },
                {
                  title: "Correos del evento",
                  text: "Prepara mensajes pre y post evento y revisa destinatarios.",
                  icon: Mail,
                  page: "Correos del evento",
                },
                {
                  title: "Registros",
                  text: "Revisa movimientos de ejemplo y actividad local.",
                  icon: History,
                  page: "Registros",
                },
              ].map(({ title, text, icon: Icon, page }) => (
                <button
                  className="management-action"
                  key={page}
                  onClick={() => onOpen(page)}
                >
                  <Icon size={21} />
                  <strong>{title}</strong>
                  <span>{text}</span>
                  <ArrowUpRight size={17} className="action-arrow" />
                </button>
              ))}
            </div>
          </section>
          <section className="program-summary">
            <div>
              <h2>Programa del evento</h2>
              <p className="muted">
                {event.sessions.length
                  ? `${event.sessions.length} sesiones de ejemplo: ponencia, mesa redonda y entrevista grupal.`
                  : "Este evento todavía no tiene sesiones definidas."}
              </p>
            </div>
            <button className="secondary" onClick={() => setTab("Programa")}>
              Ver programa <ArrowUpRight size={16} />
            </button>
          </section>
        </>
      ) : (
        <section
          className="agenda-preview event-agenda"
          aria-labelledby="event-program-title"
        >
          <div className="section-bar">
            <h2 id="event-program-title">Programa del evento</h2>
            <span className="status">
              {event.sessions.length ? "Programa ilustrativo" : "Sin sesiones"}
            </span>
          </div>
          {event.sessions.length ? (
            <>
              <p className="muted">
                Horarios y contenidos de ejemplo, pendientes de confirmar.
                Pertenecen únicamente a este evento.
              </p>
              <div className="agenda-list">
                {event.sessions.map((session) => (
                  <article
                    className="agenda-row"
                    key={session.time + session.title}
                  >
                    <time>{session.time}</time>
                    <div>
                      <span className="session-format">{session.format}</span>
                      <h3>{session.title}</h3>
                    </div>
                  </article>
                ))}
              </div>
            </>
          ) : (
            <div className="program-empty">
              <CalendarDays size={35} />
              <h3>El programa está por preparar</h3>
              <p>
                Aquí aparecerán las sesiones de este evento. La edición y
                publicación del programa se incorporarán en una fase posterior.
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
