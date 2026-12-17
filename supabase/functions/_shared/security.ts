export const encoder = new TextEncoder();
export const uuid = (value: unknown): string => {
  if (
    typeof value !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value,
    )
  )
    throw new Error("invalid_id");
  return value;
};
export const text = (value: unknown, max = 10000): string => {
  if (typeof value !== "string" || value.length > max)
    throw new Error("invalid_input");
  return value;
};
export async function hash(value: string) {
  return [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", encoder.encode(value)),
    ),
  ]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
}
const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
export function randomToken() {
  return base64url(crypto.getRandomValues(new Uint8Array(32)));
}
export async function digitalCode(
  registration: string,
  version: number,
  secret: string,
) {
  if (secret.length < 32) throw new Error("credential_key_missing");
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(`DAV1:digital:${registration}:${version}`),
  );
  return "DAV1:D:" + base64url(new Uint8Array(signature));
}
export function checkCode(value: unknown) {
  const code = text(value, 64);
  if (!/^DAV1:[DW]:[A-Za-z0-9_-]{43}$/.test(code))
    throw new Error("invalid_qr");
  return code;
}
export async function readText(
  req: Request,
  max = 300000,
): Promise<string> {
  const reader = req.body?.getReader();
  if (!reader) throw new Error("invalid_body");
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > max) {
      await reader.cancel();
      throw new Error("payload_too_large");
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    all.set(chunk, offset);
    offset += chunk.length;
  }
  return new TextDecoder("utf-8", {fatal:true}).decode(all);
}
export async function readJson(req:Request,max=300000):Promise<Record<string,unknown>> {
 const result=JSON.parse(await readText(req,max));
 if(!result||Array.isArray(result)||typeof result!=='object')throw new Error('invalid_body');
 return result;
}
export function corsHeaders(origin: string | null, allowed: string) {
  const origins = allowed
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (origin && !origins.includes(origin)) throw new Error("origin_forbidden");
  return {
    "Access-Control-Allow-Origin": origin || origins[0] || "",
    "Access-Control-Allow-Headers":
      "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}
export function json(
  data: unknown,
  status = 200,
  headers: Record<string, string> = {},
) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
}
export function render(template: string, values: Record<string, string>) {
  return template.replace(
    /{{\s*(nombre|evento|fecha|lugar)\s*}}/g,
    (_, key: string) => values[key] || "",
  );
}
export function validateTemplate(subject: string, body: string) {
  if (
    !subject.trim() ||
    subject.length > 200 ||
    /[\r\n]/.test(subject) ||
    !body.trim() ||
    body.length > 10000
  )
    throw new Error("invalid_message");
  const full = subject + "\n" + body;
  const rest = full.replace(/{{([\s\S]*?)}}/g, "");
  if (rest.includes("{{") || rest.includes("}}"))
    throw new Error("invalid_template");
  for (const m of full.matchAll(/{{([\s\S]*?)}}/g))
    if (!["nombre", "evento", "fecha", "lugar"].includes(m[1].trim()))
      throw new Error("invalid_template");
}
