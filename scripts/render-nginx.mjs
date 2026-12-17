import { readFile, writeFile } from "node:fs/promises";
const value = process.env.VITE_SUPABASE_URL;
if (!value) throw Error("Falta VITE_SUPABASE_URL");
const url = new URL(value);
if (
  !["http:", "https:"].includes(url.protocol) ||
  url.username ||
  url.password ||
  url.search ||
  url.hash
)
  throw Error("URL de Supabase inválida.");
const origin = url.origin,
  ws = origin.replace(/^http/, "ws");
const template = await readFile("deploy/nginx.conf.template", "utf8");
await writeFile(
  process.argv[2] || "/tmp/davplus-nginx.conf",
  template
    .replaceAll("__SUPABASE_HTTP__", origin)
    .replaceAll("__SUPABASE_WS__", ws),
);
