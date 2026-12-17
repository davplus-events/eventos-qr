import { it, expect } from "vitest";
import { eventCalendar } from "./calendar";
it("exporta una fecha completa sin inventar duración horaria y escapa texto ICS", () => {
  const ics = eventCalendar(
    {
      id: "demo",
      name: "Foro, finanzas; ideas\nNuevas",
      date: "2027-12-31",
      place: "Sala 1",
      sessions: [{ time: "09:30" }],
    },
    new Date("2026-12-14T10:00:00Z"),
  );
  expect(ics).toContain("DTSTART;VALUE=DATE:20271231");
  expect(ics).toContain("DTEND;VALUE=DATE:20280101");
  expect(ics).toContain("DTSTAMP:20261214T100000Z");
  expect(ics).toContain("SUMMARY:Foro\\, finanzas\\; ideas\\nNuevas");
  expect(
    ics
      .split("\r\n")
      .every((line) => new TextEncoder().encode(line).length <= 75),
  ).toBe(true);
});
it("pliega textos largos sin romper caracteres UTF-8", () => {
  const name = "Gestión financiera y participación ".repeat(12),
    ics = eventCalendar({
      id: "demo",
      name,
      date: "2027-03-18",
      place: "Madrid",
      sessions: [],
    });
  expect(ics.replace(/\r\n /g, "")).toContain("SUMMARY:" + name);
  expect(
    ics
      .split("\r\n")
      .every((line) => new TextEncoder().encode(line).length <= 75),
  ).toBe(true);
});
