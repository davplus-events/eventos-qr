export type StaffRole = "owner" | "manager" | "accreditation" | "access";
export type Action = "configure" | "attendees" | "bind" | "scan";
const rights: Record<StaffRole, readonly Action[]> = {
  owner: ["configure", "attendees", "bind", "scan"],
  manager: ["configure", "attendees", "bind", "scan"],
  accreditation: ["bind", "scan"],
  access: ["scan"],
};
// Solo ayuda visual. El servidor deberá comprobar de nuevo cada permiso.
export const can = (role: StaffRole, action: Action) =>
  rights[role].includes(action);
export function csvCell(value: string | number): string {
  const text = String(value);
  const safe = /^(?:[ \t\r\n]*[=+@-]|[\t\r\n])/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}
export function occupancy(inside: number, capacity: number): number {
  if (capacity <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((inside / capacity) * 100)));
}
