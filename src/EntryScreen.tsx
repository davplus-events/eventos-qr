import { useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Users,
  ShieldCheck,
  Ticket,
  CalendarDays,
} from "lucide-react";
import "./participants.css";
export default function EntryScreen({
  onParticipants,
  onManagers,
}: {
  onParticipants: () => void;
  onManagers: () => void;
}) {
  const [manager, setManager] = useState(false),
    [code, setCode] = useState(""),
    [error, setError] = useState("");
  return (
    <div className="entry-screen">
      <header className="entry-header">
        <img src="/brand/dav-plus-logo.jpg" alt="DAV+" />
        <span>Eventos que nos conectan.</span>
      </header>
      <main className="entry-main">
        <section className="entry-intro">
          <span className="p-kicker">La experiencia empieza aquí</span>
          <h1>
            Encuentra tu lugar.
            <br />
            Vive el encuentro.
          </h1>
          <p>
            Ideas que inspiran, personas con las que conectar y experiencias
            para recordar. Todo en un mismo espacio.
          </p>
          <div className="entry-decoration" aria-hidden="true">
            <div className="entry-pass">
              <Ticket size={30} />
              <span>DAV+ · Eventos</span>
              <strong>
                El próximo paso
                <br />
                lo damos juntos.
              </strong>
              <div>
                <CalendarDays size={18} />
                Aprender. Conectar. Compartir.
              </div>
            </div>
            <div className="entry-bubble">
              <Users size={24} />
            </div>
          </div>
        </section>
        <section className="entry-options" aria-labelledby="entry-title">
          <span className="p-demo-tag">Demostración local</span>
          <h2 id="entry-title">
            {manager ? "Espacio de gestión" : "¿Cómo quieres entrar?"}
          </h2>
          <p>
            {manager
              ? "Prueba el recorrido del equipo organizador."
              : "Elige tu recorrido para comenzar."}
          </p>
          {manager ? (
            <>
              <button
                className="p-text-button"
                onClick={() => {
                  setManager(false);
                  setError("");
                }}
              >
                <ArrowLeft size={16} />
                Volver a las opciones
              </button>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (code.trim().toUpperCase() !== "DAV-DEMO") {
                    setError(
                      "Para esta demostración utiliza el código DAV-DEMO.",
                    );
                    return;
                  }
                  onManagers();
                }}
              >
                <label htmlFor="manager-code">Código de demostración</label>
                <input
                  id="manager-code"
                  autoFocus
                  autoComplete="off"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                  aria-describedby="demo-code-help"
                />
                <p id="demo-code-help" className="p-fine">
                  Código de prueba: <strong>DAV-DEMO</strong>. No es una
                  contraseña ni protege datos reales.
                </p>
                {error && (
                  <p role="alert" className="p-error">
                    {error}
                  </p>
                )}
                <button className="p-primary" type="submit">
                  Entrar en la demostración <ArrowRight size={17} />
                </button>
              </form>
              <div className="entry-security">
                <ShieldCheck size={20} />
                <p>
                  El acceso real requerirá inicio de sesión y una invitación de
                  gestión verificada por el servidor.
                </p>
              </div>
            </>
          ) : (
            <>
              <button className="entry-option" onClick={onParticipants}>
                <span className="entry-option-icon">
                  <Users size={25} />
                </span>
                <span>
                  <strong>Soy participante</strong>
                  <small>
                    Descubre eventos, inscríbete y prepara tu agenda.
                  </small>
                </span>
                <ArrowRight size={20} />
              </button>
              <button className="entry-option" onClick={() => setManager(true)}>
                <span className="entry-option-icon management">
                  <ShieldCheck size={25} />
                </span>
                <span>
                  <strong>Administración y gestión</strong>
                  <small>
                    Organiza eventos y coordina las acreditaciones y accesos.
                  </small>
                </span>
                <ArrowRight size={20} />
              </button>
              <p className="entry-footnote">
                Estás explorando una versión de prueba con datos ficticios. No
                introduzcas datos personales reales.
              </p>
            </>
          )}
        </section>
      </main>
      <footer className="entry-footer">
        DAV+ · Encuentros con algo que aportar.
      </footer>
    </div>
  );
}
