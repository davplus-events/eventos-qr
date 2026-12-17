import QRCode from "qrcode";
import { env, rpc } from "../_shared/server.ts";
import { digitalCode, hash, json, render } from "../_shared/security.ts";
Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const supplied =
    req.headers.get("authorization")?.replace(/^Bearer /i, "") || "";
  if (
    !supplied ||
    (await hash(supplied)) !== (await hash(env("MAIL_WORKER_SECRET")))
  )
    return json({ error: "forbidden" }, 403);
  try {
    const from = env("EMAIL_FROM"),
      appUrl = env("APP_URL"),
      key = env("RESEND_API_KEY");
    if (
      !/^https:\/\//.test(appUrl) &&
      !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(appUrl)
    )
      throw new Error("invalid_app_url");
    const items = await rpc("app_claim_mail", { p_limit: 10 });
    let accepted = 0,
      failed = 0;
    for (const item of items) {
      try {
        const r = item.registration,
          e = item.event,
          audience = item.audience;
        if (
          r.status !== "confirmed" ||
          (audience === "absent" && (!e.review_closed || r.stage !== 0)) ||
          (audience === "completed" && r.stage !== 4) ||
          (audience === "attended" && r.stage === 0)
        ) {
          await rpc("app_finish_mail", {
            p_id: item.id,
            p_status: "suppressed",
            p_provider: null,
            p_error: "no_longer_eligible",
          });
          continue;
        }
        const values = {
          nombre: r.name,
          evento: e.name,
          fecha: new Date(e.starts_at).toLocaleString("es", {
            timeZone: e.timezone,
          }),
          lugar: [e.place, e.room].filter(Boolean).join(" · "),
        };
        const message: Record<string, unknown> = {
          from,
          to: [r.email],
          subject:
            item.kind === "confirmation"
              ? `Tu inscripción en ${e.name}`
              : render(item.subject, values),
          text:
            item.kind === "confirmation"
              ? `Hola, ${r.name}:\n\nTu inscripción en ${e.name} está confirmada.\n${values.fecha}\n${values.lugar}\n\nAccede a ${appUrl} con este mismo correo para consultar tu acreditación.\n\nEquipo DAV+`
              : render(item.body, values),
        };
        if (item.kind === "confirmation" && item.credential_active) {
          const code = await digitalCode(
            r.id,
            item.credential_version,
            env("CREDENTIAL_HMAC_KEY"),
          );
          const data = await QRCode.toDataURL(code, { margin: 4, width: 320 });
          message.attachments = [
            { filename: "acreditacion.png", content: data.split(",")[1] },
          ];
        }
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + key,
            "Content-Type": "application/json",
            "Idempotency-Key": "davplus/" + item.id,
          },
          body: JSON.stringify(message),
          signal: AbortSignal.timeout(20000),
        });
        const body = await response.json();
        if (!response.ok) {
          await rpc("app_finish_mail", {
            p_id: item.id,
            p_status:
              response.status === 429 || response.status >= 500
                ? "retry"
                : "failed",
            p_provider: null,
            p_error: "provider_http_" + response.status,
          });
          failed++;
          continue;
        }
        await rpc("app_finish_mail", {
          p_id: item.id,
          p_status: "accepted",
          p_provider: body.id,
          p_error: null,
        });
        accepted++;
      } catch {
        await rpc("app_finish_mail", {
          p_id: item.id,
          p_status: "retry",
          p_provider: null,
          p_error: "transport_or_recording_error",
        });
        failed++;
      }
    }
    return json({ accepted, retry_or_failed: failed });
  } catch {
    return json({ error: "worker_configuration_or_database_error" }, 500);
  }
});
