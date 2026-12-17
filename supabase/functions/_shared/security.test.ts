import { it, expect } from "vitest";
import {
  digitalCode,
  checkCode,
  hash,
  corsHeaders,
  readJson,
  validateTemplate,
  randomToken,
} from "./security";
import { Webhook } from "svix";
it("deriva credenciales estables sin datos personales y las separa por versión", async () => {
  const key = "a".repeat(64),
    a = await digitalCode("registration-a", 1, key),
    b = await digitalCode("registration-a", 1, key);
  expect(a).toBe(b);
  expect(checkCode(a)).toBe(a);
  expect(await hash(a)).toHaveLength(64);
  expect(await digitalCode("registration-a", 2, key)).not.toBe(a);
  expect(() => checkCode("DAVPLUS-DEMO:NO-VALIDO:123")).toThrow();
  expect(() => checkCode("https://evil.example")).toThrow();
  expect(randomToken()).toHaveLength(43);
});
it("no admite orígenes ajenos y limita el cuerpo recibido", async () => {
  expect(() =>
    corsHeaders("https://otro.example", "https://eventos.example"),
  ).toThrow();
  expect(
    corsHeaders("https://eventos.example", "https://eventos.example")[
      "Access-Control-Allow-Origin"
    ],
  ).toBe("https://eventos.example");
  await expect(
    readJson(
      new Request("https://api.example", {
        method: "POST",
        body: '{"large":"' + "x".repeat(100) + '"}',
      }),
      30,
    ),
  ).rejects.toThrow("payload_too_large");
});
it("rechaza inyección de cabeceras y variables ajenas", () => {
  expect(() =>
    validateTemplate("Tema\nBcc: other@example.test", "texto"),
  ).toThrow();
  expect(() => validateTemplate("Tema", "{{secreto}}")).toThrow();
  expect(() => validateTemplate("Tema", "Hola {{nombre}}")).not.toThrow();
});
it("valida la firma del cuerpo bruto y rechaza payload o firma alterados", () => {
  const secret =
      "whsec_" +
      Buffer.from("test-webhook-key-32-characters!!!").toString("base64"),
    wh = new Webhook(secret),
    now = new Date(),
    id = "msg_test",
    body = '{"type":"email.delivered","data":{"email_id":"provider"}}';
  const signature = wh.sign(id, now, body),
    headers = {
      "svix-id": id,
      "svix-timestamp": String(Math.floor(now.getTime() / 1000)),
      "svix-signature": signature,
    };
  expect(() => wh.verify(body, headers)).not.toThrow();
  expect(() => wh.verify(body + " ", headers)).toThrow();
  expect(() =>
    wh.verify(body, { ...headers, "svix-signature": "v1,bad" }),
  ).toThrow();
});
