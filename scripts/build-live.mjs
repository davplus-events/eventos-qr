import { build, loadEnv } from "vite";
const env = { ...loadEnv("live", process.cwd(), ""), ...process.env };
const url = env.VITE_SUPABASE_URL || "",
  key = env.VITE_SUPABASE_PUBLISHABLE_KEY || "";
if (
  !/^https:\/\//.test(url) &&
  !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(url)
)
  throw Error("Configura VITE_SUPABASE_URL (HTTPS, o localhost para pruebas).");
if (!key || key.startsWith("sb_secret_"))
  throw Error("Configura una clave publicable, nunca una clave secreta.");
if (key.startsWith("eyJ")) {
  const payload = JSON.parse(
    Buffer.from(key.split(".")[1], "base64url").toString(),
  );
  if (payload.role !== "anon")
    throw Error(
      "El frontend solo admite una clave legacy anon, no service_role.",
    );
} else if (!key.startsWith("sb_publishable_"))
  throw Error("La clave no tiene formato publicable.");
if (
  !/^https:\/\//.test(env.VITE_PRIVACY_URL || "") &&
  !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(
    env.VITE_PRIVACY_URL || "",
  )
)
  throw Error(
    "Configura VITE_PRIVACY_URL con la información de privacidad de la organización.",
  );
await build({
  mode: "live",
  define: { "import.meta.env.VITE_APP_MODE": JSON.stringify("live") },
});
