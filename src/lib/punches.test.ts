import { it, expect } from "vitest";
import { recordEventPunch, nextPunch, punchProgress } from "./punches";
import { attendanceSummary, type Attendee } from "./operations";
const person: Attendee = {
  id: "a",
  name: "Alex",
  email: "alex@example.test",
  ticket: "General",
  status: "pending",
};
it("registra cuatro fichajes y conserva asistencia durante el descanso", () => {
  let people = [person];
  const states = ["inside", "break", "inside", "left"];
  const actions = [
    "entry",
    "break_exit",
    "break_return",
    "final_exit",
  ] as const;
  actions.forEach((action, i) => {
    const result = recordEventPunch(
      people,
      "a",
      action,
      ["09:00", "10:00", "10:30", "13:00"][i],
      "r" + i,
      1,
    );
    expect(result.error).toBeUndefined();
    people = result.people;
    expect(people[0].status).toBe(states[i]);
    expect(attendanceSummary(people).attended).toBe(1);
    expect(attendanceSummary(people).inside).toBe(i === 0 || i === 2 ? 1 : 0);
  });
  expect(punchProgress(people[0])).toBe(4);
  expect(nextPunch(people[0])).toBeNull();
  expect(
    recordEventPunch(people, "a", "entry", "14:00", "extra", 1).error,
  ).toBeTruthy();
});
it("rechaza pasos saltados, anulaciones y horas anteriores", () => {
  expect(
    recordEventPunch([person], "a", "break_exit", "10:00", "r", 10).error,
  ).toBeTruthy();
  expect(
    recordEventPunch(
      [{ ...person, status: "cancelled" }],
      "a",
      "entry",
      "09:00",
      "r",
      10,
    ).error,
  ).toBeTruthy();
  const entered = recordEventPunch(
    [person],
    "a",
    "entry",
    "09:00",
    "r",
    10,
  ).people;
  expect(
    recordEventPunch(entered, "a", "break_exit", "08:59", "r2", 10).error,
  ).toBeTruthy();
  expect(
    recordEventPunch(entered, "a", "break_exit", "25:00", "r2", 10).error,
  ).toBeTruthy();
  expect(
    recordEventPunch(entered, "a", "break_exit", "10:00", "r2", 10, true).error,
  ).toBeTruthy();
});
it("reintenta idempotentemente y vuelve a comprobar aforo al regresar", () => {
  const entered = recordEventPunch(
    [person],
    "a",
    "entry",
    "09:00",
    "r1",
    1,
  ).people;
  expect(
    recordEventPunch(entered, "a", "entry", "09:00", "r1", 1).duplicate,
  ).toBe(true);
  expect(
    recordEventPunch(entered, "a", "break_exit", "10:00", "r1", 1).error,
  ).toBeTruthy();
  const paused = recordEventPunch(
    entered,
    "a",
    "break_exit",
    "10:00",
    "r2",
    1,
  ).people;
  const occupied = [
    ...paused,
    { ...person, id: "b", status: "inside" as const, firstEntry: "10:05" },
  ];
  const refused = recordEventPunch(
    occupied,
    "a",
    "break_return",
    "10:30",
    "r3",
    1,
  );
  expect(refused.error).toContain("aforo");
  expect(refused.people[0].status).toBe("break");
  expect(
    recordEventPunch(occupied, "a", "break_return", "10:30", "r3", 2).people[0]
      .status,
  ).toBe("inside");
});
