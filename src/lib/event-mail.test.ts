import { it, expect } from "vitest";
import {
  defaultMail,
  mailRecipients,
  renderMail,
  mailDraftError,
} from "./event-mail";
import { demoAttendees } from "./operations";
const event = {
  id: "test",
  name: "Foro de finanzas",
  date: "2027-03-18",
  place: "Madrid",
};
it("segmenta correos sin anulados ni direcciones duplicadas", () => {
  expect(mailRecipients(demoAttendees, "registered", false)).toHaveLength(11);
  expect(mailRecipients(demoAttendees, "attended", false)).toHaveLength(7);
  expect(mailRecipients(demoAttendees, "completed", false)).toHaveLength(3);
  expect(mailRecipients(demoAttendees, "absent", false)).toHaveLength(0);
  expect(mailRecipients(demoAttendees, "absent", true)).toHaveLength(4);
  const duplicate = {
    ...demoAttendees[0],
    id: "duplicate",
    email: " LUCIA@example.test ",
  };
  expect(
    mailRecipients([...demoAttendees, duplicate], "registered", false),
  ).toHaveLength(11);
});
it("personaliza variables y valida fecha, mensaje y ausencias", () => {
  const draft = defaultMail("pre", event);
  expect(
    renderMail("Hola {{nombre}}: {{evento}}", event, { name: "Alex" }),
  ).toBe("Hola Alex: Foro de finanzas");
  expect(mailDraftError(draft, false)).toBeNull();
  expect(mailDraftError({ ...draft, audience: "absent" }, false)).toBeTruthy();
  expect(
    mailDraftError({ ...draft, subject: "{{desconocido}}" }, false),
  ).toBeTruthy();
  expect(
    mailDraftError(
      { ...draft, plannedAt: "2020-01-01T10:00" },
      false,
      new Date("2026-01-01"),
    ),
  ).toBeTruthy();
  expect(mailDraftError({ ...draft, body: " " }, false)).toBeTruthy();
});

it("rechaza variables incompletas y saltos de línea en el asunto", () => {
  const draft = defaultMail("pre", event);
  expect(
    mailDraftError({ ...draft, subject: "Prueba\nOtra cabecera" }, false),
  ).toBeTruthy();
  expect(
    mailDraftError({ ...draft, body: "Hola {{nombre" }, false),
  ).toBeTruthy();
  expect(
    mailDraftError({ ...draft, body: "{{datos privados}}" }, false),
  ).toBeTruthy();
});
