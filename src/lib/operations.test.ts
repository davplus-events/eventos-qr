import { it, expect } from "vitest";
import {
  attendanceSummary,
  attendanceLabel,
  assignmentConflict,
  demoAttendees,
  demoOperations,
} from "./operations";
it("distingue asistencia acumulada, presencia y cancelaciones", () => {
  const s = attendanceSummary(demoAttendees);
  expect(s).toEqual({
    inside: 3,
    onBreak: 1,
    left: 3,
    pending: 4,
    cancelled: 1,
    confirmed: 11,
    attended: 7,
    rate: 64,
  });
  expect(attendanceSummary([]).rate).toBe(0);
});
it("no considera ausentes a los pendientes hasta cerrar revisión", () => {
  expect(attendanceLabel("pending", false)).toBe("Pendiente de llegar");
  expect(attendanceLabel("pending", true)).toBe("No asistió");
  expect(attendanceLabel("left", true)).toBe("Salida final registrada");
});
it("detecta turnos simultáneos pero permite turnos consecutivos", () => {
  const posts = demoOperations().posts;
  const original = posts[1];
  expect(
    assignmentConflict(posts, {
      ...original,
      id: "new",
      from: "10:00",
      to: "12:00",
    }),
  ).toBe(true);
  expect(
    assignmentConflict(posts, {
      ...original,
      id: "new",
      from: "11:30",
      to: "13:00",
    }),
  ).toBe(false);
  expect(
    assignmentConflict(posts, { ...original, id: "new", staffId: "" }),
  ).toBe(false);
  expect(assignmentConflict(posts, original)).toBe(false);
});
