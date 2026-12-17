import { Webhook } from "svix";
import { env, rpc } from "../_shared/server.ts";
import { json, readText } from "../_shared/security.ts";
Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  try {
    const length = Number(req.headers.get("content-length") || 0);
    if (length > 100000) return json({ error: "payload_too_large" }, 413);
    const payload = await readText(req,100000);
    if (new TextEncoder().encode(payload).length > 100000)
      return json({ error: "payload_too_large" }, 413);
    const id = req.headers.get("svix-id") || "",
      timestamp = req.headers.get("svix-timestamp") || "",
      signature = req.headers.get("svix-signature") || "";
    new Webhook(env("RESEND_WEBHOOK_SECRET")).verify(payload, {
      "svix-id": id,
      "svix-timestamp": timestamp,
      "svix-signature": signature,
    });
    const result = JSON.parse(payload) as {
      type: string;
      data: { email_id: string };
    };
    const status: Record<string, string> = {
      "email.delivered": "delivered",
      "email.bounced": "bounced",
      "email.complained": "complained",
    };
    if (status[result.type])
      await rpc("app_mail_webhook", {
        p_receipt: id,
        p_provider: result.data.email_id,
        p_type: status[result.type],
      });
    return json({ ok: true });
  } catch {
    return json({ error: "invalid_webhook" }, 400);
  }
});
