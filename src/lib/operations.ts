import type { PunchReceipt } from "./punches";
export type AttendanceStatus =
  "pending" | "inside" | "break" | "left" | "cancelled";
export type Attendee = {
  id: string;
  name: string;
  email: string;
  ticket: string;
  status: AttendanceStatus;
  firstEntry?: string;
  lastExit?: string;
  breakExit?: string;
  breakReturn?: string;
  punchReceipts?: PunchReceipt[];
};
export type TeamMember = { id: string; name: string; role: string };
export type Post = {
  id: string;
  name: string;
  location: string;
  from: string;
  to: string;
  staffId: string;
};
export type Task = {
  id: string;
  title: string;
  staffId: string;
  postId: string;
  due: string;
  state: "Pendiente" | "En curso" | "Completada";
};
export type EventOperations = {
  closed: boolean;
  team: TeamMember[];
  posts: Post[];
  tasks: Task[];
  activity: { id: string; at: string; text: string }[];
};
export const emptyOperations = (): EventOperations => ({
  closed: false,
  team: [],
  posts: [],
  tasks: [],
  activity: [],
});
export const demoAttendees: Attendee[] = [
  {
    id: "a1",
    name: "Lucía Martín",
    email: "lucia@example.test",
    ticket: "General",
    status: "inside",
    firstEntry: "09:02",
    breakExit: "10:15",
    breakReturn: "10:45",
  },
  {
    id: "a2",
    name: "Daniel Ruiz",
    email: "daniel@example.test",
    ticket: "Invitación",
    status: "left",
    firstEntry: "09:04",
    breakExit: "10:00",
    breakReturn: "10:10",
    lastExit: "10:15",
  },
  {
    id: "a3",
    name: "Sara López",
    email: "sara@example.test",
    ticket: "General",
    status: "pending",
  },
  {
    id: "a4",
    name: "Hugo Pérez",
    email: "hugo@example.test",
    ticket: "General",
    status: "inside",
    firstEntry: "09:12",
  },
  {
    id: "a5",
    name: "Irene Gil",
    email: "irene@example.test",
    ticket: "General",
    status: "left",
    firstEntry: "09:20",
    breakExit: "10:00",
    breakReturn: "10:20",
    lastExit: "10:30",
  },
  {
    id: "a6",
    name: "Nora Santos",
    email: "nora@example.test",
    ticket: "Invitación",
    status: "pending",
  },
  {
    id: "a7",
    name: "Leo Ramos",
    email: "leo@example.test",
    ticket: "General",
    status: "inside",
    firstEntry: "09:35",
  },
  {
    id: "a8",
    name: "Eva Molina",
    email: "eva@example.test",
    ticket: "General",
    status: "left",
    firstEntry: "10:02",
    breakExit: "10:10",
    breakReturn: "10:45",
    lastExit: "11:00",
  },
  {
    id: "a9",
    name: "Pablo León",
    email: "pablo@example.test",
    ticket: "General",
    status: "pending",
  },
  {
    id: "a10",
    name: "Marta Vega",
    email: "marta@example.test",
    ticket: "Invitación",
    status: "break",
    firstEntry: "10:10",
    breakExit: "10:40",
  },
  {
    id: "a11",
    name: "Adrián Díaz",
    email: "adrian@example.test",
    ticket: "General",
    status: "pending",
  },
  {
    id: "a12",
    name: "Clara Sol",
    email: "clara@example.test",
    ticket: "General",
    status: "cancelled",
  },
];
export function attendanceSummary(people: Attendee[]) {
  const inside = people.filter((p) => p.status === "inside").length,
    left = people.filter((p) => p.status === "left").length,
    pending = people.filter((p) => p.status === "pending").length,
    cancelled = people.filter((p) => p.status === "cancelled").length;
  const onBreak = people.filter((p) => p.status === "break").length;
  const confirmed = inside + onBreak + left + pending;
  return {
    inside,
    onBreak,
    left,
    pending,
    cancelled,
    confirmed,
    attended: inside + onBreak + left,
    rate: confirmed
      ? Math.round(((inside + onBreak + left) / confirmed) * 100)
      : 0,
  };
}
export function attendanceLabel(status: AttendanceStatus, closed: boolean) {
  return {
    pending: closed ? "No asistió" : "Pendiente de llegar",
    inside: "Dentro",
    break: "En descanso",
    left: "Salida final registrada",
    cancelled: "Inscripción anulada",
  }[status];
}
export function assignmentConflict(posts: Post[], candidate: Post): boolean {
  return (
    !!candidate.staffId &&
    posts.some(
      (p) =>
        p.id !== candidate.id &&
        p.staffId === candidate.staffId &&
        candidate.from < p.to &&
        candidate.to > p.from,
    )
  );
}
export const demoOperations = (): EventOperations => ({
  closed: false,
  team: [
    { id: "m1", name: "Ana Torres", role: "Coordinación" },
    { id: "m2", name: "David López", role: "Acreditación" },
    { id: "m3", name: "Sofía Martín", role: "Accesos" },
    { id: "m4", name: "Álvaro Gil", role: "Apoyo de sala" },
  ],
  posts: [
    {
      id: "p1",
      name: "Coordinación general",
      location: "Punto de organización",
      from: "08:30",
      to: "14:00",
      staffId: "m1",
    },
    {
      id: "p2",
      name: "Entrega de pulseras",
      location: "Recepción · Mesa 1",
      from: "08:30",
      to: "11:30",
      staffId: "m2",
    },
    {
      id: "p3",
      name: "Control de entrada",
      location: "Puerta principal",
      from: "08:30",
      to: "14:00",
      staffId: "m3",
    },
    {
      id: "p4",
      name: "Apoyo a ponentes",
      location: "Auditorio · Sala 1",
      from: "09:00",
      to: "13:30",
      staffId: "",
    },
  ],
  tasks: [
    {
      id: "t1",
      title: "Comprobar el listado y preparar pulseras",
      staffId: "m2",
      postId: "p2",
      due: "08:45",
      state: "Completada",
    },
    {
      id: "t2",
      title: "Revisar el punto de acceso y la conectividad",
      staffId: "m3",
      postId: "p3",
      due: "09:00",
      state: "En curso",
    },
    {
      id: "t3",
      title: "Recibir a las personas ponentes",
      staffId: "",
      postId: "p4",
      due: "09:15",
      state: "Pendiente",
    },
  ],
  activity: [],
});
