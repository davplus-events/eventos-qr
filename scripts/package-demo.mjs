import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, ".demo-release", "site");
const dist = path.join(root, "dist");
const headers = [
  { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Content-Security-Policy",
    value:
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  },
];
async function inspect(dir) {
  for (const item of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, item.name);
    if (item.isDirectory()) {
      await inspect(file);
      continue;
    }
    if (/\.map$|^\.env|\.ts$|\.tsx$/.test(item.name))
      throw Error("Archivo no publicable en la compilación: " + item.name);
    if (/\.(js|html|css)$/.test(item.name)) {
      const text = await readFile(file, "utf8");
      if (/sb_secret_[a-zA-Z0-9_-]+|re_[a-zA-Z0-9]{24,}/.test(text))
        throw Error("Posible secreto en la compilación: " + item.name);
    }
  }
}
await inspect(dist);
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(dist, output, { recursive: true });
await writeFile(
  path.join(output, "vercel.json"),
  JSON.stringify(
    { framework: null, headers: [{ source: "/(.*)", headers }] },
    null,
    2,
  ) + "\n",
);
await writeFile(
  path.join(output, "robots.txt"),
  "User-agent: *\nDisallow: /\n",
);
await writeFile(
  path.join(root, ".demo-release", "LEEME.txt"),
  "DAV+ · Demostración web estática\n\nLa carpeta site contiene únicamente la web compilada y configuración de Vercel.\nNo incluye código fuente, documentación privada, archivos .env ni credenciales.\n\nEsta demo usa datos ficticios en memoria. DAV-DEMO solo sirve para navegar por el recorrido de gestores; no es autenticación. No introducir datos reales.\n\nLa publicación externa requiere autorización del usuario. Aún no se ha creado ni publicado un proyecto remoto con este paquete.\n",
);
console.log(
  "Paquete estático preparado en .demo-release/site. No se ha publicado.",
);
