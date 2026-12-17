import { lazy, Suspense, useRef, useState } from "react";
import { ScanLine, RefreshCw } from "lucide-react";
const CameraCapture=lazy(()=>import("./CameraCapture"));
import { api, type LiveEvent } from "./client";
const modes = [
  ["entry", "Entrada"],
  ["break_exit", "Salida al descanso"],
  ["break_return", "Vuelta del descanso"],
  ["final_exit", "Salida final"],
];
const results: Record<string, string> = {
  allowed: "Fichaje autorizado y registrado",
  invalid_or_revoked: "Código inválido, bloqueado o de otro evento",
  cancelled: "Inscripción anulada",
  event_closed: "El evento no admite fichajes",
  completed: "La persona ya completó los cuatro fichajes",
  unexpected_stage: "Este movimiento no corresponde al paso actual",
  capacity_reached: "No queda aforo disponible para entrar",
};
export default function LiveScanner({
  event,
  onRefresh,
}: {
  event: LiveEvent;
  onRefresh: () => void;
}) {
  const [code, setCode] = useState(""),
    [mode, setMode] = useState("entry"),
    [camera, setCamera] = useState(false),
    [busy, setBusy] = useState(false),
    [finished, setFinished] = useState(false),
    [error, setError] = useState(""),
    [result, setResult] = useState<{
      result: string;
      name?: string;
      stage: number;
      inside: number;
      next_action?: string;
    } | null>(null);
  const request = useRef<{ payload: string; id: string } | null>(null);
  function reset() {
    setCode("");
    setFinished(false);
    setResult(null);
    setError("");
    request.current = null;
  }
  return (
    <section className="ops-section">
      <h2>Fichajes · {event.name}</h2>
      <p>
        Elige el movimiento de este puesto, lee el QR y confirma. La cámara se
        detiene tras cada lectura.
      </p>
      <label className="live-field">
        Movimiento
        <select
          value={mode}
          onChange={(e) => {
            setMode(e.target.value);
            reset();
          }}
        >
          {modes.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div className="ops-form-actions">
        <button
          className="primary"
          disabled={busy || camera}
          onClick={() => {
            reset();
            setCamera(true);
          }}
        >
          <ScanLine size={18} />
          Leer QR con cámara
        </button>
        <button className="secondary" disabled={busy} onClick={reset}>
          <RefreshCw size={17} />
          Nueva operación
        </button>
      </div>
      {camera && (
        <Suspense fallback={<p role="status">Abriendo cámara…</p>}><CameraCapture
          onClose={() => setCamera(false)}
          onCode={(value) => {
            setCode(value);
            setCamera(false);
          }}
        /></Suspense>
      )}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy || finished) return;
          setBusy(true);
          setError("");
          const payload = event.id + ":" + mode + ":" + code;
          request.current =
            request.current?.payload === payload
              ? request.current
              : { payload, id: crypto.randomUUID() };
          try {
            const response = await api<NonNullable<typeof result>>("scan", {
              event_id: event.id,
              code,
              punch: mode,
              request_id: request.current.id,
            });
            setResult(response);
            setFinished(true);
            onRefresh();
          } catch (issue) {
            setError((issue as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="live-field">
          Código leído o introducido manualmente
          <input
            required
            maxLength={64}
            value={code}
            autoComplete="off"
            onChange={(e) => {
              setCode(e.target.value);
              setFinished(false);
              setResult(null);
              request.current = null;
            }}
          />
        </label>
        <button
          className="primary"
          disabled={busy || finished || !code}
          type="submit"
        >
          {busy
            ? "Validando con el servidor…"
            : "Validar " + modes.find((m) => m[0] === mode)?.[1].toLowerCase()}
        </button>
      </form>
      {error && (
        <p role="alert" className="ops-error">
          {error} Si se perdió la respuesta, reintenta sin cambiar el código ni
          el movimiento.
        </p>
      )}
      {result && (
        <div
          role="status"
          className={result.result === "allowed" ? "punch-notice" : "ops-error"}
        >
          <div>
            <strong>{results[result.result] || result.result}</strong>
            {result.name && (
              <p>
                {result.name} · {result.stage}/4 fichajes
              </p>
            )}
            <p>
              {result.inside} personas dentro.{" "}
              {result.next_action &&
                "Siguiente paso: " +
                  modes.find((m) => m[0] === result.next_action)?.[1]}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
