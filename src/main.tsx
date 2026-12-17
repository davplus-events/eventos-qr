import React, { lazy, Suspense } from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/inter/latin-700.css";
import "./styles.css";
const Root =
  import.meta.env.VITE_APP_MODE === "live"
    ? lazy(() => import("./live/LiveApp"))
    : App;
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Suspense fallback={<p role="status">Cargando DAV+…</p>}>
      <Root />
    </Suspense>
  </React.StrictMode>,
);
