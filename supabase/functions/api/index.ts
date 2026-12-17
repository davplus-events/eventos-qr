import { adminClient, env, rpc } from "../_shared/server.ts";
import {
  checkCode,
  corsHeaders,
  digitalCode,
  hash,
  json,
  randomToken,
  readJson,
  text,
  uuid,
  validateTemplate,
} from "../_shared/security.ts";
const actions = [
  "register",
  "credential",
  "scan",
  "save-event",
  "save-ticket",
  "review",
  "cancel",
  "bands",
  "bind",
  "replace-band",
  "block-band",
  "invite",
  "accept-invite",
  "remove-staff",
  "queue-mail",
  "dashboard",
  "save-assignment",
  "save-task",
] as const;
Deno.serve(async (req: Request) => {
  let headers: Record<string, string> = {};
  try {
    headers = corsHeaders(req.headers.get("origin"), env("APP_ORIGINS"));
    if (req.method === "OPTIONS")
      return new Response(null, { status: 204, headers });
    if (req.method !== "POST")
      return json({ error: "method_not_allowed" }, 405, headers);
    const bearer = req.headers
      .get("authorization")
      ?.match(/^Bearer (.+)$/i)?.[1];
    if (!bearer)
      return json({ error: "authentication_required" }, 401, headers);
    const {
      data: { user },
      error,
    } = await adminClient().auth.getUser(bearer);
    if (error || !user || !user.email_confirmed_at || user.is_anonymous)
      return json({ error: "verified_session_required" }, 401, headers);
    const input = await readJson(req),
      action = text(input.action, 40);
    if (!actions.includes(action as (typeof actions)[number]))
      throw new Error("invalid_action");
    const actor = user.id;
    const ev = () => uuid(input.event_id);
    let result: unknown;
    switch (action) {
      case "register": {
        const id = crypto.randomUUID(),
          code = await digitalCode(id, 1, env("CREDENTIAL_HMAC_KEY"));
        result = await rpc("app_register", {
          p_actor: actor,
          p_event: ev(),
          p_ticket: uuid(input.ticket_id),
          p_name: text(input.name, 120),
          p_registration: id,
          p_hash: await hash(code),
          p_privacy: text(input.privacy_version, 30),
        });
        break;
      }
      case "credential": {
        const id = uuid(input.registration_id),
          info = await rpc("app_credentials", {
            p_actor: actor,
            p_registration: id,
          });
        result = {
          ...info,
          code: info.active
            ? await digitalCode(id, info.version, env("CREDENTIAL_HMAC_KEY"))
            : null,
        };
        break;
      }
      case "scan": {
        const expected = text(input.punch, 30);
        if (
          !["entry", "break_exit", "break_return", "final_exit"].includes(
            expected,
          )
        )
          throw new Error("invalid_action");
        result = await rpc("app_scan", {
          p_actor: actor,
          p_event: ev(),
          p_hash: await hash(checkCode(input.code)),
          p_action: expected,
          p_request: uuid(input.request_id),
        });
        break;
      }
      case "save-event": {
        const event = input.event as Record<string, unknown>;
        if (!event || typeof event !== "object" || Array.isArray(event))
          throw new Error("invalid_event");
        const data = { ...event };
        if (data.id) uuid(data.id);
        uuid(data.organization_id);
        if (!/^[a-z0-9][a-z0-9-]{2,79}$/.test(text(data.slug, 80)))
          throw new Error("invalid_slug");
        text(data.name, 160);
        text(data.description || "", 10000);
        text(data.place || "", 200);
        text(data.room || "", 120);
        if (!Number.isInteger(data.capacity) || Number(data.capacity) < 1)
          throw new Error("invalid_capacity");
        for (const field of ["starts_at", "ends_at", "registration_deadline"])
          if (!Number.isFinite(new Date(String(data[field])).getTime()))
            throw new Error("invalid_dates");
        if (data.sessions && !Array.isArray(data.sessions))
          throw new Error("invalid_sessions");
        result = await rpc("app_event_save", { p_actor: actor, p_data: data });
        break;
      }
      case "save-ticket":
        result = await rpc("app_ticket_save", {
          p_actor: actor,
          p_event: ev(),
          p_id: input.ticket_id ? uuid(input.ticket_id) : null,
          p_name: text(input.name, 100),
          p_capacity: Number(input.capacity),
        });
        break;
      case "review":
        if (typeof input.closed !== "boolean") throw new Error("invalid_input");
        result = await rpc("app_review", {
          p_actor: actor,
          p_event: ev(),
          p_closed: input.closed,
        });
        break;
      case "cancel":
        result = await rpc("app_cancel", {
          p_actor: actor,
          p_event: ev(),
          p_registration: uuid(input.registration_id),
        });
        break;
      case "bands": {
        const count = Number(input.count);
        if (!Number.isInteger(count) || count < 1 || count > 200)
          throw new Error("invalid_batch");
        const bands = await Promise.all(
          Array.from({ length: count }, async () => {
            const code = "DAV1:W:" + randomToken();
            return { id: crypto.randomUUID(), code, hash: await hash(code) };
          }),
        );
        const batch = crypto.randomUUID();
        await rpc("app_bands", {
          p_actor: actor,
          p_event: ev(),
          p_batch: batch,
          p_bands: bands.map((b) => ({ id: b.id, hash: b.hash })),
        });
        result = {
          batch_id: batch,
          bands: bands.map((b) => ({ id: b.id, code: b.code })),
        };
        break;
      }
      case "bind":
        result = await rpc("app_bind", {
          p_actor: actor,
          p_event: ev(),
          p_digital: await hash(checkCode(input.digital_code)),
          p_band: await hash(checkCode(input.band_code)),
        });
        break;
      case "replace-band":
        result = await rpc("app_band_replace", {
          p_actor: actor,
          p_event: ev(),
          p_registration: uuid(input.registration_id),
          p_band: await hash(checkCode(input.band_code)),
        });
        break;
      case "block-band":
        result = await rpc("app_band_block", {
          p_actor: actor,
          p_event: ev(),
          p_band: uuid(input.band_id),
        });
        break;
      case "invite": {
        const code = randomToken();
        await rpc("app_invite", {
          p_actor: actor,
          p_event: ev(),
          p_hash: await hash(code),
          p_role: text(input.role, 20),
        });
        result = { code, expires_in_hours: 48 };
        break;
      }
      case "accept-invite":
        result = await rpc("app_accept_invite", {
          p_actor: actor,
          p_hash: await hash(text(input.code, 80)),
        });
        break;
      case "remove-staff":
        result = await rpc("app_staff_remove", {
          p_actor: actor,
          p_event: ev(),
          p_user: uuid(input.user_id),
        });
        break;
      case "queue-mail": {
        const subject = text(input.subject, 200),
          body = text(input.body);
        validateTemplate(subject, body);
        let scheduled: string | null = null;
        if (input.scheduled_at) {
          scheduled = text(input.scheduled_at, 40);
          if (
            !Number.isFinite(new Date(scheduled).getTime()) ||
            new Date(scheduled).getTime() < Date.now()
          )
            throw new Error("invalid_schedule");
        }
        result = await rpc("app_queue_mail", {
          p_actor: actor,
          p_event: ev(),
          p_phase: text(input.phase, 10),
          p_audience: text(input.audience, 20),
          p_subject: subject,
          p_body: body,
          p_scheduled: scheduled,
          p_request: uuid(input.request_id),
        });
        break;
      }
      case "save-assignment":
      case "save-task": {
        const data = input.data;
        if (!data || typeof data !== "object" || Array.isArray(data))
          throw new Error("invalid_input");
        result = await rpc(
          action === "save-assignment"
            ? "app_assignment_save"
            : "app_task_save",
          { p_actor: actor, p_event: ev(), p_data: data },
        );
        break;
      }
      case "dashboard": {
        const offset = Number(input.offset || 0);
        if (!Number.isInteger(offset) || offset < 0 || offset > 1000000)
          throw new Error("invalid_offset");
        result = await rpc("app_dashboard", {
          p_actor: actor,
          p_event: ev(),
          p_offset: offset,
        });
        break;
      }
    }
    return json({ data: result }, 200, headers);
  } catch (error) {
    const message = error instanceof Error ? error.message : "operation_failed";
    const known =
      /^(invalid_|forbidden$|authentication_|verified_|registration_|capacity_|duplicate_|idempotency_|event_|people_still_inside$|no_recipients$|rate_limit$|band_|cannot_|already_|credential_|server_configuration_)/.test(
        message,
      );
    const status =
      message === "origin_forbidden" || message === "forbidden"
        ? 403
        : message === "rate_limit"
          ? 429
          : known
            ? 400
            : 500;
    return json(
      { error: known ? message : "operation_failed" },
      status,
      headers,
    );
  }
});
