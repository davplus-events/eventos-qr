type CalendarEvent = {
  id: string;
  name: string;
  date: string;
  place: string;
  room?: string;
  sessions: { time: string }[];
};
const escapeText = (s: string) =>
  s
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
function fold(line: string) {
  let current = "",
    bytes = 0;
  const lines: string[] = [];
  for (const c of line) {
    const size = new TextEncoder().encode(c).length;
    if (bytes + size > 75) {
      lines.push(current);
      current = " ";
      bytes = 1;
    }
    current += c;
    bytes += size;
  }
  lines.push(current);
  return lines.join("\r\n");
}
export function eventCalendar(event: CalendarEvent, now = new Date()): string {
  const date = event.date.replaceAll("-", ""),
    next = new Date(event.date + "T00:00:00Z");
  next.setUTCDate(next.getUTCDate() + 1);
  const description = `Fecha del evento DAV+. Primera sesión: ${event.sessions[0]?.time || "por confirmar"} (hora del evento, Europe/Madrid). Hora de cierre por confirmar. Archivo de demostración: no acredita inscripción.`;
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//DAVPLUS//Encuentros Demo//ES",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${escapeText(event.id)}@eventos.davplus.demo`,
      `DTSTAMP:${now
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\.\d{3}/, "")}`,
      `DTSTART;VALUE=DATE:${date}`,
      `DTEND;VALUE=DATE:${next.toISOString().slice(0, 10).replaceAll("-", "")}`,
      `SUMMARY:${escapeText(event.name)}`,
      `LOCATION:${escapeText(event.place + (event.room ? " · " + event.room : ""))}`,
      `DESCRIPTION:${escapeText(description)}`,
      "STATUS:TENTATIVE",
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
      "END:VCALENDAR",
    ]
      .map(fold)
      .join("\r\n") + "\r\n"
  );
}
export function downloadText(
  text: string,
  filename: string,
  type = "text/plain;charset=utf-8",
) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
