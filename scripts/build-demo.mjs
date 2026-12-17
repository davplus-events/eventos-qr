import { build } from "vite";
await build({
  mode: "demo",
  define: { "import.meta.env.VITE_APP_MODE": JSON.stringify("demo") },
});
