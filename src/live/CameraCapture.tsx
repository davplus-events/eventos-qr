import { useEffect, useRef, useState } from "react";
import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser";
export default function CameraCapture({
  onCode,
  onClose,
}: {
  onCode: (code: string) => void;
  onClose: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null),
    callback = useRef(onCode),
    [error, setError] = useState("");
  callback.current = onCode;
  useEffect(() => {
    let mounted = true,
      used = false;
    let controls: IScannerControls | undefined;
    const reader = new BrowserQRCodeReader();
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        "La cámara requiere HTTPS o localhost y un navegador compatible.",
      );
      return;
    }
    void reader
      .decodeFromConstraints(
        { video: { facingMode: { ideal: "environment" } }, audio: false },
        video.current!,
        (result) => {
          if (result && mounted && !used) {
            used = true;
            controls?.stop();
            callback.current(result.getText());
          }
        },
      )
      .then((c) => {
        controls = c;
        if (!mounted || used) c.stop();
      })
      .catch(() => {
        if (mounted)
          setError(
            "No se pudo abrir la cámara. Revisa los permisos del navegador.",
          );
      });
    return () => {
      mounted = false;
      controls?.stop();
      const stream = video.current?.srcObject;
      if (stream instanceof MediaStream)
        stream.getTracks().forEach((track) => track.stop());
    };
  }, []);
  return (
    <section className="live-camera">
      <video
        ref={video}
        muted
        playsInline
        aria-label="Vista de la cámara del lector QR"
      />
      {error && (
        <p role="alert" className="ops-error">
          {error}
        </p>
      )}
      <button className="secondary" onClick={onClose}>
        Cerrar cámara
      </button>
    </section>
  );
}
